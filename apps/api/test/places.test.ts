import { randomUUID } from 'node:crypto';
import type { api as contract, ResponseOf } from '@rider-trip/contracts';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { Cipher } from '../src/crypto.ts';
import { fixtures, startApp, type TestApp } from './harness.ts';

type Place = ResponseOf<typeof contract.listPlaces>['items'][number];

let api: TestApp;
let make: ReturnType<typeof fixtures>;
let staffId: string;
let accountId: string;
beforeAll(async () => {
  api = await startApp();
  make = fixtures(api.db, api.app.get(Cipher));
  const office = await make.person({ role: 'office', provinceId: await make.haGiang() });
  staffId = office.staffId!;
  accountId = office.accountId;
});
afterAll(() => api.close());

async function addPlace(provinceId: string, { priority = 'worth', active = true, texts = {} }: { priority?: string; active?: boolean; texts?: Record<string, string | { name: string; description: string }> } = {}) {
  const id = randomUUID();
  await sql`INSERT INTO place (id, province_id, name, kind, location, priority, stay_minutes, checked_by, checked_at, is_active)
    VALUES (${id}, ${provinceId}, 'Tên gốc', 'village', ST_Point(105.5, 23.25)::geography, ${priority}, 30, ${staffId}, '2026-12-01', ${active})`.execute(api.db);
  for (const [language, text] of Object.entries(texts)) {
    await api.db.insertInto('place_text').values({ place_id: id, language, ...(typeof text === 'string' ? { name: text } : text) }).execute();
  }
  return id;
}

async function addPhoto(placeId: string, sort: number, { basis, sensitivity = 'public', kind = 'image' }: { basis?: string; sensitivity?: string; kind?: string }) {
  const id = randomUUID();
  await api.db.insertInto('media').values({ id, uploaded_by: accountId, kind, storage_key: id, sensitivity, checksum: '0'.repeat(64) }).execute();
  await api.db.insertInto('media_link').values({ id: randomUUID(), media_id: id, place_id: placeId, sort }).execute();
  if (basis) {
    await api.db.insertInto('media_credit').values({
      media_id: id, creator: `Người chụp ${sort}`, basis, ...(basis !== 'unknown' && { confirmed_by: accountId, confirmed_at: api.clock.now() }),
    }).execute();
  }
  return id;
}

const list = (provinceCode: string, query: { cursor?: string; limit?: number; language?: 'vi' | 'en' } = {}) =>
  api.client().listPlaces({ params: { provinceCode }, query });

it('đi hết các trang: không sót, không lặp, nên đi xếp trước; điểm đã ẩn và tỉnh khác không có', async () => {
  const province = await make.province();
  const priorities = ['if_time', 'must', 'worth', 'must', 'worth', 'if_time', 'must'];
  const expected: string[] = [];
  for (const priority of priorities) expected.push(await addPlace(province.id, { priority }));
  await addPlace(province.id, { active: false });

  const seen: Place[] = [];
  const sizes: number[] = [];
  let cursor: string | undefined;
  do {
    const page = await list(province.code, { limit: 3, ...(cursor && { cursor }) });
    seen.push(...page.items);
    sizes.push(page.items.length);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  expect(sizes).toEqual([3, 3, 1]);
  expect(seen.map(({ id }) => id).sort()).toEqual(expected.sort());
  expect(seen.map(({ priority }) => priority)).toEqual(['must', 'must', 'must', 'worth', 'worth', 'if_time', 'if_time']);
});

it('vừa đủ một trang thì không hứa còn trang sau; con trỏ sai thì báo lỗi', async () => {
  const province = await make.province();
  await addPlace(province.id);
  await addPlace(province.id);
  expect((await list(province.code, { limit: 2 })).nextCursor).toBeNull();
  for (const cursor of ['khong-phai-con-tro', Buffer.from('[9,"x"]').toString('base64url')]) {
    await expect(list(province.code, { cursor })).rejects.toMatchObject({ code: 'INVALID_INPUT', fields: [{ path: 'cursor' }] });
  }
});

it('tên: chưa có bản tiếng Anh thì trả tiếng Việt, chưa có bản tiếng Việt thì trả tên gốc', async () => {
  const province = await make.province();
  await addPlace(province.id, { texts: { vi: 'Bản nhỏ', en: 'Small village' } });
  const only = await make.province();
  await addPlace(only.id, { texts: { vi: 'Chợ phiên' } });
  const names = async (code: string, language?: 'vi' | 'en') => (await list(code, { ...(language && { language }) })).items.map(({ name }) => name);
  expect(await names(province.code, 'en')).toEqual(['Small village']);
  expect(await names(province.code)).toEqual(['Bản nhỏ']);
  expect(await names(only.code, 'en')).toEqual(['Chợ phiên']);
  const english = await make.province();
  await addPlace(english.id, { texts: { en: 'Market' } });
  expect(await names(english.code, 'vi')).toEqual(['Tên gốc']);
});

it('mô tả: chưa có bản dịch thì trả bản tiếng Anh, rồi tiếng Việt; không có bản nào thì null', async () => {
  const describe = async (texts: Record<string, { name: string; description: string }>, language: 'vi' | 'en') => {
    const province = await make.province();
    await addPlace(province.id, { texts });
    return (await list(province.code, { language })).items[0]?.description;
  };
  const [vi, en] = [{ name: 'Chợ', description: 'Họp chủ nhật' }, { name: 'Market', description: 'Open on Sunday' }];
  expect(await describe({ vi, en }, 'vi')).toBe('Họp chủ nhật');
  expect(await describe({ vi, en }, 'en')).toBe('Open on Sunday');
  expect(await describe({ en }, 'vi')).toBe('Open on Sunday');
  expect(await describe({ vi }, 'en')).toBe('Họp chủ nhật');
  expect(await describe({}, 'vi')).toBeNull();
});

it('ảnh chưa rõ quyền, thiếu media_credit, không công khai, hoặc không phải ảnh thì không bao giờ trả ra', async () => {
  const province = await make.province();
  const place = await addPlace(province.id);
  await addPhoto(place, 1, { basis: 'unknown' });
  await addPhoto(place, 2, {});
  await addPhoto(place, 3, { basis: 'own', sensitivity: 'private' });
  await addPhoto(place, 4, { basis: 'own', kind: 'video' });
  expect((await list(province.code)).items[0]).toMatchObject({ photo: null, location: { lat: 23.25, lng: 105.5 } });
  const clear = await addPhoto(place, 5, { basis: 'permitted' });
  expect((await list(province.code)).items[0]?.photo).toEqual({ mediaId: clear, creator: 'Người chụp 5' });
});
