import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/global-setup.ts',
    // Chạy lần lượt trong một tiến trình: nhanh ngang chạy song song mà nhẹ máy, vì phần nặng là nạp PostgreSQL vào bộ nhớ.
    fileParallelism: false,
    isolate: false,
  },
});
