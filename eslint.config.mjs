import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/dist/**', '**/.next/**', '**/.expo/**', '**/coverage/**',
    'prototype/**', 'brand/**', 'docs/**', '.claude/**',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    // Luật cần biết kiểu dữ liệu, ví dụ quên await. Mỗi gói phải có tsconfig.json gồm file đó.
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // Giờ chỉ lấy từ Clock để kiểm thử tua được. Có kiểm thử cho luật này: apps/api/test/clock-lint.test.ts.
    files: ['apps/api/**/*.ts'],
    ignores: ['apps/api/src/clock.ts'],
    rules: {
      'no-restricted-syntax': ['error',
        ...[
          "NewExpression[callee.name='Date'][arguments.length=0]",
          "CallExpression[callee.name='Date']",
          "MemberExpression[object.name='Date'][property.name='now']",
          "MemberExpression[object.name='Date'][property.value='now']",
        ].map((selector) => ({ selector, message: 'Không hỏi giờ trực tiếp, dùng Clock tiêm vào: clock.now().' })),
        {
          selector: 'TaggedTemplateExpression[tag.name="sql"] TemplateElement[value.raw=/\\b(now\\s*\\(|current_(date|time|timestamp)\\b|localtime|clock_timestamp)/i], '
            + 'TaggedTemplateExpression[tag.expression.name="sql"] TemplateElement[value.raw=/\\b(now\\s*\\(|current_(date|time|timestamp)\\b|localtime|clock_timestamp)/i]',
          message: 'Giờ của PostgreSQL không đi theo Clock. Truyền vào: ${clock.now()}.',
        }],
    },
  },
);
