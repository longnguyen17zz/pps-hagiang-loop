import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { api, createClient, dateOnly, dateTime, ERROR_STATUS, id, money, type InputOf, type RequestOf } from '../src/index.ts';

const valid = (schema: { safeParse(value: unknown): { success: boolean } }, value: unknown) => schema.safeParse(value).success;

describe('quy ước giá trị', () => {
  it('mã viết hoa đổi về chữ thường, chuỗi khác vẫn bị từ chối', () => {
    expect(id.parse('0197A5B0-1C2D-7E3F-8A4B-5C6D7E8F9A0B')).toBe('0197a5b0-1c2d-7e3f-8a4b-5c6d7e8f9a0b');
    expect(valid(id, 'KHONG-PHAI-MA')).toBe(false);
  });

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
      method: 'GET', headers: { accept: 'application/json', authorization: 'Bearer phien' }, signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('trang lỗi của proxy, hoặc mã lỗi mới hơn app, vẫn là ApiError', async () => {
    stub(() => new Response('<html>502</html>', { status: 502 }));
    await expect(client.health()).rejects.toMatchObject({ name: 'ApiError', code: 'UNKNOWN', status: 502 });
    stub(() => Response.json({ error: { code: 'MA_MOI', message: '', requestId: '1' } }, { status: 409 }));
    await expect(client.health()).rejects.toMatchObject({ code: 'UNKNOWN', status: 409 });
  });

  it('hủy từ trước thì không gửi gì đi', async () => {
    const fetch = stub(() => Response.json({}));
    await expect(client.health({}, { signal: AbortSignal.abort() })).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('có sẵn giới hạn 15 giây, kể cả khi fetch không chịu dừng', async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal('fetch', () => new Promise(() => {}));
      const failed = vi.fn();
      const call = client.health().catch(failed);
      await vi.advanceTimersByTimeAsync(14_999);
      expect(failed).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await call;
      expect(failed).toHaveBeenCalledWith(expect.objectContaining({ name: 'ApiError', code: 'NETWORK', status: 0 }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('xong thì dọn hẹn giờ và tai nghe, dù thành công, lỗi hay bị hủy', async () => {
    vi.useFakeTimers();
    try {
      const { signal } = new AbortController();
      const [add, remove] = [vi.spyOn(signal, 'addEventListener'), vi.spyOn(signal, 'removeEventListener')];
      stub(() => Response.json({}));
      await client.health({}, { signal });
      stub(() => new Response('', { status: 502 }));
      await client.health({}, { signal }).catch(() => {});
      expect(add).toHaveBeenCalledTimes(2);
      expect(remove.mock.calls).toEqual(add.mock.calls);
      expect(vi.getTimerCount()).toBe(0);

      const controller = new AbortController();
      vi.stubGlobal('fetch', () => new Promise(() => {}));
      const call = client.health({}, { signal: controller.signal });
      controller.abort();
      await expect(call).rejects.toMatchObject({ name: 'AbortError' });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('mạng hỏng, với máy chủ HTTP thật', () => {
  /** `closed`: máy chủ thấy kết nối đã đóng, tức là yêu cầu được dừng thật chứ không chỉ bị bỏ quên. */
  async function withServer(answer: (response: ServerResponse) => void, run: (client: ReturnType<typeof createClient>, closed: Promise<void>) => Promise<void>) {
    let close = () => {};
    const closed = new Promise<void>((resolve) => { close = resolve; });
    const server = createServer((_request, response) => { response.on('close', close); answer(response); });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
      await run(createClient({ baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }), closed);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  }
  const half = (response: ServerResponse) => response.writeHead(200, { 'content-type': 'application/json', 'content-length': 100 }).write('{"status":');

  it.each([['không trả lời', () => {}], ['đứng lại giữa lúc gửi nội dung', half]])('máy chủ %s: hết giờ là NETWORK và dừng yêu cầu', (_name, answer) =>
    withServer(answer, async (client, closed) => {
      await expect(client.health({}, { timeoutMs: 200 })).rejects.toMatchObject({ name: 'ApiError', code: 'NETWORK', status: 0 });
      await closed;
    }));

  it('đứt giữa lúc nhận nội dung là NETWORK, không phải UNKNOWN 200', () =>
    withServer((response) => { half(response); setTimeout(() => response.destroy(), 50); }, async (client) => {
      await expect(client.health()).rejects.toMatchObject({ code: 'NETWORK', status: 0 });
    }));

  it.each([['chưa có trả lời', () => {}], ['đang nhận nội dung', half]])('nơi gọi hủy lúc %s: AbortError và dừng yêu cầu', (_name, answer) =>
    withServer(answer, async (client, closed) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort('đổi màn hình'), 100);
      await expect(client.health({}, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
      await closed;
    }));
});
