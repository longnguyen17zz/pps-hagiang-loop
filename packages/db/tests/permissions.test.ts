import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { startMemoryDb } from './memory-db.ts';

let memory: Awaited<ReturnType<typeof startMemoryDb>>;
let grants: { role: string; code: string; resource: string; action: string; condition: string; needsReason: boolean }[];

beforeAll(async () => {
  memory = await startMemoryDb();
  grants = await memory.db.selectFrom('role_permission').innerJoin('permission', 'permission.code', 'permission_code')
    .select(['role_code as role', 'permission.code', 'resource', 'action', 'condition', 'needs_reason as needsReason']).execute();
}, 60_000);
afterAll(() => memory.stop());

const ROLES = ['customer', 'partner', 'office', 'admin', 'owner', 'privacy'] as const;

// Viết theo BA mục 10.3, mỗi dòng một dòng của ma trận: khách | đối tác | văn phòng | quản trị | chủ dự án | bảo vệ dữ liệu.
const V = 'view=open_case';
const MATRIX: Record<string, [string, string, string, string, string, string]> = {
  account: ['view=own update=own', 'view=own update=own', '', 'hide=all', '', V],
  customer_profile: ['view=own update=own', 'view=related_trip', V, '', V, V],
  emergency_contact: ['view=own create=own update=own', 'view=own create=own update=own', V, '', V, V],
  document: ['', 'view=own create=own', 'view=province approve=province', '', V, V],
  payout_account: ['view=related_trip', 'view=own create=own update=own', 'view=province approve=province', '', V, V],
  listing: ['view=all', 'view=own create=own update=own', 'view=province update=open_case', 'view=all approve=all', 'view=all', ''],
  itinerary: ['view=own create=own update=own', 'view=related_trip', V, '', V, V],
  card: ['view=own create=own update=own', 'view=own update=own approve=own', 'view=province', '', V, V],
  deposit: ['view=own create=own', 'view=own approve=own', 'view=open_case update=open_case', '', V, V],
  location: ['view=related_trip create=related_trip', 'view=related_trip create=related_trip', V, '', V, V],
  chat: ['view=own create=own', 'view=own create=own', V, V, V, V],
  review: ['view=all create=own', 'view=all update=own', 'view=province', 'view=all hide=all', 'view=all', V],
  complaint: ['view=own create=own', 'view=own update=own', 'view=province update=province', '', 'view=all approve=all', ''],
  advance: ['view=own', 'view=own', 'view=province create=province', '', 'view=all approve=all', ''],
  incident: ['view=own create=own', 'view=own create=own', 'view=province update=province', '', V, ''],
  alert: ['view=all create=own', 'view=all create=own', 'view=province create=province update=province hide=province', 'view=all', 'view=all', ''],
  content: ['view=all', 'view=all', 'view=province', 'view=all create=all update=all hide=all', 'view=all', ''],
  province_config: ['', 'view=province', 'view=province', 'view=all create=all update=all', 'view=all approve=all', ''],
  staff: ['', '', '', 'view=all create=all update=all hide=all', 'view=all approve=all', ''],
  log: ['', '', '', 'view=all', 'view=all', 'view=all'],
  data_request: ['view=own create=own', 'view=own create=own', '', '', 'view=all', 'view=all update=all'],
  metric: ['', 'view=own', 'view=province', 'view=all', 'view=all', ''],
};

// Ngoài ma trận 10.3. Sổ là docs/QUYET-DINH.md, thắng BA; giữ riêng ở đây để biết quyền nào từ đâu mà có.
const BEYOND_MATRIX = [
  { source: 'Sổ 31/12/2026', role: 'office', code: 'listing.hide', condition: 'province' },
  { source: 'Sổ 31/12/2026', role: 'owner', code: 'listing.hide', condition: 'all' },
  { source: 'Sổ 31/12/2026', role: 'office', code: 'absence_report.view', condition: 'province' },
  { source: 'Sổ 31/12/2026', role: 'admin', code: 'absence_report.view', condition: 'all' },
  { source: 'Sổ 31/12/2026', role: 'owner', code: 'absence_report.view', condition: 'all' },
  { source: 'Sổ 31/12/2026', role: 'office', code: 'absence_report.approve', condition: 'province' },
  { source: 'Sổ 31/12/2026', role: 'office', code: 'guest_note.view', condition: 'province' },
  { source: 'Sổ 31/12/2026', role: 'admin', code: 'guest_note.view', condition: 'all' },
  { source: 'BA: BR-31, màn X6, L6', role: 'partner', code: 'absence_report.create', condition: 'own' },
  { source: 'BA: absence_view ở màn X6, L6', role: 'partner', code: 'absence_report.view', condition: 'own' },
  { source: 'BA: mục 19, màn X8, L7', role: 'partner', code: 'guest_note.create', condition: 'own' },
];
const RESOURCES_BEYOND_MATRIX = ['Báo vắng', 'Ghi chú về khách'];

