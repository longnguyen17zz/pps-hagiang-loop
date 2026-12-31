// Xóa sạch cơ sở dữ liệu dev rồi chạy lại mọi migration. Hỏi lại trước khi xóa; `--yes` để khỏi hỏi.
// Lệnh đi thẳng vào container của dự án, không qua cổng trên máy, nên không đụng PostgreSQL khác.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { compose, dockerEndpoint, root, stop } from './docker.mjs';
import { projectName, refuseReason } from './local-target.mjs';

const USER = 'rider';
const DATABASE = 'rider_trip';

/**
 * @param {string} database
 * @param {string} sql
 * @param {string[]} [flags]
 */
function psql(database, sql, flags = []) {
  return compose(
    ['exec', '-T', 'db', 'psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-U', USER, '-d', database, ...flags],
    { input: sql, capture: true },
  );
}

async function confirmDelete() {
  if (process.argv.includes('--yes')) return;
  if (!process.stdin.isTTY) stop('Chưa xóa gì. Không có bàn phím để hỏi lại, muốn xóa thì chạy: pnpm db:reset --yes');
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question('Gõ "xoa" rồi Enter để xóa, Enter để thôi: ');
  prompt.close();
  if (answer.trim().toLowerCase() !== 'xoa') stop('Đã dừng, chưa xóa gì.');
}

const endpoint = dockerEndpoint();
const reason = refuseReason(process.env, endpoint);
if (reason) stop(`Từ chối xóa: ${reason} Lệnh này chỉ dùng cho máy dev.`);

const folder = `${root}db/migrations/`;
const files = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.sql')).sort() : [];
if (files.length === 0) stop('Chưa xóa gì. Không thấy file migration nào trong db/migrations/.');

console.log(`Sắp XÓA SẠCH cơ sở dữ liệu "${DATABASE}".\n  Project: ${projectName(process.env)}\n  Docker:  ${endpoint}`);
await confirmDelete();

compose(['up', '-d', '--wait', 'db']);
psql('postgres', `DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE);\nCREATE DATABASE ${DATABASE};\n`);

for (const file of files) {
  console.log(`Chạy ${file}`);
  psql(DATABASE, readFileSync(folder + file, 'utf8'), ['--single-transaction']);
}

const summary = psql(
  DATABASE,
  `SELECT count(*) || ' bảng, PostGIS ' || postgis_lib_version() FROM pg_tables
   WHERE schemaname = 'public' AND tablename <> 'spatial_ref_sys';`,
  ['-At'],
);
console.log(`Xong: ${files.length} migration, ${summary.trim()}.`);
