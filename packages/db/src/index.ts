import { Kysely, PostgresDialect } from 'kysely';
import { Pool, type PoolConfig } from 'pg';
import type { DB } from './schema.ts';
import { customTypes } from './types.ts';

export type * from './schema.ts';

/** Mỗi tiến trình gọi một lần rồi dùng chung, tắt bằng `db.destroy()`. */
export function createDb(config: PoolConfig): Kysely<DB> {
  const pool = new Pool({
    ...config,
    types: customTypes,
    // Pool chờ xong hàm này mới giao kết nối. Lỗi ở đây thì pool bỏ kết nối đó và báo lỗi cho nơi gọi, không mất chỗ trong `max`.
    // eslint-disable-next-line @typescript-eslint/no-misused-promises -- @types/pg ghi thiếu, pg-pool 3.14 có chờ Promise.
    onConnect: async (client) => {
      // Kết nối đang cho mượn (giữa hai lệnh của một giao dịch) thì pool không nghe hộ. Lệnh kế tiếp sẽ báo lỗi cho nơi gọi.
      client.on('error', () => {});
      // Khung xem lấy giá theo current_date, nên "hôm nay" phải là ngày ở Việt Nam, không phải ngày UTC.
      await client.query(`SET TIME ZONE 'Asia/Ho_Chi_Minh'`);
    },
  });
  // PostgreSQL khởi động lại thì các kết nối đang mở bị ngắt. Không ai nghe 'error' là Node dừng cả tiến trình.
  // Chỉ ghi mã và thông điệp: đối tượng lỗi, client có thể kèm thông tin đăng nhập.
  pool.on('error', (error: Error & { code?: string }) => {
    console.error(`Mất kết nối PostgreSQL: ${error.code ?? 'không có mã'} ${error.message}`);
  });
  return new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
}