const words = (text: string) => text.split(' ').filter(Boolean).sort();
const beyondMatrix = (grant: { role: string; code: string }) => BEYOND_MATRIX.some(({ role, code }) => role === grant.role && code === grant.code);
/** Quyền lấy từ ma trận 10.3, không gồm phần thêm ở BEYOND_MATRIX. */
const granted = (role: string, resource: string) =>
  grants.filter((grant) => grant.role === role && grant.resource === resource && !beyondMatrix(grant));

/** Quy tắc ghi trong db/migrations/0002_quyen.sql, phần mềm phải làm đúng như vậy. */
const mustGiveReason = ({ condition, needsReason }: { condition: string; needsReason: boolean }) =>
  condition === 'open_case' || (needsReason && ['province', 'all'].includes(condition));

/** Ma trận 10.3 đọc thẳng từ BA: tên dòng và sáu ô, theo thứ tự ROLES. */
function matrixInBa(): { name: string; cells: string[] }[] {
  const text = readFileSync(new URL('../../../docs/ba/10-du-lieu.md', import.meta.url), 'utf8');
  const section = text.slice(text.indexOf('## 10.3.'), text.indexOf('## 10.4.'));
  return section.split('\n').filter((line) => line.startsWith('|')).slice(2)
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()))
    .map(([name = '', ...cells]) => ({ name, cells }));
}

it('đủ bảy vai trò của BA mục 10.2, vai trò kỹ thuật không có quyền nào', async () => {
  const roles = await memory.db.selectFrom('role').select(['code', 'scope']).orderBy('code').execute();
  expect(roles.map(({ code, scope }) => `${code}=${scope}`)).toEqual([
    'admin=system', 'customer=own', 'office=province', 'owner=system', 'partner=own', 'privacy=system', 'technical=system',
  ]);
  expect(new Set(grants.map((grant) => grant.role))).toEqual(new Set(ROLES));
});

it('từng ô của ma trận quyền đúng việc, đúng điều kiện', () => {
  const actual = Object.fromEntries(Object.keys(MATRIX).map((resource) =>
    [resource, ROLES.map((role) => granted(role, resource).map(({ action, condition }) => `${action}=${condition}`).sort())]));
  expect(actual).toEqual(Object.fromEntries(Object.entries(MATRIX).map(([resource, cells]) => [resource, cells.map(words)])));
  expect(grants).toHaveLength(Object.values(MATRIX).flat().flatMap(words).length + BEYOND_MATRIX.length);
  for (const { code, resource, action } of grants) expect(code).toBe(`${resource}.${action}`);
});

it('quyền thêm ngoài ma trận 10.3 đúng như sổ quyết định; mở hay ẩn hồ sơ người khác đều phải có lý do', async () => {
  const line = ({ role, code, condition }: { role: string; code: string; condition: string }) => `${role} ${code} ${condition}`;
  const added = grants.filter(beyondMatrix);
  expect(added.map(line).sort()).toEqual(BEYOND_MATRIX.map(line).sort());
  expect(added.filter(({ condition }) => condition !== 'own').filter((grant) => !mustGiveReason(grant))).toEqual([]);
  // Quản trị tìm tài khoản để vô hiệu hóa bằng quyền account.hide, không được mở cả tài khoản. Bảng task chưa có câu trả lời.
  expect(grants.filter(({ role, resource }) => role === 'admin' && resource === 'account').map(({ code }) => code)).toEqual(['account.hide']);
  expect(await memory.db.selectFrom('data_resource').select('code').where('code', '=', 'task').execute()).toEqual([]);
});

