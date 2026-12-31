import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { api, createClient, dateOnly, dateTime, ERROR_STATUS, money, type InputOf, type RequestOf } from '../src/index.ts';

const valid = (schema: { safeParse(value: unknown): { success: boolean } }, value: unknown) => schema.safeParse(value).success;

describe('quy ước giá trị', () => {
  it('ngày không có giờ, phải có thật trên lịch', () => {
    expect(valid(dateOnly, '2027-01-10')).toBe(true);
    for (const wrong of ['2027-02-30', '10/01/2027', '2027-01-10T00:00:00Z', 20270110]) expect(valid(dateOnly, wrong), String(wrong)).toBe(false);
  });

  it('giờ phải có múi', () => {
    for (const right of ['2027-01-10T08:00:00+07:00', '2027-01-10T01:00:00.000Z']) expect(valid(dateTime, right), right).toBe(true);
    for (const wrong of ['2027-01-10T08:00:00', '2027-01-10']) expect(valid(dateTime, wrong), wrong).toBe(false);
  });

  it('tiền là số nguyên không âm', () => {
    expect(valid(money, 2_100_000)).toBe(true);
    for (const wrong of [0.5, -1, '630000', Number.NaN]) expect(valid(money, wrong), String(wrong)).toBe(false);
  });

  it('trang: mặc định 20, tối đa 100', () => {
    const query = api.listPlaces.query!;
    expect(query.parse({})).toEqual({ limit: 20, language: 'vi' });
    expect(query.parse({ limit: '100' }).limit).toBe(100);
    for (const limit of ['101', '0', 'abc']) expect(valid(query, { limit }), limit).toBe(false);
  });

  it('đường dẫn viết đúng quy ước, không API nào trùng nhau, mã lỗi có thật', () => {
    const all = Object.values(api);
    for (const { path, errors } of all) {
      expect(path).toMatch(/^\/(health|v1(\/([a-z0-9-]+|\{[a-z][A-Za-z]*\}))+)$/);
      for (const code of errors) expect(ERROR_STATUS).toHaveProperty(code);
    }
    expect(new Set(all.map(({ method, path }) => `${method} ${path}`)).size).toBe(all.length);
  });

  it('kiểu của nơi gọi và của máy chủ khác nhau ở giá trị mặc định', () => {
    expectTypeOf<RequestOf<typeof api.listPlaces>['query']['language']>().toEqualTypeOf<'vi' | 'en' | undefined>();
    expectTypeOf<InputOf<typeof api.listPlaces>['query']['language']>().toEqualTypeOf<'vi' | 'en'>();
  });
});

describe('hàm gọi API', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stub(answer: () => Response) {
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() => Promise.resolve(answer()));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  }
  const client = createClient({ baseUrl: 'https://api.example.com', token: () => 'phien' });

  it('ghép đường dẫn an toàn, bỏ tham số trống, gắn phiên', async () => {
    const fetch = stub(() => Response.json({ items: [], nextCursor: null }));
    await client.listPlaces({ params: { provinceCode: 'H/G?' }, query: { cursor: undefined, limit: 5 } });
    expect(fetch).toHaveBeenCalledWith('https://api.example.com/v1/provinces/H%2FG%3F/places?limit=5', {
      method: 'GET', headers: { accept: 'application/json', authorization: 'Bearer phien' },
    });
  });

  it('trang lỗi của proxy, hoặc mã lỗi mới hơn app, vẫn là ApiError', async () => {
    stub(() => new Response('<html>502</html>', { status: 502 }));
    await expect(client.health()).rejects.toMatchObject({ name: 'ApiError', code: 'UNKNOWN', status: 502 });
    stub(() => Response.json({ error: { code: 'MA_MOI', message: '', requestId: '1' } }, { status: 409 }));
    await expect(client.health()).rejects.toMatchObject({ code: 'UNKNOWN', status: 409 });
  });

  it('nơi gọi tự hủy thì nhận đúng lỗi hủy, không phải NETWORK', async () => {
    vi.stubGlobal('fetch', (_url: string, { signal }: RequestInit) => Promise.reject(signal!.reason as Error));
    const controller = new AbortController();
    controller.abort();
    await expect(client.health({}, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });
});
