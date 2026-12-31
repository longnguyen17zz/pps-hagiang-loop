// Kiểm tra các tình huống dữ liệu trong cases.json trên PostgreSQL + PostGIS chạy trong bộ nhớ, không cần Docker.
// Chạy: `pnpm install` một lần ở gốc, rồi `cd db && npm test`.
import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import fs from 'node:fs';

const at = (/** @type {string} */ p) => new URL(p, import.meta.url);
const db = await PGlite.create({ extensions: { postgis } });
const files = fs.readdirSync(at('../migrations/')).filter((f) => f.endsWith('.sql')).sort();
for (const f of files) await db.exec(fs.readFileSync(at('../migrations/' + f), 'utf8'));

const { seed, mustFail, mustPass } = JSON.parse(fs.readFileSync(at('./cases.json'), 'utf8'));
await db.exec(seed);

const run = async (/** @type {string} */ sql) => {
  await db.exec('BEGIN');
  try { await db.exec(sql); return null; }
  catch (e) { return e instanceof Error ? e.message : String(e); }
  finally { await db.exec('ROLLBACK'); }
};
// Chỉ tính là chặn đúng khi lỗi đến từ ràng buộc, không phải từ câu lệnh viết sai.
const ruleError = /violates|append only|value too long|advance cap/;

let bad = 0;
for (const c of mustFail) {
  const m = await run(c.sql);
  if (!m || !ruleError.test(m)) { bad++; console.log('LỌT  ', c.name, '|', m ?? 'không báo lỗi'); }
}
for (const c of mustPass) {
  const m = await run(c.sql);
  if (m) { bad++; console.log('HỎNG ', c.name, '|', m); }
}
console.log(`${mustFail.length} tình huống phải chặn, ${mustPass.length} tình huống phải chạy được, ${bad} sai.`);
process.exit(bad ? 1 : 0);