it('khớp file BA: đủ dòng, ô "Không" thì không có quyền, ô có dấu * thì luôn phải chọn lý do', async () => {
  const names = new Map((await memory.db.selectFrom('data_resource').select(['name', 'code']).execute()).map(({ name, code }) => [name, code]));
  const rows = matrixInBa();
  expect([...rows.map(({ name }) => name), ...RESOURCES_BEYOND_MATRIX].sort()).toEqual([...names.keys()].sort());
  const stricter: string[] = [];
  for (const { name, cells } of rows) {
    expect(cells, name).toHaveLength(ROLES.length);
    ROLES.forEach((role, i) => {
      const cell = cells[i] ?? '';
      const given = granted(role, names.get(name) ?? '');
      expect(given.length > 0, `${name}, ${role}: ${cell}`).toBe(cell !== 'Không');
      if (cell.endsWith(String.raw`\*`) || cell.includes('kèm lý do')) {
        // Riêng quản trị gỡ đánh giá: xem thì không cần lý do vì đánh giá là công khai, gỡ mới cần.
        const closed = given.filter(({ code, condition }) => !(code === 'review.view' && condition === 'all'));
        expect(closed.length, `${name}, ${role}`).toBeGreaterThan(0);
        expect(closed.filter((grant) => !mustGiveReason(grant)), `${name}, ${role}: ${cell}`).toEqual([]);
      } else {
        stricter.push(...given.filter(mustGiveReason).map(({ code }) => `${role} ${code}`));
      }
    });
  }
  // Ba ô BA không có dấu * nhưng cố ý làm chặt hơn, lý do ghi trong 0002_quyen.sql.
  expect(stricter.sort()).toEqual(['admin chat.view', 'office itinerary.view', 'office listing.update']);
});

it('mức nhạy cảm: chỉ nhóm công khai mới mở cho mọi khách', async () => {
  const resources = await memory.db.selectFrom('data_resource').select(['code', 'sensitivity']).execute();
  const byLevel = (level: string) => resources.filter(({ sensitivity }) => sensitivity === level).map(({ code }) => code).sort();
  expect(byLevel('public')).toEqual(['alert', 'content', 'listing', 'review']);
  expect(byLevel('private')).toEqual(['account', 'card', 'chat', 'complaint', 'customer_profile', 'data_request', 'emergency_contact', 'guest_note', 'itinerary']);
  expect(byLevel('sensitive')).toEqual(['absence_report', 'advance', 'deposit', 'document', 'incident', 'location', 'payout_account']);
  expect(byLevel('internal')).toEqual(['log', 'metric', 'province_config', 'staff']);
  const openToAll = grants.filter(({ role, condition }) => ['customer', 'partner'].includes(role) && condition === 'all');
  expect([...new Set(openToAll.map(({ resource }) => resource))].sort()).toEqual(byLevel('public'));
});

// TC-36 còn phần nhắc việc sau 3 giờ, làm và thử ở việc gửi thẻ.
it('BR-20: bảng quyền chỉ cho đối tác đồng ý thẻ, xác nhận cọc, đổi tài khoản nhận cọc; văn phòng không có', () => {
  const office = grants.filter(({ role }) => role === 'office');
  const has = (code: string) => grants.filter((grant) => grant.code === code).map(({ role }) => role);
  // Bốn việc này chỉ đối tác làm được, không riêng gì văn phòng.
  for (const code of ['card.approve', 'deposit.approve', 'payout_account.create', 'payout_account.update']) expect(has(code), code).toEqual(['partner']);
  expect(office.filter(({ resource }) => ['card', 'deposit', 'payout_account'].includes(resource)).map(({ code }) => code).sort())
    .toEqual(['card.view', 'deposit.update', 'deposit.view', 'payout_account.approve', 'payout_account.view']);
});

it('văn phòng không có quyền nào ngoài tỉnh mình hoặc vụ đang mở', () => {
  expect(grants.filter(({ role, condition }) => role === 'office' && !['province', 'open_case'].includes(condition))).toEqual([]);
});

it('không vai trò nào có quyền xóa, và không thêm được quyền đó', async () => {
  const permissions = await memory.db.selectFrom('permission').select(['code', 'action']).execute();
  expect([...new Set(permissions.map(({ action }) => action))].sort()).toEqual(['approve', 'create', 'hide', 'update', 'view']);
  expect(permissions.filter(({ code }) => /delete|remove|xoa/.test(code))).toEqual([]);
  await expect(memory.db.insertInto('permission').values({ code: 'chat.delete', resource: 'chat', action: 'delete', needs_reason: true }).execute())
    .rejects.toThrow('permission_action_check');
});
