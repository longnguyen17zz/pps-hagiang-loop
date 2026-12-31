import { randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { DB } from '@rider-trip/db';
import type { Insertable, Transaction } from 'kysely';
import { Clock } from './clock.ts';
import { mask } from './mask.ts';

type Entry<Table extends 'access_log' | 'audit_log' | 'status_history'> = Omit<Insertable<DB[Table]>, 'id' | 'at'>;

const EPOCH = Date.UTC(2026, 0, 1);
const PER_MILLISECOND = 4096;

/**
 * Nơi duy nhất ghi ba bảng nhật ký. Luôn nhận giao dịch đang làm việc chính: ghi nhật ký hỏng thì việc chính cũng hủy.
 *
 * Cột id là bigint bắt buộc nhưng cơ sở dữ liệu không tự đánh số, nên số do ở đây tạo: mili giây từ đầu năm 2026
 * nhân 4096, cộng số ngẫu nhiên để hai máy chủ ít khi trùng. Tăng dần theo giờ, tới năm 2095 vẫn trong khoảng số
 * JavaScript giữ chính xác.
 */
@Injectable()
export class Journal {
  private lastId = 0;

  constructor(private readonly clock: Clock) {}

  /** Ai đã mở dữ liệu nhạy cảm nào, vì sao. */
  access(trx: Transaction<DB>, entry: Entry<'access_log'>): Promise<void> {
    return this.insert(trx, 'access_log', entry);
  }

  /** Thao tác quan trọng. `before`, `after` tự che giấy tờ, số tài khoản, vị trí, bí mật. */
  audit(trx: Transaction<DB>, entry: Omit<Entry<'audit_log'>, 'before' | 'after'> & { before?: object; after?: object }): Promise<void> {
    const json = (value: object | undefined) => (value ? JSON.stringify(mask(value)) : null);
    return this.insert(trx, 'audit_log', { ...entry, before: json(entry.before), after: json(entry.after) });
  }

  /** Đổi trạng thái của một hồ sơ. */
  statusChange(trx: Transaction<DB>, entry: Entry<'status_history'>): Promise<void> {
    return this.insert(trx, 'status_history', entry);
  }

  private async insert<Table extends 'access_log' | 'audit_log' | 'status_history'>(trx: Transaction<DB>, table: Table, entry: Entry<Table>) {
    const at = this.clock.now();
    // Trong một tiến trình số luôn tăng nên không trùng. Trùng với tiến trình khác thì lấy số khác.
    for (let attempt = 0; attempt < 10; attempt++) {
      this.lastId = Math.max((at.getTime() - EPOCH) * PER_MILLISECOND + randomInt(PER_MILLISECOND), this.lastId + 1);
      const row = { ...entry, id: this.lastId, at } as unknown as Insertable<DB[Table]>;
      const { numInsertedOrUpdatedRows } = await trx.insertInto(table).values(row)
        .onConflict((conflict) => conflict.doNothing()).executeTakeFirstOrThrow();
      if (numInsertedOrUpdatedRows === 1n) return;
    }
    throw new Error(`Không tạo được số thứ tự cho ${table}`);
  }
}
