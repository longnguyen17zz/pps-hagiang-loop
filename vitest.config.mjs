import { defineConfig } from 'vitest/config';

// Chỉ kiểm thử script ở infra/. Mỗi gói có cấu hình và lệnh test riêng, `pnpm test` gọi hết.
export default defineConfig({ test: { include: ['infra/**/*.test.{mjs,ts}'] } });
