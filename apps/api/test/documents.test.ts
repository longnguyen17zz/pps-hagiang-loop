import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Access } from '../src/access/access.ts';
import { ActorService } from '../src/access/actor.ts';
import { Cipher } from '../src/crypto.ts';
import { DocumentService } from '../src/partner/document.controller.ts';
import { fixtures, startApp, type TestApp } from './harness.ts';

const NUMBER = '001 099 000 123'; // Số bịa.
let api: TestApp;
let make: ReturnType<typeof fixtures>;
let hg: string;
beforeAll(async () => {
  api = await startApp();
  make = fixtures(api.db, api.app.get(Cipher));
  hg = await make.haGiang();
});
afterAll(() => api.close());

let documentId: string;
let partnerId: string;
let office: Awaited<ReturnType<typeof make.person>>;
beforeEach(async () => {
  partnerId = await make.partner(hg);
  documentId = await make.document({ partnerId }, NUMBER);
  office = await make.person({ role: 'office', provinceId: hg });
});

const open = (token: string | undefined, reason?: string, id = documentId) =>
  api.client(token).openPartnerDocument({ params: { documentId: id }, body: { reason: reason as 'review_partner' | undefined } });

describe('TC-20: văn phòng mở giấy tờ đối tác', () => {
  it('không chọn lý do thì không mở được và không có dòng nhật ký', async () => {
    await expect(open(office.token)).rejects.toMatchObject({ code: 'REASON_REQUIRED', status: 400 });
    expect(await make.accessLog(documentId)).toEqual([]);
  });

  it('chọn lý do thì mở được, để lại đúng một dòng access_log theo Clock', async () => {
    await expect(open(office.token, 'review_partner')).resolves.toEqual({
      id: documentId, partnerId, type: 'id_card', number: NUMBER, expiresAt: '2030-05-01', result: 'pending', checkedAt: null,
    });
    expect(await make.accessLog(documentId)).toEqual([
      { account_id: office.accountId, resource: 'document', reason: 'review_partner', at: api.clock.now() },
    ]);
  });

  it('mã giấy tờ viết hoa vẫn mở được, trả về mã viết thường', async () => {
    const upper = documentId.toUpperCase();
    const before = (await make.accessLog(documentId)).length;
    await expect(open(office.token, 'review_partner', upper)).resolves.toMatchObject({ id: documentId, number: NUMBER });
    expect(await make.accessLog(documentId)).toHaveLength(before + 1);
    // Gọi thẳng service, bỏ qua bước đổi chữ thường của hợp đồng.
    const access = { withRecord: (_id, _reason, work) => api.db.transaction().execute((trx) => work(trx, { partnerId, provinceId: hg, isOwn: false })) } as Pick<Access, 'withRecord'>;
    await expect(api.app.get(DocumentService).open(access as Access, { params: { documentId: upper }, body: {} })).resolves.toMatchObject({ id: documentId, number: NUMBER });
  });

  it('ghi nhật ký hỏng thì không trả dữ liệu', async () => {
    const { sql } = await import('kysely');
    await sql`ALTER TABLE access_log ADD CONSTRAINT thu_loi CHECK (record_id <> ${sql.lit(documentId)}) NOT VALID`.execute(api.db);
    try {
      await expect(open(office.token, 'review_partner')).rejects.toMatchObject({ code: 'INTERNAL', status: 500 });
    } finally {
      await sql`ALTER TABLE access_log DROP CONSTRAINT thu_loi`.execute(api.db);
    }
  });

  it('lý do periodic_check chỉ dành cho chủ dự án', async () => {
    await expect(open(office.token, 'periodic_check')).rejects.toMatchObject({ code: 'REASON_REQUIRED' });
    const owner = await make.person({ role: 'owner' });
    await expect(open(owner.token)).rejects.toMatchObject({ code: 'REASON_REQUIRED' });
    await expect(open(owner.token, 'review_partner')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(open(owner.token, 'periodic_check')).resolves.toMatchObject({ number: NUMBER });
    expect(await make.accessLog(documentId)).toHaveLength(1);
  });

  it('giấy tờ của xe: tìm ra đối tác qua xe', async () => {
    const vehicleId = randomUUID();
    await api.db.insertInto('vehicle').values({
      id: vehicleId, partner_id: partnerId, type: 'motorbike', model: 'Xe thử', plate: vehicleId.slice(0, 12), seats: 1, status: 'active',
    }).execute();
    const ofVehicle = await make.document({ vehicleId }, NUMBER);
    await expect(open(office.token, 'document_expiry', ofVehicle)).resolves.toMatchObject({ partnerId });
  });
});

describe('phạm vi tỉnh và người', () => {
  it('văn phòng tỉnh khác nhận đúng câu trả lời như hồ sơ không tồn tại', async () => {
    const other = await make.person({ role: 'office', provinceId: (await make.province()).id });
    const outside = await open(other.token, 'review_partner').catch((error: unknown) => error);
    const missing = await open(other.token, 'review_partner', randomUUID()).catch((error: unknown) => error);
    expect(outside).toMatchObject({ code: 'NOT_FOUND', status: 404 });
    expect((outside as Error).message).toBe((missing as Error).message);
    expect(await make.accessLog(documentId)).toEqual([]);
  });

  it('nhân viên có người nhà là đối tác thì không mở được', async () => {
    await api.db.insertInto('staff_conflict')
      .values({ staff_id: office.staffId!, partner_id: partnerId, relation: 'anh em', declared_at: api.clock.now() }).execute();
    await expect(open(office.token, 'review_partner')).rejects.toMatchObject({ code: 'STAFF_CONFLICT', status: 403 });
    expect(await make.accessLog(documentId)).toEqual([]);
  });

  it.each(['owner', 'helper'])('nhân viên là %s của đối tác thì không được dùng quyền nhân viên để mở hồ sơ đó, đối tác khác thì vẫn mở được', async (member_role) => {
    await api.db.insertInto('partner_member').values({ partner_id: partnerId, account_id: office.accountId, member_role, added_at: api.clock.now() }).execute();
    await expect(open(office.token, 'review_partner')).rejects.toMatchObject({ code: 'STAFF_CONFLICT', status: 403 });
    expect(await make.accessLog(documentId)).toEqual([]);
    const other = await make.document({ partnerId: await make.partner(hg) }, NUMBER);
    await expect(open(office.token, 'review_partner', other)).resolves.toMatchObject({ number: NUMBER });
  });

  it('chủ dự án là người phụ giúp của đối tác, không có hồ sơ nhân viên: cũng không được', async () => {
    const boss = await make.person({ role: 'owner' });
    await expect(open(boss.token, 'periodic_check')).resolves.toBeDefined();
    await api.db.insertInto('partner_member').values({ partner_id: partnerId, account_id: boss.accountId, member_role: 'helper', added_at: api.clock.now() }).execute();
    await expect(open(boss.token, 'periodic_check')).rejects.toMatchObject({ code: 'STAFF_CONFLICT' });
  });

  it('chủ hồ sơ xem giấy của mình không cần lý do, không ghi nhật ký; người phụ giúp và đối tác khác thì không', async () => {
    const [owner, helper, stranger] = await Promise.all([1, 2, 3].map(() => make.person({ role: 'partner' })));
    await api.db.insertInto('partner_member').values([
      { partner_id: partnerId, account_id: owner!.accountId, member_role: 'owner', added_at: api.clock.now() },
      { partner_id: partnerId, account_id: helper!.accountId, member_role: 'helper', added_at: api.clock.now() },
    ]).execute();
    await expect(open(owner!.token)).resolves.toMatchObject({ number: NUMBER });
    await expect(open(helper!.token, 'review_partner')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(open(stranger!.token, 'review_partner')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await make.accessLog(documentId)).toEqual([]);
  });

  it.each(['customer', 'admin', 'technical'])('vai trò %s không có quyền', async (role) => {
    const someone = await make.person({ role });
    await expect(open(someone.token, 'review_partner')).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
  });

  it('BR-20: văn phòng không có quyền nào để làm thay đối tác', async () => {
    const actors = api.app.get(ActorService);
    const forbidden = ['card.create', 'card.update', 'card.approve', 'deposit.create', 'deposit.approve', 'payout_account.create', 'payout_account.update', 'document.create'];
    for (const code of forbidden) {
      expect(await actors.find(`Bearer ${office.token}`, code), code).toMatchObject({ accountId: office.accountId, grants: [] });
    }
    expect((await actors.find(`Bearer ${office.token}`, 'document.view'))?.grants).toHaveLength(1);
  });
});

describe('phiên đăng nhập', () => {
  const opened = () => open(office.token, 'review_partner');

  it('không có token, token sai, hoặc gửi chính mã băm thì không vào được', async () => {
    const { session_hash } = await api.db.selectFrom('device').select('session_hash').where('id', '=', office.deviceId).executeTakeFirstOrThrow();
    for (const token of [undefined, 'A'.repeat(43), session_hash!, `${office.token}A`]) {
      await expect(open(token, 'review_partner')).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
    }
  });

  it('hết hạn theo Clock: trước hạn 1 phút còn dùng được, đúng hạn thì hết', async () => {
    await api.db.updateTable('device').set({ expires_at: new Date(api.clock.now().getTime() + 60_000) }).where('id', '=', office.deviceId).execute();
    await expect(opened()).resolves.toBeDefined();
    api.clock.advance(1);
    await expect(opened()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('thu hồi thiết bị hoặc vô hiệu hóa tài khoản thì mất phiên ngay', async () => {
    await expect(opened()).resolves.toBeDefined();
    await api.db.updateTable('device').set({ revoked_at: api.clock.now() }).where('id', '=', office.deviceId).execute();
    await expect(opened()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });

    const other = await make.person({ role: 'office', provinceId: hg });
    await api.db.updateTable('account')
      .set({ status: 'disabled', disabled_at: api.clock.now(), disabled_by: office.accountId, disabled_reason: 'Thử' }).where('id', '=', other.accountId).execute();
    await expect(open(other.token, 'review_partner')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('vai trò đã thu hồi, hoặc nhân viên đã nghỉ, thì hết quyền ngay', async () => {
    await api.db.updateTable('staff').set({ status: 'ended' }).where('id', '=', office.staffId).execute();
    await expect(opened()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await api.db.updateTable('staff').set({ status: 'working' }).where('id', '=', office.staffId).execute();
    await expect(opened()).resolves.toBeDefined();
    await api.db.updateTable('account_role').set({ revoked_at: api.clock.now() }).where('id', '=', office.roleId).execute();
    await expect(opened()).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('nhân viên đã nghỉ', () => {
  const grantsOf = async (token: string, permission: string) => (await api.app.get(ActorService).find(`Bearer ${token}`, permission))?.grants.map(({ role }) => role);
  const end = (staffId: string | null) => api.db.updateTable('staff').set({ status: 'ended' }).where('id', '=', staffId).execute();

  it.each([['office', 'document.view'], ['admin', 'staff.view'], ['owner', 'document.view'], ['privacy', 'document.view']])(
    'mất vai trò %s ngay, dù chưa thu hồi', async (role, permission) => {
      const someone = await make.person({ role, staff: true, provinceId: role === 'office' ? hg : null });
      expect(await grantsOf(someone.token, permission)).toEqual([role]);
      await end(someone.staffId);
      expect(await grantsOf(someone.token, permission)).toEqual([]);
    });

  it('vẫn là khách, là đối tác như người khác', async () => {
    for (const [role, permission] of [['customer', 'customer_profile.view'], ['partner', 'document.view']] as const) {
      const someone = await make.person({ role, staff: true });
      await end(someone.staffId);
      expect(await grantsOf(someone.token, permission)).toEqual([role]);
    }
  });

  it('không có hồ sơ nhân viên thì giữ như cũ: chủ dự án, quản trị có quyền, văn phòng thì không', async () => {
    const [boss, admin, clerk] = [await make.person({ role: 'owner' }), await make.person({ role: 'admin' }), await make.person({ role: 'office', provinceId: hg, staff: false })];
    expect(await grantsOf(boss.token, 'document.view')).toEqual(['owner']);
    expect(await grantsOf(admin.token, 'staff.view')).toEqual(['admin']);
    expect(await grantsOf(clerk.token, 'document.view')).toEqual([]);
  });

  it('người nhà đã khai vẫn được nhận ra sau khi nghỉ', async () => {
    await end(office.staffId);
    expect(await api.app.get(ActorService).find(`Bearer ${office.token}`, 'document.view')).toMatchObject({ staffId: office.staffId });
  });
});

describe('dữ liệu mã hóa đọc không được thì báo lỗi rõ, không trả ra như số thật', () => {
  it('chữ giữ chỗ trong dữ liệu giả', async () => {
    const seeded = await api.db.selectFrom('partner_document').select('id')
      .where('number_encrypted', '=', 'GIU-CHO-CHUA-MA-HOA').where('partner_id', 'is not', null).executeTakeFirstOrThrow();
    await expect(open(office.token, 'review_partner', seeded.id)).rejects.toMatchObject({ code: 'DATA_UNREADABLE', status: 500 });
    expect(await make.accessLog(seeded.id)).toEqual([]);
  });

  it('số của giấy khác bị chép sang', async () => {
    const { number_encrypted } = await api.db.selectFrom('partner_document').select('number_encrypted').where('id', '=', documentId).executeTakeFirstOrThrow();
    const swapped = await make.document({ partnerId }, null, number_encrypted!);
    await expect(open(office.token, 'review_partner', swapped)).rejects.toMatchObject({ code: 'DATA_UNREADABLE' });
  });
});

it('nhật ký máy chủ có mã yêu cầu, không có token, số giấy tờ hay id trong đường dẫn', async () => {
  api.logs.length = 0;
  const response = await fetch(`${api.baseUrl}/v1/partner-documents/${documentId}/open?token=bi-mat`, {
    method: 'POST',
    headers: { authorization: `Bearer ${office.token}`, cookie: 'phien=bi-mat', 'content-type': 'application/json' },
    body: JSON.stringify({ reason: 'review_partner' }),
  });
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(api.logs).toEqual([expect.objectContaining({
    requestId: response.headers.get('x-request-id'), route: '/v1/partner-documents/:documentId/open', method: 'POST', status: 200,
  })]);
  const text = JSON.stringify(api.logs);
  for (const secret of [office.token, 'bi-mat', NUMBER, documentId]) expect(text).not.toContain(secret);
});
