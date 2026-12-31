import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { Cipher } from '../src/crypto.ts';
import { Journal } from '../src/journal.ts';
import { fixtures, startApp, type TestApp } from './harness.ts';

let api: TestApp;
let journal: Journal;
let accountId: string;
beforeAll(async () => {
  api = await startApp();
  journal = api.app.get(Journal);
  accountId = (await fixtures(api.db, api.app.get(Cipher)).person({ role: 'admin' })).accountId;
});
afterAll(() => api.close());

it('TC-24: không ai sửa, xóa được dòng nào trong ba bảng nhật ký', async () => {
  const id = randomUUID();
  await api.db.transaction().execute(async (trx) => {
    await journal.access(trx, { account_id: accountId, resource: 'document', record_id: id, reason: 'complaint' });
    await journal.audit(trx, { account_id: accountId, action: 'thu', entity: 'account', entity_id: id });
    await journal.statusChange(trx, { entity: 'partner', entity_id: id, from_status: null, to_status: 'draft', changed_by: accountId });
  });
  for (const [table, column] of [['access_log', 'record_id'], ['audit_log', 'entity_id'], ['status_history', 'entity_id']] as const) {
    const rows = async () => (await sql`SELECT * FROM ${sql.table(table)} WHERE ${sql.ref(column)} = ${id}`.execute(api.db)).rows;
    const before = await rows();
    expect(before).toHaveLength(1);
    await expect(sql`DELETE FROM ${sql.table(table)} WHERE ${sql.ref(column)} = ${id}`.execute(api.db), `xóa ${table}`).rejects.toThrow('append only');
    await expect(sql`UPDATE ${sql.table(table)} SET at = ${api.clock.now()} WHERE ${sql.ref(column)} = ${id}`.execute(api.db), `sửa ${table}`).rejects.toThrow('append only');
    expect(await rows()).toEqual(before);
  }
});

it('audit_log không chứa giấy tờ, số tài khoản, vị trí, bí mật', async () => {
  const id = randomUUID();
  await api.db.transaction().execute((trx) => journal.audit(trx, {
    account_id: accountId, action: 'sua', entity: 'payout_account', entity_id: id,
    before: { status: 'waiting', number_encrypted: 'RT1.lo-ra', bank: 'VCB-lo-ra' },
    after: { status: 'active', numberLast4: 'lo-ra', nested: [{ location: { lat: 23.123 } }], session_hash: 'lo-ra', phone: null },
  }));
  const row = await api.db.selectFrom('audit_log').select(['before', 'after', 'at']).where('entity_id', '=', id).executeTakeFirstOrThrow();
  expect(row).toEqual({
    before: { status: 'waiting', number_encrypted: '[ẩn]', bank: '[ẩn]' },
    after: { status: 'active', numberLast4: '[ẩn]', nested: [{ location: '[ẩn]' }], session_hash: '[ẩn]', phone: null },
    at: api.clock.now(),
  });
});

it('việc chính bị hủy thì nhật ký cũng không còn', async () => {
  const id = randomUUID();
  await expect(api.db.transaction().execute(async (trx) => {
    await journal.statusChange(trx, { entity: 'partner', entity_id: id, from_status: 'draft', to_status: 'checking' });
    throw new Error('hỏng giữa chừng');
  })).rejects.toThrow('hỏng giữa chừng');
  expect(await api.db.selectFrom('status_history').select('id').where('entity_id', '=', id).execute()).toEqual([]);
});

it('nhiều dòng cùng một mili giây vẫn khác số; số tăng theo giờ và nằm trong khoảng giữ được chính xác', async () => {
  const id = randomUUID();
  const add = (count: number) => api.db.transaction().execute(async (trx) => {
    for (let i = 0; i < count; i++) await journal.statusChange(trx, { entity: 'partner', entity_id: id, to_status: 'draft' });
  });
  const highest = async () => (await sql<{ n: number; max: number }>`
    SELECT count(DISTINCT id) AS n, max(id) AS max FROM status_history WHERE entity_id = ${id}`.execute(api.db)).rows[0]!;
  await Promise.all([add(150), add(150)]);
  const first = await highest();
  expect(first.n).toBe(300);
  api.clock.advance(1);
  await add(1);
  expect((await highest()).max).toBeGreaterThan(first.max);
  expect(Number.isSafeInteger((Date.UTC(2090, 0, 1) - Date.UTC(2026, 0, 1)) * 4096)).toBe(true);
});
