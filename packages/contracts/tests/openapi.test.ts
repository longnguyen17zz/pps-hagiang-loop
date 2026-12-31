import { expect, it } from 'vitest';
import { openApiDocument } from './openapi.ts';

it('openapi.json khớp hợp đồng. Lỗi ở đây: chạy `pnpm api:openapi` rồi lưu file', async () => {
  await expect(openApiDocument()).toMatchFileSnapshot('../openapi.json');
});
