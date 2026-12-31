// Xóa sạch cơ sở dữ liệu dev, chạy lại mọi migration rồi nạp dữ liệu giả. Hỏi lại trước khi xóa; `--yes` để khỏi hỏi.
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

/** @param {string} folder */
function sqlFiles(folder) {
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.sql')).sort() : [];
  if (names.length === 0) stop(`Chưa xóa gì. Không thấy file .sql nào trong ${folder}`);
  return names.map((name) => ({ name, sql: readFileSync(folder + name, 'utf8') }));
}

const migrations = sqlFiles(`${root}db/migrations/`);
const seeds = sqlFiles(`${root}db/seed/`);

console.log(`Sắp XÓA SẠCH cơ sở dữ liệu "${DATABASE}".\n  Project: ${projectName(process.env)}\n  Docker:  ${endpoint}`);
await confirmDelete();

compose(['up', '-d', '--wait', 'db']);
psql('postgres', `DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE);\nCREATE DATABASE ${DATABASE};\n`);

for (const { name, sql } of migrations) {
  console.log(`Chạy ${name}`);
  psql(DATABASE, sql, ['--single-transaction']);
}
console.log('Nạp dữ liệu giả từ db/seed/');
psql(DATABASE, seeds.map(({ sql }) => sql).join('\n'), ['--single-transaction']);

const summary = psql(
  DATABASE,
  `SELECT count(*) || ' bảng, PostGIS ' || postgis_lib_version() FROM pg_tables
   WHERE schemaname = 'public' AND tablename <> 'spatial_ref_sys';`,
  ['-At'],
);
console.log(`Xong: ${migrations.length} migration, ${summary.trim()}, có dữ liệu giả.`);
