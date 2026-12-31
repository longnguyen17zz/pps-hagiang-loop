import { randomUUID } from 'node:crypto';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, inject, it } from 'vitest';
import { DeadlineService, type Deadline } from '../src/deadline.service.ts';
import { startApp, startProxy, until, wait, type TestApp } from './harness.ts';

// Bảng riêng của kiểm thử, giống một thẻ chờ trả lời: có hạn, có trạng thái, đếm số lần bị xử lý.
const reply: Deadline = {
  name: 'thu-tra-loi',
  table: 'test_request',
  dueColumn: 'reply_due_at',
  pending: sql`status = 'sent'`,
  async handle(trx, id, now) {
    await sql`UPDATE test_request SET status = 'expired', handled = handled + 1, handled_at = ${now} WHERE id = ${id}`.execute(trx);
  },
};

let proxy: Awaited<ReturnType<typeof startProxy>>;
let api: TestApp;
let deadlines: DeadlineService;
// Nhìn và dọn hàng đợi thẳng ở Redis thật, vùng riêng của kiểm thử, không qua proxy.
let redis: Redis;
let queue: Queue;

const start = async (env: Record<string, string> = {}) => {
  const app = await startApp({ env });
  app.app.get(DeadlineService).register(reply);
  return app;
};

beforeAll(async () => {
  proxy = await startProxy(inject('redisUrl'));
  api = await start({ REDIS_URL: proxy.url });
  deadlines = api.app.get(DeadlineService);
  redis = new Redis(inject('redisUrl'));
  queue = new Queue('deadline', { connection: redis });
  await sql`CREATE TABLE test_request (id uuid PRIMARY KEY, status text NOT NULL, reply_due_at timestamptz NOT NULL,
    handled int NOT NULL DEFAULT 0, handled_at timestamptz)`.execute(api.db);
});
afterAll(async () => {
  await api.close();
  await queue.close();
  await redis.quit();
  proxy.close();
});
beforeEach(async () => {
  await queue.obliterate({ force: true });
  await until(() => api.app.get(Redis).status === 'ready');
});
afterEach(async () => {
  proxy.restore();
  await sql`DELETE FROM test_request`.execute(api.db);
});

async function send(minutes: number) {
  const id = randomUUID();
  const dueAt = new Date(api.clock.now().getTime() + minutes * 60_000);
  await sql`INSERT INTO test_request (id, status, reply_due_at) VALUES (${id}, 'sent', ${dueAt})`.execute(api.db);
  return { id, dueAt };
}
const read = async (id: string) => (await sql<{ status: string; handled: number; handled_at: Date | null }>`
  SELECT status, handled, handled_at FROM test_request WHERE id = ${id}`.execute(api.db)).rows[0]!;
const jobs = () => queue.getJobCountByTypes('delayed', 'waiting', 'active', 'prioritized');

describe('đúng giờ, theo Clock', () => {
  it('chưa tới hạn thì để yên, qua hạn thì xử lý, kể cả hạn rơi vào ban đêm', async () => {
    const { id, dueAt } = await send(14 * 60); // 23:00
    api.clock.advance(14 * 60 - 1);
    await deadlines.sweep();
    expect(await read(id)).toMatchObject({ status: 'sent', handled: 0 });
    api.clock.advance(1);
    await deadlines.sweep();
    expect(await read(id)).toEqual({ status: 'expired', handled: 1, handled_at: dueAt });
  });

  it('BullMQ chạy đúng lúc, không chờ lượt quét', async () => {
    const { id, dueAt } = await send(0.005);
    await deadlines.schedule(reply.name, id, dueAt);
    expect(await read(id)).toMatchObject({ status: 'sent' });
    api.clock.advance(0.005);
    await until(async () => (await read(id)).status === 'expired');
  });

  it('việc hẹn giờ tới sớm, hoặc hồ sơ đã được trả lời, thì không làm gì', async () => {
    const early = await send(60);
    await deadlines.schedule(reply.name, early.id, api.clock.now());
    const answered = await send(0);
    await sql`UPDATE test_request SET status = 'accepted' WHERE id = ${answered.id}`.execute(api.db);
    await deadlines.schedule(reply.name, answered.id, answered.dueAt);
    await until(async () => (await jobs()) === 0);
    await wait(100);
    expect(await read(early.id)).toMatchObject({ status: 'sent', handled: 0 });
    expect(await read(answered.id)).toMatchObject({ status: 'accepted', handled: 0 });
  });
});

