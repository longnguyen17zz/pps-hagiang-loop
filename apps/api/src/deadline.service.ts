import { Injectable, type BeforeApplicationShutdown, type OnApplicationBootstrap } from '@nestjs/common';
import type { DB } from '@rider-trip/db';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { sql, type RawBuilder, type Transaction } from 'kysely';
import { Clock } from './clock.ts';
import { Database } from './database.ts';
import { AppLogger } from './logger.ts';
import { requestContext } from './request-context.ts';

/** Worker của BullMQ cần kết nối riêng: nó chờ việc bằng lệnh treo máy, và lệnh phải đợi được Redis sống lại. */
export abstract class WorkerRedis extends Redis {}

/** Một loại hạn, ví dụ hạn trả lời thẻ. Hạn là một cột trong bảng của hồ sơ, bảng phải có cột `id`. */
export interface Deadline {
  name: string;
  table: string;
  dueColumn: string;
  /** Điều kiện "còn chờ xử lý", ví dụ sql`status = 'sent'`. */
  pending: RawBuilder<boolean>;
  /**
   * Làm việc tới hạn, trong giao dịch đã khóa dòng đó. Xong thì dòng phải hết "còn chờ xử lý", nếu không sẽ báo lỗi và hủy.
   * Không gửi email, SMS ở đây: giao dịch có thể bị hủy sau khi đã gửi. Chỉ ghi bằng `trx`, truy vấn cách khác bị chặn:
   * quá giờ thì giao dịch bị hủy, và phần còn chạy ngầm của hàm này không ghi thêm được gì.
   */
  handle: (trx: Transaction<DB>, id: string, now: Date) => Promise<void>;
  /** `handle` được chạy tối đa bao lâu. Mặc định 10 giây; phải ngắn hơn 30 giây, lúc PostgreSQL tự cắt giao dịch để không. */
  limitMs?: number;
}

const QUEUE = 'deadline';
const SWEEP_EVERY_MS = 60_000;
const HANDLE_LIMIT_MS = 10_000;

