import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const REQUIRED = ['typecheck', 'test'];

/** @param {string} folder */
function children(folder) {
  return existsSync(folder) ? readdirSync(folder) : [];
}

/**
 * Các gói thiếu lệnh bắt buộc. `pnpm -r --if-present` bỏ qua gói thiếu lệnh mà không báo, nên phải tự kiểm.
 * @param {string} root
 * @returns {string[]}
 */
export function missingScripts(root) {
  const folders = [
    ...['apps', 'packages'].flatMap((group) => children(join(root, group)).map((name) => `${group}/${name}`)),
    'db', 'tests',
  ];
  return folders
    .filter((folder) => existsSync(join(root, folder, 'package.json')))
    .flatMap((folder) => {
      const { scripts = {} } = JSON.parse(readFileSync(join(root, folder, 'package.json'), 'utf8'));
      const required = folder.startsWith('apps/') ? [...REQUIRED, 'build'] : REQUIRED;
      return required.filter((name) => !scripts[name]).map((name) => `${folder}/package.json thiếu lệnh "${name}"`);
    });
}
