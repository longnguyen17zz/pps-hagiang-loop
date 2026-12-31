import { Controller } from '@nestjs/common';
import { ApiError, createClient, endpoint, errorBody } from '@rider-trip/contracts';
import { Redis } from 'ioredis';
import * as z from 'zod';
import { afterAll, beforeAll, describe, expect, expectTypeOf, it } from 'vitest';
import { Public } from '../src/access/access.guard.ts';
import { Route } from '../src/endpoint.ts';
import { startApp, until, type TestApp } from './harness.ts';

@Controller()
class BrokenController {
  @Route(endpoint({ method: 'GET', path: '/thu/hong', summary: 'Chỉ để thử', response: z.null(), errors: [] }))
  @Public()
  explode() {
    throw new Error('mật khẩu là 123, nối tới postgres://rider:sieu-bi-mat@db/x');
  }
}

let api: TestApp;
beforeAll(async () => { api = await startApp({ controllers: [BrokenController] }); });
afterAll(() => api.close());

/** Đọc lỗi theo đúng dạng trong hợp đồng, thừa thiếu trường là báo. */
async function failure(path: string, init?: RequestInit) {
  const response = await fetch(api.baseUrl + path, init);
  const { error } = z.strictObject({ error: errorBody.shape.error.strict() }).parse(await response.json());
  expect(error.requestId).toBe(response.headers.get('x-request-id'));
  return { status: response.status, ...error };
}

describe('mọi lỗi cùng một dạng', () => {
  it('lỗi lạ trả 500, không lộ chi tiết; nhật ký có chi tiết kèm mã yêu cầu nhưng che mật khẩu', async () => {
    const error = await failure('/thu/hong');
    expect(error).toMatchObject({ status: 500, code: 'INTERNAL', message: 'Lỗi máy chủ.' });
    const line = api.logs.find(({ level }) => level === 'error');
    expect(line).toMatchObject({ requestId: error.requestId, error: { type: 'Error' } });
    expect(JSON.stringify(line)).toContain('nối tới postgres');
    expect(JSON.stringify(line)).not.toContain('sieu-bi-mat');
  });

  it('đường dẫn không có', async () => {
    expect(await failure('/v1/khong-co')).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('JSON hỏng, body quá lớn', async () => {
    const post = (body: string) => failure('/v1/partner-documents/x/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    expect(await post('{"reason": bi-mat')).toMatchObject({ status: 400, code: 'INVALID_INPUT' });
    expect(await post(JSON.stringify({ reason: 'a'.repeat(200_000) }))).toMatchObject({ status: 413, code: 'BODY_TOO_LARGE' });
    expect(JSON.stringify(api.logs)).not.toContain('bi-mat"');
  });

  it('chữ có ký tự NUL, PostgreSQL không nhận: là lỗi của người gửi, không phải lỗi máy chủ', async () => {
    expect(await failure('/v1/provinces/%00/places')).toMatchObject({ status: 400, code: 'INVALID_INPUT' });
  });

  it('dữ liệu sai thì chỉ ra tên ô và luật, không chép lại giá trị', async () => {
    const error = await failure('/v1/provinces/HG/places?limit=101&language=fr');
    expect(error).toMatchObject({ status: 400, code: 'INVALID_INPUT' });
    expect(error.fields).toEqual([{ path: 'limit', rule: 'too_big' }, { path: 'language', rule: 'invalid_value' }]);
  });
});

describe('bảo mật cơ bản', () => {
  it('có header an toàn, không khoe tên phần mềm', async () => {
    const { headers } = await fetch(`${api.baseUrl}/health`);
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('strict-transport-security')).toContain('max-age=');
    expect(headers.get('x-powered-by')).toBeNull();
  });

  it('CORS chỉ cho web trong cấu hình', async () => {
    const allowed = async (origin: string) => (await fetch(`${api.baseUrl}/health`, { headers: { origin } })).headers.get('access-control-allow-origin');
    expect(await allowed('http://localhost:3000')).toBe('http://localhost:3000');
    expect(await allowed('https://trang-khac.example.com')).toBeNull();
  });

  it('giới hạn số lần gọi mỗi phút, sang phút sau gọi tiếp được', async () => {
    const limited = await startApp({ env: { RATE_LIMIT_PER_MINUTE: '3' } });
    limited.clock.advance(60); // Một phút chưa kiểm thử nào ở trên gọi tới.
    try {
      await until(() => limited.app.get(Redis).status === 'ready'); // Chưa nối xong Redis thì cho qua, không đếm.
      const call = async () => fetch(`${limited.baseUrl}/health`);
      const statuses = [];
      for (let i = 0; i < 5; i++) statuses.push((await call()).status);
      expect(statuses).toEqual([200, 200, 200, 429, 429]);
      expect((await call()).headers.get('retry-after')).toBe('60');
      limited.clock.advance(1);
      expect((await call()).status).toBe(200);
    } finally {
      await limited.close();
    }
  });
});

describe('web gọi API thật qua hàm gọi trong contracts, kiểu đầy đủ', () => {
  it('nhận đúng dữ liệu và đúng kiểu', async () => {
    const page = await api.client().listPlaces({ params: { provinceCode: 'HG' }, query: { limit: 1, language: 'en' } });
    const [place] = page.items;
    expectTypeOf(place!.stayMinutes).toEqualTypeOf<number>();
    expectTypeOf(place!.priority).toEqualTypeOf<'must' | 'worth' | 'if_time'>();
    expectTypeOf(place!.photo).toEqualTypeOf<{ mediaId: string; creator: string } | null>();
    expect(place).toMatchObject({ priority: 'must', name: expect.any(String) as string });
    expect(await api.client().health()).toEqual({ status: 'ok', redis: 'up' });
  });

  // Không chạy. `pnpm typecheck` báo lỗi nếu một dòng dưới đây KHÔNG sai kiểu nữa.
  it('gõ sai thì typecheck báo', () => {
    const wrong = async () => {
      const client = api.client();
      // @ts-expect-error -- sai tên tham số
      await client.listPlaces({ params: { province: 'HG' }, query: {} });
      // @ts-expect-error -- thiếu params
      await client.listPlaces({ query: {} });
      // @ts-expect-error -- ngôn ngữ không có
      await client.listPlaces({ params: { provinceCode: 'HG' }, query: { language: 'fr' } });
      // @ts-expect-error -- lý do không có trong danh sách
      await client.openPartnerDocument({ params: { documentId: '' }, body: { reason: 'to_mo' } });
      const page = await client.listPlaces({ params: { provinceCode: 'HG' }, query: {} });
      // @ts-expect-error -- trường không có trong câu trả lời
      return page.items[0]?.price as unknown;
    };
    expect(wrong).toBeTypeOf('function');
  });

  it('lỗi luôn là ApiError có mã; không tới được máy chủ thì là NETWORK', async () => {
    const error = await api.client().listPlaces({ params: { provinceCode: 'XX' }, query: {} }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'NOT_FOUND', status: 404, requestId: expect.any(String) as string });
    await expect(createClient({ baseUrl: 'http://127.0.0.1:1' }).health()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