describe('chạy lại vẫn một kết quả', () => {
  it('quét hai lần, hẹn trùng hai lần: chỉ xử lý một lần', async () => {
    const { id, dueAt } = await send(30);
    await deadlines.schedule(reply.name, id, dueAt);
    await deadlines.schedule(reply.name, id, dueAt);
    expect(await jobs()).toBe(1);
    api.clock.advance(30);
    await deadlines.sweep();
    await deadlines.sweep();
    expect(await read(id)).toMatchObject({ status: 'expired', handled: 1 });
  });

  it('hai tiến trình cùng quét một lúc: mỗi hồ sơ đúng một lần', async () => {
    const other = await start();
    other.clock.advance((api.clock.now().getTime() - other.clock.now().getTime()) / 60_000); // Hai máy chủ cùng giờ.
    let calls = 0;
    const original = reply.handle;
    // Dừng một nhịp sau khi đã chọn dòng, để chắc chắn hai bên cùng nhắm một dòng.
    reply.handle = async (trx, id, now) => {
      calls++;
      await wait(100);
      await original(trx, id, now);
    };
    try {
      for (let i = 0; i < 5; i++) await send(-i);
      await Promise.all([deadlines.sweep(), other.app.get(DeadlineService).sweep()]);
      const { rows } = await sql<{ handled: number; n: number }>`SELECT handled, count(*) AS n FROM test_request GROUP BY handled`.execute(api.db);
      expect(rows).toEqual([{ handled: 1, n: 5 }]);
      expect(calls).toBe(5);
    } finally {
      reply.handle = original;
      await other.close();
    }
  });

  it('một hồ sơ lỗi không chặn hồ sơ khác, và được làm lại lượt sau', async () => {
    const bad = await send(-10);
    const good = await send(-5);
    const original = reply.handle;
    reply.handle = async (trx, id, now) => {
      await original(trx, id, now);
      if (id === bad.id) throw new Error('hỏng một lần');
    };
    try {
      await deadlines.sweep();
    } finally {
      reply.handle = original;
    }
    expect(await read(bad.id)).toMatchObject({ status: 'sent', handled: 0 });
    expect(await read(good.id)).toMatchObject({ status: 'expired', handled: 1 });
    await deadlines.sweep();
    expect(await read(bad.id)).toMatchObject({ status: 'expired', handled: 1 });
  });

  it('xử lý mà quên đổi trạng thái thì báo lỗi và hủy, không lặp mãi trong im lặng', async () => {
    const { id } = await send(0);
    const original = reply.handle;
    reply.handle = async (trx) => { await sql`UPDATE test_request SET handled = handled + 1 WHERE id = ${id}`.execute(trx); };
    api.logs.length = 0;
    try {
      await deadlines.sweep();
    } finally {
      reply.handle = original;
    }
    expect(await read(id)).toMatchObject({ status: 'sent', handled: 0 });
    expect(JSON.stringify(api.logs)).toContain('hồ sơ vẫn còn chờ');
  });
});

describe('mất Redis', () => {
  it('hàng đợi trong Redis bị xóa sạch giữa chừng: hạn vẫn chạy đúng nhờ lượt quét', async () => {
    const { id, dueAt } = await send(30);
    await deadlines.schedule(reply.name, id, dueAt);
    expect(await jobs()).toBe(1);
    await queue.obliterate({ force: true });
    expect(await jobs()).toBe(0);
    api.clock.advance(30);
    await wait(100);
    expect(await read(id)).toMatchObject({ status: 'sent' });
    await deadlines.sweep();
    expect(await read(id)).toEqual({ status: 'expired', handled: 1, handled_at: dueAt });
  });

  it('Redis chết hẳn: hẹn giờ không báo lỗi, đồng hồ quét tự chạy và vẫn xử lý; Redis sống lại thì hẹn giờ dùng lại được', async () => {
    proxy.cut();
    await until(() => api.app.get(Redis).status !== 'ready');
    const { id, dueAt } = await send(0);
    await deadlines.schedule(reply.name, id, dueAt);
    deadlines.startSweeping(50);
    await until(async () => (await read(id)).status === 'expired');
    deadlines.startSweeping(60_000);

    proxy.restore();
    await until(() => api.app.get(Redis).status === 'ready');
    const later = await send(0.005);
    await deadlines.schedule(reply.name, later.id, later.dueAt);
    api.clock.advance(0.005);
    await until(async () => (await read(later.id)).status === 'expired');
    expect(await read(later.id)).toMatchObject({ handled: 1 });
  });

  it('Redis im lặng: hẹn giờ không bắt người dùng chờ quá lâu', async () => {
    proxy.silence();
    const { id, dueAt } = await send(30);
    const startedAt = performance.now();
    await deadlines.schedule(reply.name, id, dueAt);
    expect(performance.now() - startedAt).toBeLessThan(2_000);
    proxy.cut();
  });
});
