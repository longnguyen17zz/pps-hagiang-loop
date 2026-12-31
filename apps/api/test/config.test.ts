import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { readConfig } from '../src/config.ts';
import { exampleEnv } from './harness.ts';

const key = () => randomBytes(32).toString('base64');
const production = (): Record<string, string | undefined> => ({
  ...exampleEnv, NODE_ENV: 'production', ENCRYPTION_KEYS: `k1:${key()}`, HASH_KEY: key(),
  DATABASE_URL: 'postgres://api:mat-khau-that@db.noi-bo/rider_trip', CORS_ORIGINS: 'https://ridertrip.example.com',
});
const failure = (env: Record<string, string | undefined>) => {
  try {
    readConfig(env);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('Cấu hình sai mà vẫn được nhận');
};

it('.env.example chạy được trên máy dev', () => {
  expect(readConfig(exampleEnv)).toMatchObject({ NODE_ENV: 'development', API_PORT: 4000, TRUSTED_PROXIES: 0 });
});

it('thiếu biến nào thì nêu đúng tên biến đó', () => {
  expect(failure({ ...exampleEnv, DATABASE_URL: undefined, HASH_KEY: undefined })).toMatch(/DATABASE_URL: chưa đặt\n {2}HASH_KEY: chưa đặt$/);
});

it.each([
  ['NODE_ENV', 'staging'],
  ['DATABASE_URL', 'mysql://nguoi:sieu-bi-mat@db/x'],
  ['REDIS_URL', 'http://:sieu-bi-mat@redis'],
  ['HASH_KEY', Buffer.from('sieu-bi-mat').toString('base64')],
  ['HASH_KEY', 'sieu-bi-mat!!'],
  ['HASH_KEY', Buffer.alloc(32).toString('base64')],
  ['HASH_KEY', Buffer.alloc(32, 'a').toString('base64')],
  ['ENCRYPTION_KEYS', `k1:${key()},k2:${Buffer.alloc(32).toString('base64')}`],
  ['ENCRYPTION_KEYS', 'sieu-bi-mat'],
  ['ENCRYPTION_KEYS', 'k1:sieu-bi-mat'],
  ['ENCRYPTION_KEYS', `k1:${key()},k1:${key()}`],
  ['CORS_ORIGINS', '*'],
  ['CORS_ORIGINS', 'http://localhost:3000/duong-dan'],
])('%s sai thì dừng, không in giá trị: %s', (name, value) => {
  const message = failure({ ...exampleEnv, [name]: value });
  expect(message).toContain(`${name}: `);
  expect(message).not.toContain('sieu-bi-mat');
  expect(message).not.toContain(value);
});

it('khóa băm không được trùng khóa mã hóa', () => {
  const same = key();
  expect(failure({ ...exampleEnv, ENCRYPTION_KEYS: `k1:${same}`, HASH_KEY: same })).toContain('HASH_KEY: phải khác');
});

it('production: cấu hình thật thì chạy; còn khóa thử, mật khẩu dev, http thì từ chối', () => {
  expect(readConfig(production()).NODE_ENV).toBe('production');
  const refused = (changes: Record<string, string | undefined>) => failure({ ...production(), ...changes });
  expect(refused({ ENCRYPTION_KEYS: exampleEnv.ENCRYPTION_KEYS })).toContain('ENCRYPTION_KEYS: đang là khóa thử');
  // Khóa thử đứng sau khóa thật, tưởng là "khóa cũ", cũng không được.
  expect(refused({ ENCRYPTION_KEYS: `k2:${key()},${exampleEnv.ENCRYPTION_KEYS}` })).toContain('ENCRYPTION_KEYS: đang là khóa thử');
  expect(refused({ HASH_KEY: exampleEnv.HASH_KEY })).toContain('HASH_KEY: đang là khóa thử');
  expect(refused({ DATABASE_URL: exampleEnv.DATABASE_URL })).toContain('DATABASE_URL: đang dùng mật khẩu của máy dev');
  for (const url of ['postgres://api:rider%5Fdev@db/x', 'postgres://api@db/x?password=rider_dev', 'postgres://api:mat-khau-that@db/x?password=rider%5Fdev', 'postgres://api:%72ider_dev@db/x?sslmode=require']) {
    expect(refused({ DATABASE_URL: url }), url).toContain('DATABASE_URL: đang dùng mật khẩu của máy dev');
  }
  expect(readConfig({ ...production(), DATABASE_URL: 'postgres://api:that%5F100%@db/x?sslmode=require' }).NODE_ENV).toBe('production');
  expect(refused({ CORS_ORIGINS: 'http://ridertrip.example.com' })).toContain('CORS_ORIGINS');
});
