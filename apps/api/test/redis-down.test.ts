import { Redis } from 'ioredis';
import { afterEach, expect, inject, it } from 'vitest';
import { startApp, startProxy, until, type TestApp } from './harness.ts';

const stops: (() => unknown)[] = [];
afterEach(async () => {
  for (const stop of stops.splice(0).reverse()) await stop();
});

async function setup(before?: (proxy: Awaited<ReturnType<typeof startProxy>>) => void) {
  const proxy = await startProxy(inject('redisUrl'));
  stops.push(proxy.close);
  before?.(proxy);
  const api = await startApp({ env: { REDIS_URL: proxy.url } });
  stops.push(api.close);
  return { proxy, api };
}
async function msOf(work: Promise<unknown>) {
  const startedAt = performance.now();
  await work;
  return performance.now() - startedAt;
}
const places = (api: TestApp) => api.client().listPlaces({ params: { provinceCode: 'HG' }, query: { limit: 1 } });
const redisLines = (api: TestApp, level: string) => api.logs.filter((line) => line.level === level && /Redis/.test(String(line.msg)));
const healthy = (api: TestApp) => until(async () => (await api.client().health()).status === 'ok');

it('Redis chết từ trước khi mở API: vẫn khởi động, vẫn trả lời; Redis sống lại thì tự nối', async () => {
  const { proxy, api } = await setup(({ cut }) => cut());
  expect(await api.client().health()).toEqual({ status: 'degraded', redis: 'down' });
  expect((await places(api)).items).toHaveLength(1);
  proxy.restore();
  await healthy(api);
});

it('Redis chết giữa chừng: không yêu cầu nào hỏng hay chậm, nhật ký chỉ ghi lúc mất và lúc có lại', async () => {
  const { proxy, api } = await setup();
  await healthy(api);
  api.logs.length = 0;
  const before = proxy.connections();
  proxy.cut();
  for (let i = 0; i < 10; i++) expect(await msOf(places(api))).toBeLessThan(1_000);
  // Đợi tới khi đã thử nối lại hỏng nhiều lần. Hai kết nối (api, api-worker), mỗi kết nối vẫn đúng một dòng.
  await until(() => proxy.connections() >= before + 8);
  // Lúc này mỗi lần thử nối lại cách nhau vài giây: health vẫn phải trả lời ngay, không chờ lần thử tới.
  expect(await msOf(api.client().health())).toBeLessThan(500);
  expect(redisLines(api, 'warn').map(({ connection }) => connection).sort()).toEqual(['api', 'api-worker']);
  expect(api.logs.filter(({ level }) => level === 'error')).toEqual([]);

  proxy.restore();
  await healthy(api);
  await until(() => redisLines(api, 'info').length === 2);
});

it('Redis nhận kết nối mà không trả lời: yêu cầu đầu chờ ít hơn 2 giây, các yêu cầu sau không chờ', async () => {
  const { proxy, api } = await setup();
  await healthy(api);
  proxy.silence();
  expect(await msOf(places(api))).toBeLessThan(2_000);
  for (let i = 0; i < 3; i++) expect(await msOf(places(api))).toBeLessThan(500);
  expect(await api.client().health()).toEqual({ status: 'degraded', redis: 'down' });
});

it('tắt API khi Redis đang chết: không treo', async () => {
  const { proxy, api } = await setup();
  await healthy(api);
  proxy.cut();
  await until(() => api.app.get(Redis).status !== 'ready');
  stops.pop();
  expect(await msOf(api.close())).toBeLessThan(3_000);
});
