import { connect, createServer, type AddressInfo } from 'node:net';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createDb } from '../src/index.ts';
import { startMemoryDb } from './memory-db.ts';

let memory: Awaited<ReturnType<typeof startMemoryDb>>;
const crashes: unknown[] = [];
const onCrash = (error: unknown) => crashes.push(error);

beforeAll(async () => {
  memory = await startMemoryDb();
}, 60_000);
afterAll(() => memory.stop());

// Ngoài kiểm thử, 'uncaughtException' là lúc Node dừng tiến trình.
beforeEach(() => {
  crashes.length = 0;
  process.on('uncaughtException', onCrash);
});
afterEach(() => {
  process.off('uncaughtException', onCrash);
  vi.restoreAllMocks();
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 200));
const one = () => sql`SELECT 1 AS n`.execute(memory.db);

it('kết nối rảnh bị ngắt: tiến trình còn sống, ghi đúng một dòng chữ, truy vấn lại được', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  await one();
  await memory.restart();
  await settle();
  expect(crashes).toEqual([]);
  expect(log.mock.calls).toEqual([[expect.stringMatching(/^Mất kết nối PostgreSQL: /)]]);
  expect((await one()).rows).toEqual([{ n: 1 }]);
});

it('ngắt giữa giao dịch: tiến trình còn sống, giao dịch báo lỗi, truy vấn lại được', async () => {
  await expect(memory.db.transaction().execute(async (trx) => {
    await sql`SELECT 1`.execute(trx);
    await memory.restart();
    await settle();
    await sql`SELECT 1`.execute(trx);
  })).rejects.toThrow();
  expect(crashes).toEqual([]);
  expect((await one()).rows).toEqual([{ n: 1 }]);
});

it('đứt ngay lệnh đầu nhiều lần hơn max: nơi gọi nhận lỗi, không mất chỗ trong pool, sau đó truy vấn đúng múi giờ', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  let cuts = 0;
  let broken = true;
  // Đứng giữa createDb và PostgreSQL. Gói mở đầu bắt đầu bằng byte 0, mọi lệnh sau đó bắt đầu bằng một chữ cái.
  const proxy = createServer((client) => {
    const server = connect(memory.port, '127.0.0.1');
    client.on('error', () => server.destroy()).on('close', () => server.destroy());
    server.on('error', () => client.destroy()).on('close', () => client.destroy());
    server.on('data', (data) => client.write(data));
    client.on('data', (data) => {
      if (broken && data[0] !== 0) {
        cuts++;
        client.destroy();
      } else {
        server.write(data);
      }
    });
  });
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  const db = createDb({ host: '127.0.0.1', port: (proxy.address() as AddressInfo).port, user: 'postgres', database: 'postgres', max: 2 });
  const zone = () => sql`SELECT current_setting('TimeZone') AS zone`.execute(db);

  for (let i = 0; i < 3; i++) await expect(zone()).rejects.toThrow(/Connection terminated|ECONNRESET/);
  expect(cuts).toBe(3);
  expect(log).toHaveBeenCalledTimes(3);
  expect(crashes).toEqual([]);

  // PGlite chỉ có một phiên chung cho mọi kết nối: đổi sang UTC trước để chắc rằng kết nối mới tự đặt lại múi giờ.
  await sql`SET TIME ZONE 'UTC'`.execute(memory.db);
  broken = false;
  const results = await Promise.all([zone(), zone(), zone()]);
  expect(results.map(({ rows }) => rows)).toEqual(Array(3).fill([{ zone: 'Asia/Ho_Chi_Minh' }]));
  await db.destroy();
  proxy.close();
});