/** Báo lỗi khi quá giờ. Không dừng được `work`: nó vẫn chạy ngầm, nơi gọi phải lo để nó không gây hại. */
function within(limitMs: number, work: Promise<void>): Promise<void> {
  let timer: NodeJS.Timeout;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Xử lý hạn quá ${limitMs} ms nên bị hủy`)), limitMs);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/**
 * Hẹn giờ có lưới an toàn. Hạn thật nằm trong PostgreSQL. BullMQ chỉ để chạy đúng lúc; nó mất việc, mất Redis
 * thì lượt quét mỗi phút làm bù. Lượt quét dùng đồng hồ của tiến trình, không đụng Redis.
 * Hai đường, nhiều tiến trình cùng tới một hạn thì chỉ một nơi làm: `run` khóa dòng rồi xét lại hạn trong cùng giao dịch.
 */
@Injectable()
export class DeadlineService implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly deadlines = new Map<string, Deadline>();
  private queue: Queue | undefined;
  private worker: Worker | undefined;
  private timer: NodeJS.Timeout | undefined;
  /** Theo tên loại hạn. */
  private readonly sweeping = new Map<string, Promise<void>>();
  private stopping = false;

  constructor(
    private readonly db: Database,
    private readonly redis: Redis,
    private readonly workerRedis: WorkerRedis,
    private readonly clock: Clock,
    private readonly logger: AppLogger,
  ) {}

  /** Gọi trong `onModuleInit` của module có hạn đó. */
  register(deadline: Deadline): void {
    this.deadlines.set(deadline.name, deadline);
  }

  onApplicationBootstrap() {
    // openRedis đã ghi nhật ký mất kết nối; ở đây chỉ cần có người nghe để Node không dừng tiến trình.
    this.queue = new Queue(QUEUE, { connection: this.redis }).on('error', () => {});
    this.worker = new Worker<{ name: string; id: string }>(QUEUE, async ({ data }) => {
      await this.run(data.name, data.id);
    }, { connection: this.workerRedis }).on('error', () => {})
      .on('failed', (job, error) => this.logger.error('Việc tới hạn bị lỗi, lượt quét sẽ làm lại', { deadline: job?.data.name, id: job?.data.id, error }));
    this.startSweeping(SWEEP_EVERY_MS);
  }

  startSweeping(everyMs: number): void {
    clearInterval(this.timer);
    this.timer = setInterval(() => void this.sweep(), everyMs);
  }

  /** Hẹn chạy đúng lúc. Gọi SAU khi giao dịch ghi hạn đã xong. Redis hỏng thì bỏ qua, không báo lỗi: lượt quét làm bù. */
  async schedule(name: string, id: string, dueAt: Date): Promise<void> {
    if (!this.queue || this.redis.status !== 'ready') return;
    // Redis im lặng thì openRedis cắt kết nối sau 1 giây, lệnh này báo lỗi chứ không treo.
    await this.queue.add(name, { name, id }, {
      jobId: `${name}_${id}_${dueAt.getTime()}`, // Hẹn hai lần cùng một hạn thì vẫn một việc.
      delay: Math.max(0, dueAt.getTime() - this.clock.now().getTime()),
      removeOnComplete: true,
      removeOnFail: true,
    }).catch(() => {});
  }

  /** Quét mọi hạn đã qua mà chưa xử lý. Một hồ sơ lỗi hay treo không chặn các hồ sơ khác, một loại hạn chậm không chặn loại khác. */
  async sweep(): Promise<void> {
    await Promise.all([...this.deadlines.values()].map((deadline) => {
      // Lượt trước của loại này chưa xong thì không chạy chồng.
      const running = this.sweeping.get(deadline.name) ?? this.sweepOne(deadline).finally(() => this.sweeping.delete(deadline.name));
      this.sweeping.set(deadline.name, running);
      return running;
    }));
  }

  private async sweepOne({ name, table, dueColumn, pending }: Deadline) {
    try {
      const { rows } = await sql<{ id: string }>`SELECT id FROM ${sql.table(table)}
        WHERE ${pending} AND ${sql.ref(dueColumn)} <= ${this.clock.now()} ORDER BY ${sql.ref(dueColumn)}`.execute(this.db);
      for (const { id } of rows) {
        if (this.stopping) return;
        await this.run(name, id).catch((error: unknown) =>
          this.logger.error('Việc tới hạn bị lỗi, lượt quét sau làm lại', { deadline: name, id, error }));
      }
    } catch (error) {
      this.logger.error('Không quét được hạn, lượt sau làm lại', { deadline: name, error });
    }
  }

  private async run(name: string, id: string): Promise<void> {
    const deadline = this.deadlines.get(name);
    if (!deadline) throw new Error(`Chưa đăng ký loại hạn "${name}"`);
    const { table, dueColumn, pending, handle, limitMs = HANDLE_LIMIT_MS } = deadline;
    const now = this.clock.now();
    await this.db.transaction().execute(async (trx) => {
      // Nơi khác đang làm dòng này thì bỏ qua. Đã làm rồi, đã dời hạn hay hồ sơ đã xong thì không khớp điều kiện.
      const { rows } = await sql`SELECT id FROM ${sql.table(table)}
        WHERE id = ${id} AND ${pending} AND ${sql.ref(dueColumn)} <= ${now} FOR UPDATE SKIP LOCKED`.execute(trx);
      if (rows.length === 0) return;
      // Quá giờ thì lỗi ném ra ngay trong giao dịch này: Kysely khóa `trx` lại rồi mới hủy giao dịch và nhả dòng.
      // Vì vậy lượt sau làm lại từ đầu, còn hàm đang chạy ngầm không ghi chen vào được.
      // eslint-disable-next-line no-restricted-syntax -- khóa cổng lại, không mở ra
      await within(limitMs, requestContext.run({ requestId: `deadline/${name}/${id}`, trxOnly: true }, () => handle(trx, id, now)));
      const { rows: left } = await sql`SELECT id FROM ${sql.table(table)}
        WHERE id = ${id} AND ${pending} AND ${sql.ref(dueColumn)} <= ${now}`.execute(trx);
      if (left.length > 0) throw new Error(`Hạn "${name}" xử lý xong mà hồ sơ vẫn còn chờ`);
    });
  }

  /**
   * Dừng trước khi AppModule đóng PostgreSQL và Redis. Chờ hồ sơ đang làm dở, tối đa bằng giới hạn giờ của nó
   * cộng thời gian PostgreSQL hủy câu lệnh đang chạy (statement_timeout, 10 giây): máy chủ phải cho ít nhất 25 giây để tắt. Hồ sơ chưa làm để lần chạy sau.
   */
  async beforeApplicationShutdown() {
    this.stopping = true;
    clearInterval(this.timer);
    // Redis đang hỏng thì đóng ngay, không chờ nó trả lời.
    await Promise.allSettled([...this.sweeping.values(), this.worker?.close(this.workerRedis.status !== 'ready'), this.queue?.close()]);
  }
}
