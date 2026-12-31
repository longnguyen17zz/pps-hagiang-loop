import * as z from 'zod';

const KEY_BYTES = 32;
/** Khóa trong .env.example giải mã ra chữ bắt đầu như thế này, để nhận ra và từ chối ở production. */
const DEV_KEY_PREFIX = 'KHOA-THU-';
const DEV_PASSWORD = 'rider_dev';

const secretKey = z.string().transform((text, ctx) => {
  const key = Buffer.from(text, 'base64');
  if (key.length !== KEY_BYTES || key.toString('base64') !== text) ctx.addIssue({ code: 'custom', message: `phải đúng ${KEY_BYTES} byte, viết dạng base64` });
  else if (key.every((byte) => byte === key[0])) ctx.addIssue({ code: 'custom', message: 'mọi byte giống nhau, phải tạo ngẫu nhiên' });
  else return key;
  return z.NEVER;
});

const encryptionKeys = z.string()
  .transform((text) => text.split(',').map((pair) => pair.trim().split(':')))
  .pipe(z.array(z.tuple([z.string().regex(/^[a-z0-9]{1,10}$/, 'mã khóa chỉ gồm a-z, 0-9'), secretKey])))
  .refine((pairs) => new Set(pairs.map(([name]) => name)).size === pairs.length, 'hai khóa trùng mã')
  .transform((pairs) => new Map(pairs));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  API_HOST: z.string().min(1),
  API_PORT: z.coerce.number().int().min(0).max(65535),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  /** Web được phép gọi API từ trình duyệt, cách nhau bằng dấu phẩy. */
  CORS_ORIGINS: z.string().transform((text) => text.split(',').map((item) => item.trim()).filter(Boolean))
    .pipe(z.array(z.url({ protocol: /^https?$/ }).refine((url) => URL.canParse(url) && new URL(url).origin === url, 'chỉ gồm giao thức, tên miền, cổng'))),
  /** Số lớp proxy đứng trước API. Đặt sai thì giới hạn số lần gọi tính nhầm người. */
  TRUSTED_PROXIES: z.coerce.number().int().min(0).max(5),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1),
  /** "mã:khóa,mã:khóa". Khóa đầu dùng để mã hóa mới, các khóa sau chỉ để đọc dữ liệu cũ. */
  ENCRYPTION_KEYS: encryptionKeys,
  /** Khóa băm tìm trùng. Đổi khóa này thì phải băm lại mọi number_hash. */
  HASH_KEY: secretKey,
  FILE_DIR: z.string().min(1),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']),
});

/** Mật khẩu `pg` sẽ dùng có thể nằm ở hai chỗ, và có thể viết dạng %xx. */
function usesDevPassword(databaseUrl: string): boolean {
  const { password, searchParams } = new URL(databaseUrl);
  // Mượn cách đọc của URLSearchParams vì nó không báo lỗi khi gặp % viết sai; dấu + ở đây là chính nó.
  const decoded = new URLSearchParams(`p=${password.replaceAll('+', '%2B')}`).get('p');
  return [decoded, ...searchParams.getAll('password')].includes(DEV_PASSWORD);
}

/** Xét sau khi từng biến đã đúng dạng. */
function crossCheck(config: Config): string[] {
  const problems: string[] = [];
  const keys = [...config.ENCRYPTION_KEYS.values()];
  if (keys.some((key) => key.equals(config.HASH_KEY))) problems.push('HASH_KEY: phải khác khóa mã hóa');
  if (config.NODE_ENV !== 'production') return problems;
  const isDevKey = (key: Buffer) => key.toString('latin1').startsWith(DEV_KEY_PREFIX);
  if (keys.some(isDevKey)) problems.push('ENCRYPTION_KEYS: đang là khóa thử, không dùng được ở production');
  if (isDevKey(config.HASH_KEY)) problems.push('HASH_KEY: đang là khóa thử, không dùng được ở production');
  if (usesDevPassword(config.DATABASE_URL)) problems.push('DATABASE_URL: đang dùng mật khẩu của máy dev');
  if (config.CORS_ORIGINS.some((url) => !url.startsWith('https://'))) problems.push('CORS_ORIGINS: ở production phải là https');
  return problems;
}

export type Config = z.infer<typeof schema>;
/** Để tiêm bằng `@Inject(CONFIG) config: Config`. */
export const CONFIG = Symbol('CONFIG');

/** Kiểm biến môi trường. Thông báo lỗi chỉ có tên biến và lý do, không bao giờ có giá trị. */
export function readConfig(env: Record<string, string | undefined>): Config {
  const result = schema.safeParse(env);
  const problems = result.success ? crossCheck(result.data) : result.error.issues.map(({ path, message }) => {
    const name = String(path[0]);
    return `${name}: ${env[name] === undefined ? 'chưa đặt' : message}`;
  });
  if (result.success && problems.length === 0) return result.data;
  throw new Error(`Cấu hình sai, API không khởi động. Xem mẫu trong .env.example.\n${[...new Set(problems)].map((line) => `  ${line}`).join('\n')}`);
}
