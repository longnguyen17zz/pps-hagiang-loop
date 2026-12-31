import { Kysely, PostgresDialect } from 'kysely';
import { Pool, type ClientBase, type PoolClient, type PoolConfig } from 'pg';
import type { DB } from './schema.ts';
import { customTypes } from './types.ts';

export type * from './schema.ts';

/**
 * Mỗi tiến trình gọi một lần rồi dùng chung, tắt bằng `db.destroy()`.
 * `warn` nhận thông báo mất kết nối, chỉ gồm mã và thông điệp: đối tượng lỗi, client có thể kèm thông tin đăng nhập.
 * `beforeConnect` chạy ngay trước mỗi lần mượn kết nối, tức là trước mọi truy vấn không nằm trong một giao dịch đang mở. Ném lỗi ở đó là chặn được truy vấn.
 */
export function createDb(
  config: PoolConfig,
  warn = (message: string) => console.error(message),
  beforeConnect?: () => void,
): Kysely<DB> {
  const pool = new Pool({
    connectionTimeoutMillis: 5_000,
    // PostgreSQL tự hủy lệnh chạy quá lâu, kết nối vẫn dùng tiếp được.
    statement_timeout: 10_000,
    idle_in_transaction_session_timeout: 30_000,
    // Lưới cuối, khi PostgreSQL không trả lời gì cả. Phải dài hơn statement_timeout.
    query_timeout: 12_000,
    ...config,
    types: customTypes,
    // Pool chờ xong hàm này mới giao kết nối. Lỗi ở đây thì pool bỏ kết nối đó và báo lỗi cho nơi gọi, không mất chỗ trong `max`.
    // eslint-disable-next-line @typescript-eslint/no-misused-promises -- @types/pg ghi thiếu, pg-pool 3.14 có chờ Promise.
    onConnect: async (client) => {
      // Kết nối đang cho mượn (giữa hai lệnh của một giao dịch) thì pool không nghe hộ. Lệnh kế tiếp sẽ báo lỗi cho nơi gọi.
      client.on('error', () => {});
      closeWhenSilent(client);
      // Khung xem lấy giá theo current_date, nên "hôm nay" phải là ngày ở Việt Nam, không phải ngày UTC.
      await client.query(`SET TIME ZONE 'Asia/Ho_Chi_Minh'`);
    },
  });
  // PostgreSQL khởi động lại thì các kết nối đang mở bị ngắt. Không ai nghe 'error' là Node dừng cả tiến trình.
  pool.on('error', (error: Error & { code?: string }) => {
    warn(`Mất kết nối PostgreSQL: ${error.code ?? 'không có mã'} ${error.message}`);
  });
  if (beforeConnect) {
    const connect = pool.connect.bind(pool) as () => Promise<PoolClient>;
    pool.connect = (() => {
      beforeConnect();
      return connect();
    }) as typeof pool.connect;
  }
  return new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
}

/** `pg` hết giờ chờ thì chỉ báo lỗi rồi trả kết nối đang kẹt về pool, người mượn sau lại kẹt tiếp. Đóng luôn để pool bỏ nó. */
function closeWhenSilent(client: ClientBase): void {
  const target = client as unknown as { query: (...args: unknown[]) => unknown; end: () => Promise<void> };
  const query = target.query.bind(client);
  target.query = (...args) => {
    const sent = query(...args);
    if (sent instanceof Promise) {
      sent.catch((error: Error) => {
        if (error.message === 'Query read timeout') void target.end();
      });
    }
    return sent;
  };
}
