import { describe, expect, it } from 'vitest';
import { decide, type AccessReason } from '../src/access/access.ts';
import type { Grant } from '../src/access/actor.ts';

const HG = 'ha-giang';
const facts = { provinceId: HG, partnerId: 'doi-tac', isOwn: false };
const grant = (role: string, condition: Grant['condition'], more: Partial<Grant> = {}): Grant =>
  ({ role, condition, needsReason: false, provinceId: role === 'office' ? HG : null, ...more });
const check = (grants: Grant[], { reason, openCase = false, ...more }: { reason?: AccessReason; openCase?: boolean; hasConflict?: boolean; isOwn?: boolean; provinceId?: string } = {}) =>
  decide({
    grants, reason, hasConflict: more.hasConflict ?? false, rule: { hasOpenCase: () => openCase },
    facts: { ...facts, isOwn: more.isOwn ?? false, provinceId: more.provinceId ?? HG },
  });

// Các luật ghi ở đầu db/migrations/0002_quyen.sql, thử từng luật với quyền bịa.
describe('luật 1: khi nào phải chọn lý do', () => {
  it.each<[string, Grant, object]>([
    ['open_case luôn phải, dù needs_reason là false', grant('owner', 'open_case'), { refuse: 'REASON_REQUIRED' }],
    ['province kèm needs_reason', grant('office', 'province', { needsReason: true }), { refuse: 'REASON_REQUIRED' }],
    ['all kèm needs_reason', grant('admin', 'all', { needsReason: true }), { refuse: 'REASON_REQUIRED' }],
    ['province không kèm needs_reason', grant('office', 'province'), { log: null }],
    ['all không kèm needs_reason', grant('owner', 'all'), { log: null }],
  ])('%s', (_name, given, expected) => {
    expect(check([given], { openCase: true })).toEqual(expected);
  });

  it('của mình thì không cần lý do, dù quyền có needs_reason', () => {
    expect(check([grant('partner', 'own', { needsReason: true })], { isOwn: true })).toEqual({ log: null });
  });

  it('có lý do thì cho qua và ghi lại đúng lý do đó', () => {
    expect(check([grant('office', 'province', { needsReason: true })], { reason: 'complaint' })).toEqual({ log: 'complaint' });
  });
});

describe('luật 2: văn phòng chỉ trong tỉnh được gán, và không dính người nhà', () => {
  it.each(['province', 'open_case', 'all'] as const)('tỉnh khác thì như không có, kể cả điều kiện %s', (condition) => {
    expect(check([grant('office', condition)], { reason: 'complaint', openCase: true, provinceId: 'tinh-khac' })).toEqual({ refuse: 'NOT_FOUND' });
    expect(check([grant('office', condition, { provinceId: null })], { reason: 'complaint', openCase: true })).toEqual({ refuse: 'NOT_FOUND' });
  });

  it.each(['province', 'open_case'] as const)('có staff_conflict thì không được, điều kiện %s', (condition) => {
    expect(check([grant('office', condition)], { reason: 'complaint', openCase: true, hasConflict: true })).toEqual({ refuse: 'STAFF_CONFLICT' });
  });

  it('vướng thì chặn mọi cách mở của người khác, không chặn hồ sơ của mình và chuyến của mình', () => {
    const more = { reason: 'complaint', openCase: true, hasConflict: true } as const;
    for (const condition of ['all', 'open_case', 'province'] as const) expect(check([grant('owner', condition, { provinceId: HG })], more)).toEqual({ refuse: 'STAFF_CONFLICT' });
    expect(check([grant('partner', 'own')], { ...more, isOwn: true })).toEqual({ log: null });
    // related_trip chưa có luật nên chưa mở được, nhưng lý do không phải là vướng người nhà.
    expect(check([grant('partner', 'related_trip')], more)).toEqual({ refuse: 'NOT_FOUND' });
  });

  it('khách, đối tác xem thứ ai cũng xem được thì không vướng, nhưng quyền nội bộ của cùng người đó vẫn vướng', () => {
    for (const role of ['customer', 'partner']) expect(check([grant(role, 'all')], { hasConflict: true })).toEqual({ log: null });
    for (const role of ['office', 'admin', 'owner', 'privacy']) expect(check([grant(role, 'all')], { hasConflict: true })).toEqual({ refuse: 'STAFF_CONFLICT' });
  });

  it('vai trò toàn hệ thống mà ghi tỉnh thì cũng chỉ trong tỉnh đó', () => {
    expect(check([grant('owner', 'all', { provinceId: 'tinh-khac' })])).toEqual({ refuse: 'NOT_FOUND' });
  });
});

describe('luật 3: open_case phải có vụ thật', () => {
  it('có lý do mà không có vụ thì không được', () => {
    expect(check([grant('office', 'open_case')], { reason: 'incident' })).toEqual({ refuse: 'FORBIDDEN' });
    expect(check([grant('office', 'open_case')], { reason: 'incident', openCase: true })).toEqual({ log: 'incident' });
  });
});

it('chưa có luật thì không cho qua: related_trip, không phải của mình, không có quyền nào', () => {
  expect(check([grant('partner', 'related_trip')], { reason: 'complaint', isOwn: true })).toEqual({ refuse: 'NOT_FOUND' });
  expect(check([grant('partner', 'own')], { reason: 'complaint' })).toEqual({ refuse: 'NOT_FOUND' });
  expect(check([])).toEqual({ refuse: 'NOT_FOUND' });
});

it('một người nhiều vai trò: đủ một vai trò cho phép là được, ưu tiên cách không cần lý do', () => {
  const grants = [grant('office', 'province', { needsReason: true }), grant('partner', 'own')];
  expect(check(grants, { isOwn: true })).toEqual({ log: null });
  expect(check(grants, { isOwn: true, provinceId: 'tinh-khac' })).toEqual({ log: null });
  expect(check(grants, { reason: 'complaint' })).toEqual({ log: 'complaint' });
});
