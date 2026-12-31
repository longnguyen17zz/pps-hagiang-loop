import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { findBannedWords } from '../../packages/contracts/src/banned-words.ts';
import { checkFile, checkRepo } from './banned-words.mjs';

/** @type {(name: string, content: string) => string[]} */
const check = (name, content) => checkFile(name, content, findBannedWords);

it('BR-22: chữ hiển thị trong kho này không có chữ cấm', () => {
  expect(checkRepo(fileURLToPath(new URL('../../', import.meta.url)), findBannedWords)).toEqual([]);
});

it('BR-22: bắt trong file ngôn ngữ, JSX, dữ liệu giả, và chỉ đúng file, đúng dòng', () => {
  expect(check('vi.ts', 'export const vi = {\n  a: "Đặt xế",\n  b: `Tour ${1}`,\n};')).toEqual(['vi.ts:3: chữ cấm "Tour"']);
  expect(check('a.tsx', 'export const A = () => (\n  <p title="guide">\n    Chọn\n    trọn&nbsp;gói\n  </p>\n);'))
    .toEqual(['a.tsx:2: chữ cấm "guide"', 'a.tsx:4: chữ cấm "trọn gói"']);
  expect(check('en.json', '{\n "tour": "Our package"\n}')).toEqual(['en.json:2: chữ cấm "package"']);
  expect(check('1.sql', "-- tour\nINSERT INTO a VALUES ('không -- phải',\n 'It''s a tour');")).toEqual(['1.sql:3: chữ cấm "tour"']);
  expect(check('a.css', '/* tour */\n.tour::after { content: "tour"; }')).toEqual(['a.css:2: chữ cấm "tour"']);
  expect(check('dieu-khoan.md', '<!-- tour -->\n\nMột tour')).toEqual(['dieu-khoan.md:3: chữ cấm "tour"']);
  expect(check('a.svg', '<svg id="guide">\n<!-- tour --><text>Tour</text></svg>')).toEqual(['a.svg:2: chữ cấm "Tour"']);
  expect(check('site.webmanifest', '{"name":"Rider tour"}')).toEqual(['site.webmanifest:1: chữ cấm "tour"']);
  expect(check('1.sql', "SELECT E'It\\'s', 'a'; -- tour\nSELECT 'tour';")).toEqual(['1.sql:2: chữ cấm "tour"']);
});

it('BR-22: không báo nhầm import, tên biến, kiểu, chú thích, tên trường', () => {
  expect(check('a.tsx', `
    // tour
    import tour, { guide } from 'tour-guide';
    export * from 'package';
    const lazy = () => import('tour');
    type Kind = 'tour' | 'guide';
    export const a = { tour, 'package': guide, lazy } satisfies Record<string, unknown>;
    {/* tour */}
    read('../package.json');
  `)).toEqual([]);
});

it('BR-22: cho qua từng chỗ khi có lý do, thiếu lý do thì vẫn báo', () => {
  expect(check('vi.ts', 'export const vi = {\n  // BR-22 cho phép: câu nhắc nhân viên\n  a: "Hãy bỏ chữ tour",\n  b: "tour",\n};')).toEqual(['vi.ts:4: chữ cấm "tour"']);
  expect(check('vi.ts', 'const a = ["tour", // BR-22 cho phép: ví dụ\n"tour"];')).toEqual(['vi.ts:2: chữ cấm "tour"']);
  expect(check('a.tsx', 'const a = <>\n  {/* BR-22 cho phép: */}\n  tour\n</>;')).toEqual(['a.tsx:3: chữ cấm "tour", chỗ cho phép phải ghi lý do']);
});

it('BR-22: app thêm sau tự được quét, bỏ qua package.json, node_modules và kiểm thử', () => {
  const root = mkdtempSync(join(tmpdir(), 'rider-trip-chu-cam-'));
  /** @type {(path: string, content: string) => void} */
  const add = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  try {
    for (const app of ['web', 'office', 'guest-app', 'partner-app']) add(`apps/${app}/src/vi.ts`, 'export const a = "tour";');
    add('db/seed/01.sql', "SELECT 'tour';");
    add('db/migrations/0004_a.sql', "SELECT 'tour';");
    add('apps/web/package.json', '{"description":"tour"}');
    add('apps/web/node_modules/a/index.js', '"tour"');
    add('apps/web/tests/a.ts', '"tour"');
    expect(checkRepo(root, findBannedWords).sort()).toEqual([
      ...['guest-app', 'office', 'partner-app', 'web'].map((app) => `apps/${app}/src/vi.ts:1: chữ cấm "tour"`),
      'db/migrations/0004_a.sql:1: chữ cấm "tour"',
      'db/seed/01.sql:1: chữ cấm "tour"',
    ]);
  } finally {
    rmSync(root, { recursive: true });
  }
});
