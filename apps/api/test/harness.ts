import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { connect, createServer, type AddressInfo, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import type { Provider, Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { createClient } from '@rider-trip/contracts';
import { inject } from 'vitest';
import { hashSessionToken } from '../src/access/actor.ts';
import { AppModule, NEST_OPTIONS, setUpHttp } from '../src/app.ts';
import { Clock } from '../src/clock.ts';
import { readConfig } from '../src/config.ts';
import { Cipher } from '../src/crypto.ts';
import { Database } from '../src/database.ts';
import { AppLogger } from '../src/logger.ts';
import { documentNumberPlace } from '../src/partner/document.controller.ts';

/** Giá trị trong .env.example, là thứ `pnpm dev` dùng. */
export const exampleEnv = parseEnv(readFileSync(new URL('../../../.env.example', import.meta.url), 'utf8')) as Record<string, string>;

export const testConfig = (overrides: Record<string, string> = {}) => readConfig({
  ...exampleEnv,
  NODE_ENV: 'test',
  DATABASE_URL: inject('databaseUrl'),
  REDIS_URL: inject('redisUrl'),
  FILE_DIR: join(tmpdir(), 'rider-trip-khong-dung'),
  RATE_LIMIT_PER_MINUTE: '100000',
  ...overrides,
});

export class FakeClock extends Clock {
  constructor(private time = Date.parse('2027-01-10T09:00:00+07:00')) {
    super();
  }
  override now() {
    return new Date(this.time);
  }
  advance(minutes: number) {
    this.time += minutes * 60_000;
  }
}

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function until(condition: () => boolean | Promise<boolean>, patienceMs = 10_000): Promise<void> {
  const deadline = performance.now() + patienceMs;
  while (!(await condition())) {
    if (performance.now() > deadline) throw new Error(`Chờ quá ${patienceMs} ms: ${condition.toString()}`);
    await wait(20);
  }
}

interface AppOptions {
  env?: Record<string, string>;
  controllers?: Type[];
  providers?: Provider[];
}

/** Các cổng từ 1024 trở lên mà `fetch` không chịu gọi ("bad port"). Windows có thể cấp trúng một trong số này. */
const BAD_PORTS = new Set([
  1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080,
]);

async function listenOnFetchablePort(server: Server): Promise<number> {
  for (;;) {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve(); });
    });
    const { port } = server.address() as AddressInfo;
    if (!BAD_PORTS.has(port)) return port;
    await new Promise((resolve) => server.close(resolve));
  }
}

/** API thật, nghe ở một cổng thật, chỉ thay đồng hồ và nơi ghi nhật ký. */
export async function startApp({ env = {}, controllers = [], providers = [] }: AppOptions = {}) {
  const config = testConfig(env);
  const clock = new FakeClock();
  const logs: Record<string, unknown>[] = [];
  const logger = new AppLogger('info', { write: (line) => void logs.push(JSON.parse(line) as Record<string, unknown>) });
  const root = AppModule.register(config, logger);
  root.controllers?.push(...controllers);
  root.providers?.push(...providers);
  const module = await Test.createTestingModule({ imports: [root] }).overrideProvider(Clock).useValue(clock).compile();
  const app = module.createNestApplication<NestExpressApplication>({ ...NEST_OPTIONS, logger });
  setUpHttp(app, config, logger);
  await app.init();
  const baseUrl = `http://127.0.0.1:${await listenOnFetchablePort(app.getHttpServer())}`;
  return {
    app, baseUrl, clock, logs, config,
    db: app.get(Database),
    client: (token?: string) => createClient({ baseUrl, token: () => token }),
    close: () => app.close(),
  };
}
export type TestApp = Awaited<ReturnType<typeof startApp>>;

const PAST = new Date('2026-06-01T00:00:00Z');
const FUTURE = new Date('2030-01-01T00:00:00Z');

