import { api } from './api.ts';
import type { Endpoint, RequestOf, ResponseOf } from './endpoint.ts';
import { errorBody, type ErrorBody, type ErrorCode } from './errors.ts';

/** NETWORK: không tới được máy chủ. UNKNOWN: máy chủ trả thứ không đúng dạng, ví dụ trang lỗi của proxy hoặc mã lỗi mới hơn app. */
export class ApiError extends Error {
  readonly code: ErrorCode | 'NETWORK' | 'UNKNOWN';
  readonly status: number;
  readonly requestId: string | undefined;
  readonly fields: NonNullable<ErrorBody['error']['fields']>;

  constructor(code: ApiError['code'], status: number, detail?: ErrorBody['error']) {
    super(detail?.message ?? code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = detail?.requestId;
    this.fields = detail?.fields ?? [];
  }
}

export interface ClientOptions {
  /** Ví dụ http://127.0.0.1:4000, không có dấu / ở cuối. */
  baseUrl: string;
  /** Đọc phiên đăng nhập trước mỗi lần gọi. */
  token?: () => string | undefined;
}

type Loose = { params?: Record<string, unknown>; query?: Record<string, unknown>; body?: unknown };
type Caller<E extends Endpoint> = unknown extends RequestOf<E>
  ? (request?: Record<string, never>, options?: { signal?: AbortSignal }) => Promise<ResponseOf<E>>
  : (request: RequestOf<E>, options?: { signal?: AbortSignal }) => Promise<ResponseOf<E>>;
export type ApiClient = { [Name in keyof typeof api]: Caller<(typeof api)[Name]> };

function urlOf({ path }: Endpoint, { params = {}, query = {} }: Loose): string {
  const filled = path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(String(params[name])));
  const pairs = Object.entries(query).filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);
  return pairs.length > 0 ? `${filled}?${pairs.join('&')}` : filled;
}

/** Hàm gọi API có kiểu đầy đủ, dùng được trên trình duyệt, React Native và Node. Lỗi luôn là `ApiError`. */
export function createClient({ baseUrl, token }: ClientOptions): ApiClient {
  const call = async (target: Endpoint, request: Loose = {}, options: { signal?: AbortSignal } = {}): Promise<unknown> => {
    const session = token?.();
    const headers: Record<string, string> = { accept: 'application/json' };
    if (session) headers.authorization = `Bearer ${session}`;
    if (request.body !== undefined) headers['content-type'] = 'application/json';

    let response: Response;
    try {
      response = await fetch(baseUrl + urlOf(target, request), {
        method: target.method,
        headers,
        ...(request.body !== undefined && { body: JSON.stringify(request.body) }),
        ...options,
      });
    } catch (error) {
      if (options.signal?.aborted) throw error;
      throw new ApiError('NETWORK', 0);
    }
    const data: unknown = await response.json().catch(() => undefined);
    if (response.ok && data !== undefined) return data;
    const failure = errorBody.safeParse(data);
    if (failure.success) throw new ApiError(failure.data.error.code, response.status, failure.data.error);
    throw new ApiError('UNKNOWN', response.status);
  };
  return Object.fromEntries(Object.entries(api).map(([name, target]) =>
    [name, (request?: Loose, options?: { signal?: AbortSignal }) => call(target, request, options)])) as unknown as ApiClient;
}
