// eslint-disable-next-line no-restricted-syntax -- nơi duy nhất mở cơ sở dữ liệu
import { createDb, type DB } from '@rider-trip/db';
import { Kysely } from 'kysely';
import type { Config } from './config.ts';
import type { AppLogger } from './logger.ts';
import { requestContext } from './request-context.ts';

/** Tiêm bằng tên lớp này. Là chính `Kysely<DB>` do `createDb` tạo. */
export abstract class Database extends Kysely<DB> {}

/**
 * Chặn ở chỗ mượn kết nối: câu lệnh chạy bằng `trx` dùng lại kết nối của giao dịch nên không qua đây, mọi câu lệnh khác đều phải qua.
 * Giới hạn: việc chạy ngoài ngữ cảnh của yêu cầu, ví dụ sự kiện của `req.socket`, thì không có gì để chặn. Đừng truy vấn ở đó.
 * Vì vậy service quên `withRecord`, ghi bằng `this.db` ở trong hay ở cạnh `withRecord`, hoặc chạy tiếp sau khi nó xong, đều bị chặn.
 */
function trxOnlyGate(): void {
  if (requestContext.getStore()?.trxOnly) {
    throw new Error('Chỗ này chỉ được truy vấn bằng `trx`: trong API cần quyền là trx của access.withRecord(), trong Deadline.handle là trx được truyền vào.');
  }
}

export function openDatabase({ DATABASE_URL }: Pick<Config, 'DATABASE_URL'>, logger: AppLogger): Database {
  return createDb({ connectionString: DATABASE_URL }, (message) => logger.warn(message), trxOnlyGate);
}
