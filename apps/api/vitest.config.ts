import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Đọc thẳng mã nguồn của packages/, không cần build trước.
  ssr: { resolve: { conditions: ['@rider-trip/source', 'module', 'node', 'development|production'] } },
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: 'test/global-setup.ts',
    setupFiles: ['reflect-metadata'],
    // Các file dùng chung một cơ sở dữ liệu kiểm thử nên chạy lần lượt.
    fileParallelism: false,
    isolate: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
