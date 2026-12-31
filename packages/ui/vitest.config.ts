import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Đọc thẳng mã nguồn của packages/, không cần build trước.
  ssr: { resolve: { conditions: ['@rider-trip/source', 'module', 'node', 'development|production'] } },
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
