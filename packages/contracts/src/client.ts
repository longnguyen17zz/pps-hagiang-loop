import { api } from './api.ts';
import type { Endpoint, RequestOf, ResponseOf } from './endpoint.ts';
import { errorBody, type ErrorBody, type ErrorCode } from './errors.ts';

/** NETWORK: không tới được máy chủ, đứt giữa chừng hoặc quá giờ chờ. UNKNOWN: máy chủ trả thứ không đúng dạng, ví dụ trang lỗi của proxy hoặc mã lỗi mới hơn app. */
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

export interface CallOptions {
  /** Để nơi gọi tự hủy. Khi đó lỗi là `AbortError`, không phải `ApiError`. */
  signal?: AbortSignal;
  /** Chờ tối đa bao lâu, tính cả lúc nhận nội dung. Mặc định 15 giây; quá giờ là NETWORK. */
  timeoutMs?: number;
}

const TIMEOUT_MS = 15_000;

/**
 * Chạy `work` có giới hạn giờ và hủy được. Dùng AbortController + setTimeout vì React Native chưa có AbortSignal.timeout, AbortSignal.any.
 * Không chờ `fetch` báo lại khi bị hủy: có bản không dừng lúc đang nhận nội dung.
 */
async function limited<Result>(work: (signal: AbortSignal) => Promise<Result>, { signal, timeoutMs = TIMEOUT_MS }: CallOptions): Promise<Result> {
  const cancelled = () => Object.assign(new Error('Nơi gọi đã hủy'), { name: 'AbortError' });
  if (signal?.aborted) throw cancelled(); // Hủy từ trước thì không gửi gì đi.
  const controller = new AbortController();
  let stop!: (error: Error) => void;
  const stopped = new Promise<never>((_, reject) => { stop = reject; });
  const cancel = () => stop(cancelled());
  const timer = setTimeout(() => stop(new ApiError('NETWORK', 0)), timeoutMs);
  signal?.addEventListener('abort', cancel);
  try {
    return await Promise.race([stopped, work(controller.signal)]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
    controller.abort(); // Dừng yêu cầu còn dở. Đã xong thì không có tác dụng gì.
  }
}

type Loose = { params?: Record<string, unknown>; query?: Record<string, unknown>; body?: unknown };
type Caller<E extends Endpoint> = unknown extends RequestOf<E>
  ? (request?: Record<string, never>, options?: CallOptions) => Promise<ResponseOf<E>>
  : (request: RequestOf<E>, options?: CallOptions) => Promise<ResponseOf<E>>;
export type ApiClient = { [Name in keyof typeof api]: Caller<(typeof api)[Name]> };

function urlOf({ path }: Endpoint, { params = {}, query = {} }: Loose): string {
  const filled = path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(String(params[name])));
  const pairs = Object.entries(query).filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);
  return pairs.length > 0 ? `${filled}?${pairs.join('&')}` : filled;
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Hàm gọi API có kiểu đầy đủ, dùng được trên trình duyệt, React Native và Node. Lỗi luôn là `ApiError`, trừ khi nơi gọi tự hủy. */
export function createClient({ baseUrl, token }: ClientOptions): ApiClient {
  const call = async (target: Endpoint, request: Loose = {}, options: CallOptions = {}): Promise<unknown> => {
    const session = token?.();
    const headers: Record<string, string> = { accept: 'application/json' };
    if (session) headers.authorization = `Bearer ${session}`;
    if (request.body !== undefined) headers['content-type'] = 'application/json';

    const { ok, status, text } = await limited(async (signal) => {
      try {
        const response = await fetch(baseUrl + urlOf(target, request), {
          method: target.method,
          headers,
          ...(request.body !== undefined && { body: JSON.stringify(request.body) }),
          signal,
        });
        return { ok: response.ok, status: response.status, text: await response.text() };
      } catch {
        throw new ApiError('NETWORK', 0);
      }
    }, options);
    const data = parse(text);
    if (ok && data !== undefined) return data;
    const failure = errorBody.safeParse(data);
    if (failure.success) throw new ApiError(failure.data.error.code, status, failure.data.error);
    throw new ApiError('UNKNOWN', status);
  };
  return Object.fromEntries(Object.entries(api).map(([name, target]) =>
    [name, (request?: Loose, options?: CallOptions) => call(target, request, options)])) as unknown as ApiClient;
}
