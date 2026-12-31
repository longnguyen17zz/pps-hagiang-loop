import css from '@eslint/css';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import ui from './infra/scripts/ui-lint.mjs';

const clockRules = [
  ...[
    "NewExpression[callee.name='Date'][arguments.length=0]",
    "CallExpression[callee.name='Date']",
    "MemberExpression[object.name='Date'][property.name='now']",
    "MemberExpression[object.name='Date'][property.value='now']",
    "VariableDeclarator[init.name='Date']",
    "MemberExpression[object.name=/^(globalThis|global)$/][property.name='Date']",
    "MemberExpression[object.name=/^(globalThis|global)$/][property.value='Date']",
  ].map((selector) => ({ selector, message: 'Không hỏi giờ trực tiếp, dùng Clock tiêm vào: clock.now().' })),
  ...[
    // Trong sql`...` và sql<Kiểu>`...`.
    ...['tag.name', 'tag.expression.name'].map((tag) => `TaggedTemplateExpression[${tag}="sql"] TemplateElement[value.raw=`
      + String.raw`/\b((now|(statement|transaction|clock)_timestamp|timeofday)\s*\(|current_(date|time|timestamp)\b|localtime)|'(now|today|tomorrow|yesterday)'/i]`),
    // db.fn('now'), eb.val('now'), sql.lit('today'): PostgreSQL đổi chữ 'now', 'today' thành giờ của nó.
    String.raw`:not(MemberExpression) > Literal[value=/^(pg_catalog\.)?(now|today|tomorrow|yesterday|(statement|transaction|clock)_timestamp|timeofday|current_(date|time|timestamp)|localtime(stamp)?)$/i]`,
  ].map((selector) => ({ selector, message: 'Giờ của PostgreSQL không đi theo Clock. Truyền vào: ${clock.now()}.' })),
];

// Mọi app và gói có giao diện. App thêm sau tự được kiểm, không cần khai.
const uiFiles = (/** @type {string} */ extensions) => ({
  files: [`apps/*/**/*.${extensions}`, `packages/{ui,mobile-ui}/**/*.${extensions}`],
  ignores: ['apps/api/**', '**/{test,tests}/**', '**/*.test.*'],
  plugins: { ui },
});

export default defineConfig(
  globalIgnores([
    '**/dist/**', '**/.next/**', '**/.expo/**', '**/coverage/**',
    'prototype/**', 'brand/**', 'docs/**', '.claude/**',
  ]),
  { files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'], extends: [js.configs.recommended] },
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
    // Giờ chỉ lấy từ Clock để kiểm thử tua được. Có kiểm thử cho các luật ở hai khối này: apps/api/test/lint.test.ts.
    files: ['apps/api/**/*.ts'],
    ignores: ['apps/api/src/clock.ts'],
    rules: { 'no-restricted-syntax': ['error', ...clockRules] },
  },
  {
    // Những lối đi vòng qua cổng kiểm quyền (access/access.ts, database.ts). Chỗ được phép thì tắt luật ngay tại dòng đó, kèm lý do.
    files: ['apps/api/src/**/*.ts'],
    ignores: ['apps/api/src/clock.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...clockRules,
        { selector: "ImportSpecifier[imported.name='createDb'], NewExpression[callee.name='Kysely']", message: 'Chỉ database.ts mở cơ sở dữ liệu. Nơi khác tiêm Database.' },
        { selector: "MemberExpression[property.name='withoutPlugins']", message: 'Không bỏ plugin của Kysely ở ngoài database.ts, access.ts.' },
        ...[
          "MemberExpression[object.name='requestContext'][property.name=/^(run|exit|enterWith)$/]",
          "MemberExpression[object.name='requestContext'][property.value=/^(run|exit|enterWith)$/]",
          "ImportSpecifier[imported.name='requestContext'][local.name!='requestContext']",
          "AssignmentExpression[left.property.name='trxOnly']:not([right.value=true])",
        ].map((selector) => ({ selector, message: 'Đổi requestContext là mở được cổng kiểm quyền. Cần dữ liệu thì dùng access.withRecord().' })),
        { selector: "ImportDeclaration[source.value=/(rider-trip.db|request-context\\.ts|database\\.ts)$/] > ImportNamespaceSpecifier", message: 'Import đúng tên cần dùng, để các luật ở đây kiểm được.' },
        { selector: "ImportSpecifier[imported.name='openDatabase']", message: 'Chỉ app.ts mở cơ sở dữ liệu. Nơi khác tiêm Database.' },
        { selector: "MemberExpression[object.name='sql'][property.name='raw']", message: 'sql.raw không kiểm được giờ của PostgreSQL và dễ bị chèn lệnh. Dùng sql`...`, sql.ref, sql.table.' },
      ],
    },
  },
  {
    ...uiFiles('{js,jsx,mjs,cjs,ts,tsx}'),
    rules: {
      'ui/no-raw-color': 'error', 'ui/no-raw-text': 'error',
      // Sẽ có hơn hai ngôn ngữ: "không phải vi thì là en" sẽ sai khi mở thêm.
      'no-restricted-syntax': ['error', {
        selector: "BinaryExpression[operator=/^[!=]==?$/]:matches([left.value=/^(vi|en)$/], [right.value=/^(vi|en)$/])",
        message: 'Không rẽ nhánh theo từng ngôn ngữ. Đưa phần khác nhau vào file ngôn ngữ, hoặc bảng Record<Language, ...>.',
      }],
    },
  },
  {
    // Quy ước file ngôn ngữ: đặt tên `messages.ts`, hoặc để trong thư mục `messages/` (messages/vi.ts, messages/en.ts).
    // Chỉ những file này được viết chữ hiển thị. Tên khác thì bị luật chữ báo lỗi. Bộ quét chữ cấm BR-22 vẫn đọc các file này.
    files: ['**/messages.{js,ts,tsx}', '**/messages/**'],
    rules: { 'ui/no-raw-text': 'off', 'ui/no-raw-color': ['error', { names: false }] },
  },
  {
    files: ['packages/ui/src/tokens/**'],
    rules: { 'ui/no-raw-color': 'off' },
  },
  {
    ...uiFiles('css'),
    plugins: { ui, css },
    language: 'css/css',
    rules: { 'ui/no-raw-css-color': 'error' },
  },
);
