import { expect, it } from 'vitest';
import { openApiDocument } from './openapi.ts';

it('openapi.json khớp hợp đồng. Lỗi ở đây: chạy `pnpm api:openapi` rồi lưu file', async () => {
  await expect(openApiDocument()).toMatchFileSnapshot('../openapi.json');
});

it('API có body thì ghi có thể trả 413, API không có body thì không', () => {
  const { paths } = JSON.parse(openApiDocument()) as { paths: Record<string, Record<string, { requestBody?: object; responses: object }>> };
  const operations = Object.values(paths).flatMap((path) => Object.values(path));
  expect(operations.some(({ requestBody }) => requestBody)).toBe(true);
  for (const { requestBody, responses } of operations) expect('413' in responses).toBe(requestBody !== undefined);
});
