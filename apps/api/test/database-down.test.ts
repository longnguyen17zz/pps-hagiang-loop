import { connect, createServer, type AddressInfo } from 'node:net';
import { createDb } from '@rider-trip/db';
import { sql } from 'kysely';
import { afterEach, describe, expect, inject, it } from 'vitest';
import { toApiException } from '../src/errors.ts';
import { startApp, startProxy, until } from './harness.ts';

const stops: (() => unknown)[] = [];
afterEach(async () => {
  for (const stop of stops.splice(0).reverse()) await stop();
});

const SHORT = { connectionTimeoutMillis: 300, query_timeout: 300 };
const VIETNAM = [{ zone: 'Asia/Ho_Chi_Minh' }];

function open(url: string, limits = {}) {
  const db = createDb({ connectionString: url, max: 1, ...limits }, () => {});
  stops.push(() => db.destroy());
  return { db, one: async () => (await sql`SELECT current_setting('TimeZone') AS zone`.execute(db)).rows };
}
async function setup(limits = {}) {
  const proxy = await startProxy(inject('databaseUrl'));
  stops.push(proxy.close);
  return { proxy, ...open(proxy.url, limits) };
}

describe('createDb không chờ mãi', () => {
  it('có sẵn giới hạn mà không cần ai nhớ đặt', async () => {
    const { db } = await setup();
    const { rows } = await sql`SELECT current_setting('statement_timeout') AS statement,
      current_setting('idle_in_transaction_session_timeout') AS idle`.execute(db);
    expect(rows).toEqual([{ statement: '10s', idle: '30s' }]);
  });

  it('PostgreSQL nhận kết nối nhưng không trả lời lời chào', async () => {
    const { proxy, one } = await setup(SHORT);
    proxy.silence();
    await expect(one()).rejects.toThrow(/timeout/i);
    proxy.restore();
    expect(await one()).toEqual(VIETNAM);
  });

  it('đăng nhập xong nhưng không trả lời lệnh SET TIME ZONE', async () => {
    let stuck = true;
    const target = new URL(inject('databaseUrl'));
    const port = Number(target.port);
    const server = createServer((client) => {
      const upstream = connect(port, target.hostname);
      let loggedIn = false;
      client.on('error', () => upstream.destroy()).on('close', () => upstream.destroy());
      upstream.on('error', () => client.destroy()).on('close', () => client.destroy());
      client.on('data', (data) => { if (!(stuck && loggedIn)) upstream.write(data); });
      // Gói 'Z' dài 6 byte ở cuối nghĩa là đăng nhập xong, sẵn sàng nhận lệnh. Từ đó nuốt mọi lệnh.
      upstream.on('data', (data) => { client.write(data); loggedIn ||= data.at(-6) === 'Z'.charCodeAt(0); });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    stops.push(() => server.close());
    target.port = String((server.address() as AddressInfo).port);
    const { one } = open(target.toString(), SHORT);
    // Hai lần với max là 1: lần đầu không được làm mất chỗ trong pool.
    await expect(one()).rejects.toThrow('Query read timeout');
    await expect(one()).rejects.toThrow('Query read timeout');
    stuck = false;
    expect(await one()).toEqual(VIETNAM);
  });

  it('im lặng giữa chừng: lệnh báo lỗi, kết nối kẹt bị bỏ, lệnh sau dùng kết nối mới', async () => {
    const { proxy, one } = await setup(SHORT);
    await one();
    proxy.silence();
    await expect(one()).rejects.toThrow('Query read timeout');
    proxy.restore();
    expect(await one()).toEqual(VIETNAM);
    expect(proxy.connections()).toBe(2);
  });

  it('im lặng giữa giao dịch: báo lỗi, không treo, sau đó dùng tiếp được', async () => {
    const { proxy, db, one } = await setup(SHORT);
    const error = await db.transaction().execute(async (trx) => {
      await sql`SELECT 1`.execute(trx);
      proxy.silence();
      await sql`SELECT 1`.execute(trx);
    }).catch((caught: unknown) => caught);
    expect(toApiException(error).code).toBe('UNAVAILABLE');
    proxy.restore();
    expect(await one()).toEqual(VIETNAM);
  });

  it('lệnh chạy quá lâu thì PostgreSQL tự hủy, kết nối dùng tiếp được', async () => {
    const { proxy, db, one } = await setup({ statement_timeout: 200 });
    await expect(sql`SELECT pg_sleep(5)`.execute(db)).rejects.toMatchObject({ code: '57014' });
    expect(await one()).toEqual(VIETNAM);
    expect(proxy.connections()).toBe(1);
  });
});

it.each(['40001', '40P01'])('PostgreSQL hủy giao dịch vì đụng nhau (%s): báo UNAVAILABLE để nơi gọi thử lại', async (code) => {
  const { db } = open(inject('databaseUrl'));
  const error = await sql`DO ${sql.lit(`BEGIN RAISE EXCEPTION USING ERRCODE = '${code}'; END`)}`.execute(db).catch((caught: unknown) => caught);
  expect(error).toMatchObject({ code });
  expect(toApiException(error)).toMatchObject({ code: 'UNAVAILABLE', cause: error });
});

describe('API khi mất PostgreSQL', () => {
  async function setupApi() {
    const proxy = await startProxy(inject('databaseUrl'));
    const api = await startApp({ env: { DATABASE_URL: proxy.url } });
    stops.push(proxy.close, api.close);
    await api.client().health();
    return { proxy, api };
  }

  it('báo UNAVAILABLE, ghi mất kết nối vào nhật ký chung, có lại thì tự chạy tiếp', async () => {
    const { proxy, api } = await setupApi();
    const places = () => api.client().listPlaces({ params: { provinceCode: 'HG' }, query: {} });
    await places();
    proxy.cut();
    // Chờ trước khi gọi tiếp: kết nối được mượn đúng lúc đứt thì lỗi về người gọi, không ghi dòng này.
    await until(() => api.logs.some(({ level, msg }) => level === 'warn' && String(msg).startsWith('Mất kết nối PostgreSQL: ')));
    await expect(api.client().health()).rejects.toMatchObject({ code: 'UNAVAILABLE', status: 503 });
    await expect(places()).rejects.toMatchObject({ code: 'UNAVAILABLE', status: 503 });
    proxy.restore();
    await until(async () => (await api.client().health().catch(() => undefined))?.status === 'ok');
    await places();
  });

  it('PostgreSQL im lặng thì health trả lời trong 3 giây', async () => {
    const { proxy, api } = await setupApi();
    proxy.silence();
    const startedAt = performance.now();
    await expect(api.client().health()).rejects.toMatchObject({ code: 'UNAVAILABLE' });
    expect(performance.now() - startedAt).toBeLessThan(3_000);
    proxy.cut();
  });
});
