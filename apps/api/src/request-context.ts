import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  requestId: string;
  /**
   * API cần quyền mà chưa kiểm trên bản ghi cụ thể thì là 'unchecked': mọi truy vấn bị chặn (xem database.ts).
   * API công khai và việc chạy nền thì để trống.
   */
  access?: 'unchecked' | 'allowed';
}

export const requestContext = new AsyncLocalStorage<RequestContext>();
