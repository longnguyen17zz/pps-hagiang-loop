import { sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { startMemoryDb } from './memory-db.ts';

let memory: Awaited<ReturnType<typeof startMemoryDb>>;
beforeAll(async () => {
  memory = await startMemoryDb();
}, 60_000);
afterAll(() => memory.stop());

it('tiền và số đếm là number, kể cả khi cộng dồn thành bigint, numeric', async () => {
  const { rows } = await sql`
    SELECT sum(amount) AS total, sum(amount::bigint) AS total_big, count(*) AS n, array_agg(2100000::bigint) AS list
    FROM (VALUES (2100000), (630000)) v(amount)`.execute(memory.db);
  expect(rows).toEqual([{ total: 2730000, total_big: 2730000, n: 2, list: [2100000, 2100000] }]);
});

it('số nguyên quá lớn thì báo lỗi thay vì làm tròn, rồi vẫn truy vấn tiếp được', async () => {
  expect((await sql`SELECT ${sql.lit(Number.MAX_SAFE_INTEGER)}::bigint AS n`.execute(memory.db)).rows).toEqual([{ n: Number.MAX_SAFE_INTEGER }]);
  await expect(sql`SELECT 9007199254740993::bigint AS n`.execute(memory.db)).rejects.toThrow('9007199254740993');
  await expect(sql`SELECT 9007199254740993::numeric AS n`.execute(memory.db)).rejects.toThrow('9007199254740993');
  expect((await sql`SELECT 1 AS n`.execute(memory.db)).rows).toEqual([{ n: 1 }]);
});

it('date là chuỗi YYYY-MM-DD, ghi vào rồi đọc ra không lệch ngày', async () => {
  const { rows } = await sql`
    SELECT ${'2027-01-10'}::date AS day, array[date '2027-01-10', NULL] AS days, NULL::date AS none`.execute(memory.db);
  expect(rows).toEqual([{ day: '2027-01-10', days: ['2027-01-10', null], none: null }]);
});

it('timestamptz là Date đúng thời điểm, hôm nay tính theo giờ Việt Nam', async () => {
  const { rows } = await sql<{ at: Date; zone: string }>`
    SELECT timestamptz '2027-01-10 00:30+07' AS at, current_setting('TimeZone') AS zone`.execute(memory.db);
  expect(rows).toEqual([{ at: new Date('2027-01-09T17:30:00Z'), zone: 'Asia/Ho_Chi_Minh' }]);
});

it('đọc bảng thật ra đúng kiểu đã sinh', async () => {
  const price = await memory.db.selectFrom('price_list').select(['amount', 'valid_from', 'confirmed_at']).executeTakeFirstOrThrow();
  const amount: number = price.amount;
  const validFrom: string = price.valid_from;
  const confirmedAt: Date = price.confirmed_at;
  expect(Number.isSafeInteger(amount)).toBe(true);
  expect(validFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(confirmedAt).toBeInstanceOf(Date);
});