/** Tạo dữ liệu riêng cho từng kiểm thử, id mới mỗi lần nên không đụng nhau. */
export function fixtures(db: Database, cipher: Cipher) {
  const haGiang = async () => (await db.selectFrom('province').select('id').where('code', '=', 'HG').executeTakeFirstOrThrow()).id;

  async function province() {
    const id = randomUUID();
    await db.insertInto('province').values({ id, code: id.slice(0, 8), name: 'Tỉnh thử', status: 'trial' }).execute();
    return { id, code: id.slice(0, 8) };
  }

  /** Tài khoản kèm phiên đăng nhập. Token chỉ có ở đây, cơ sở dữ liệu giữ bản băm. */
  async function person({ role, provinceId = null, staff = role === 'office' }: { role: string; provinceId?: string | null; staff?: boolean }) {
    const accountId = randomUUID();
    const token = randomBytes(32).toString('base64url');
    await db.insertInto('account').values({
      id: accountId, display_name: 'Người thử', email: `${accountId}@example.com`, language: 'vi', status: 'active', failed_logins: 0, created_at: PAST,
    }).execute();
    const deviceId = randomUUID();
    await db.insertInto('device').values({
      id: deviceId, account_id: accountId, platform: 'web', session_hash: hashSessionToken(token), last_seen_at: PAST, expires_at: FUTURE,
    }).execute();
    const roleId = randomUUID();
    await db.insertInto('account_role').values({ id: roleId, account_id: accountId, role_code: role, province_id: provinceId, granted_at: PAST }).execute();
    const staffId = staff ? randomUUID() : null;
    if (staffId) {
      await db.insertInto('staff').values({ id: staffId, account_id: accountId, full_name: 'Nhân viên thử', work_phone: '+84000000000', status: 'working' }).execute();
    }
    return { accountId, token, deviceId, roleId, staffId };
  }

  async function partner(provinceId: string) {
    const id = randomUUID();
    await db.insertInto('partner').values({
      id, province_id: provinceId, type: 'rider', display_name: 'Xế thử', legal_name: 'Xế thử', contact_phone: '+84000000001',
      status: 'checking', payment_mode: 'no_deposit', instant_accept: false, created_at: PAST,
    }).execute();
    return id;
  }

  async function document(owner: { partnerId: string } | { vehicleId: string }, number: string | null, stored?: string) {
    const id = randomUUID();
    const mediaId = randomUUID();
    const uploader = await person({ role: 'partner' });
    await db.insertInto('media').values({
      id: mediaId, uploaded_by: uploader.accountId, kind: 'image', storage_key: `thu/${mediaId}`, sensitivity: 'sensitive', checksum: '0'.repeat(64),
    }).execute();
    await db.insertInto('partner_document').values({
      id,
      ...('partnerId' in owner ? { partner_id: owner.partnerId } : { vehicle_id: owner.vehicleId }),
      type: 'id_card', media_id: mediaId, result: 'pending', expires_at: '2030-05-01',
      number_encrypted: stored ?? (number && cipher.encryptText(number, documentNumberPlace(id))),
    }).execute();
    return id;
  }

  const accessLog = (recordId: string) => db.selectFrom('access_log')
    .select(['account_id', 'resource', 'reason', 'at']).where('record_id', '=', recordId).execute();

  return { haGiang, province, person, partner, document, accessLog };
}

/** Đứng giữa API và PostgreSQL hoặc Redis thật, để giả cảnh đứt mạng mà không đụng container. */
export async function startProxy(target: string) {
  const { hostname, port } = new URL(target);
  const sockets = new Set<Socket>();
  let mode: 'open' | 'silent' | 'refuse' = 'open';
  let accepted = 0;
  const server = createServer((client) => {
    accepted++;
    if (mode === 'refuse') return void client.destroy();
    const upstream = connect(Number(port), hostname);
    for (const [from, to] of [[client, upstream], [upstream, client]] as const) {
      sockets.add(from);
      from.on('error', () => to.destroy());
      from.on('close', () => { sockets.delete(from); to.destroy(); });
      from.on('data', (data) => { if (mode !== 'silent') to.write(data); });
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = new URL(target);
  url.port = String((server.address() as AddressInfo).port);
  return {
    url: url.toString(),
    connections: () => accepted,
    /** Vẫn nhận kết nối nhưng không trả lời gì. */
    silence: () => { mode = 'silent'; },
    /** Ngắt mọi kết nối và từ chối kết nối mới. */
    cut: () => { mode = 'refuse'; for (const socket of sockets) socket.destroy(); },
    restore: () => { mode = 'open'; },
    close: () => { for (const socket of sockets) socket.destroy(); server.close(); },
  };
}
