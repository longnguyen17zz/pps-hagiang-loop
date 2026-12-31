export const HIDDEN = '[ẩn]';

/**
 * Tên trường không được ghi vào nhật ký, viết liền chữ thường. Khớp một phần tên: `number` che cả number_encrypted, numberLast4.
 * Kiểm thử đối chiếu danh sách này với mọi trường mức "Nhạy cảm" trong docs/ba/19-tu-dien-du-lieu.md.
 */
const SENSITIVE = [
  'password', 'secret', 'token', 'cookie', 'authorization', 'encrypted', 'hash', 'otp', 'apikey',
  'number', 'bank', 'holder', 'birthdate', 'fullname', 'legalname', 'email', 'phone', 'address', 'plate',
  'taikhoan', 'location', 'latitude', 'longitude', 'coordinates',
];
const SENSITIVE_EXACT = new Set(['code', 'session', 'plaintext']);
/** Tên ngắn, khớp phần của tên khác thì che nhầm ("lastKnown" có "stk"), nên phải là một từ riêng: soCccd, so_cccd, startPoint. */
const SENSITIVE_WORD = /\b(cccd|cmnd|stk|sdt|iban|dob|gps|geo|lat|lng|lon|pin|positions?|points?|account ?no|id ?card|passport)\d*\b/;

function isSensitive(name: string): boolean {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const words = name.replace(/([a-z0-9])([A-Z])|([A-Z])(?=[A-Z][a-z])/g, '$1$3 $2').replace(/[^A-Za-z0-9]+/g, ' ').toLowerCase();
  return SENSITIVE_EXACT.has(key) || SENSITIVE_WORD.test(words) || SENSITIVE.some((part) => key.includes(part));
}

/**
 * Xóa mật khẩu trong địa chỉ kết nối và token lỡ nằm giữa câu chữ. Mật khẩu có thể chứa @, nên lấy tới dấu @ cuối cùng.
 * Mọi đoạn lặp đều có giới hạn độ dài: không có thì một chuỗi rất dài làm cả tiến trình đứng nhiều giây.
 */
const scrub = (text: string) => text
  .replace(/(\b\w{1,20}:\/\/[^\s/:@]{0,200}:)\S{1,500}@/g, `$1${HIDDEN}@`)
  .replace(/([?&]password=)[^\s&]+/gi, `$1${HIDDEN}`)
  .replace(/\bBearer\s+\S+/gi, `Bearer ${HIDDEN}`);

/**
 * Lỗi để ghi nhật ký. Lỗi PostgreSQL chỉ giữ mã, bảng, ràng buộc: `message` và `detail` của nó chép lại dữ liệu người dùng nhập.
 * SyntaxError cũng vậy: JSON.parse chép một đoạn nội dung vào `message`.
 */
function describeError(error: Error, depth: number): Record<string, unknown> {
  const source = error as Error & Record<string, unknown>;
  const fromPostgres = 'severity' in source && 'routine' in source;
  const frames = (error.stack ?? '').split('\n').filter((line) => line.startsWith('    at ')).slice(0, 12).map((line) => line.trim());
  return {
    type: error.name,
    ...(typeof source.code === 'string' && { errorCode: source.code }),
    ...(fromPostgres ? { table: source.table, constraint: source.constraint } : { message: error instanceof SyntaxError ? HIDDEN : scrub(error.message) }),
    stack: frames,
    ...(error.cause !== undefined && { cause: mask(error.cause, depth + 1) }),
  };
}

/** Bản sao đã che, dùng cho cả nhật ký máy chủ và audit_log. */
export function mask(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return scrub(value);
  if (typeof value !== 'object' || value === null) return value;
  if (value instanceof Date) return value;
  if (depth > 6 || ArrayBuffer.isView(value)) return HIDDEN;
  if (value instanceof Error) return describeError(value, depth);
  if (Array.isArray(value)) return value.map((item) => mask(item, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([name, item]) =>
    [name, isSensitive(name) && item !== null && item !== undefined ? HIDDEN : mask(item, depth + 1)]));
}
