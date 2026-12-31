import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  requestId: string;
  /**
   * true: chỉ truy vấn được bằng `trx` đã được trao, mọi truy vấn khác bị chặn (xem database.ts).
   * Dùng cho API cần quyền, nơi `trx` chỉ có trong `access.withRecord`, và cho việc xử lý hạn. API công khai thì để trống.
   */
  trxOnly?: boolean;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();
