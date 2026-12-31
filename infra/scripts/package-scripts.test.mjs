import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { missingScripts } from './package-scripts.mjs';

it('mọi gói trong kho này có đủ lệnh bắt buộc', () => {
  expect(missingScripts(fileURLToPath(new URL('../../', import.meta.url)))).toEqual([]);
});

describe('dữ liệu mẫu', () => {
  let root = '';
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'rider-trip-goi-'));
  });
  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  /**
   * @param {string} folder
   * @param {object} manifest
   */
  function addPackage(folder, manifest) {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(join(root, folder, 'package.json'), JSON.stringify(manifest));
  }

  it('chưa có gói nào thì qua', () => {
    expect(missingScripts(root)).toEqual([]);
  });

  it('gói đủ lệnh thì qua', () => {
    addPackage('apps/api', { scripts: { typecheck: 'tsc', test: 'vitest run', build: 'tsc -b' } });
    addPackage('packages/ui', { scripts: { typecheck: 'tsc', test: 'vitest run' } });
    expect(missingScripts(root)).toEqual([]);
  });

  it('gói thiếu lệnh thì báo đúng gói, đúng lệnh', () => {
    addPackage('apps/api', { scripts: { typecheck: 'tsc' } });
    addPackage('packages/ui', { scripts: { typecheck: '', test: 'vitest run' } });
    addPackage('db', { scripts: { typecheck: 'tsc', 'test:cu': 'node tests/rules.mjs' } });
    addPackage('tests', {});
    expect(missingScripts(root)).toEqual([
      'apps/api/package.json thiếu lệnh "test"',
      'apps/api/package.json thiếu lệnh "build"',
      'packages/ui/package.json thiếu lệnh "typecheck"',
      'db/package.json thiếu lệnh "test"',
      'tests/package.json thiếu lệnh "typecheck"',
      'tests/package.json thiếu lệnh "test"',
    ]);
  });
});
