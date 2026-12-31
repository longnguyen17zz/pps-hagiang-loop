import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const eslint = new ESLint({ cwd: root });

/** Lint đoạn code như thể nó nằm trong file đó. */
async function errors(code: string, file = 'apps/api/src/journal.ts') {
  const [result] = await eslint.lintText(code, { filePath: root + file });
  return result!.messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax' || ruleId === null).map(({ message }) => message);
}

const TIMEOUT = 60_000;

// Bắt các cách viết hay gặp, kể cả đi đường vòng rõ ràng. Không bắt được: gán `Date` qua nhiều bước, đổi tên `sql` lúc import, tên hàm ghép lúc chạy.
it('Clock: bắt các cách hỏi giờ hay gặp của JavaScript và của PostgreSQL', async () => {
  const sql = 'import { sql } from "kysely"; export const a = ';
  const db = 'import type { Database } from "./database.ts"; export const a = (db: Database) => ';
  for (const code of [
    'export const a = new Date();',
    'export const a = Date.now();',
    'export const a = Date["now"]();',
    'export const a = Date();',
    'export const now = Date.now;',
    'export const { now } = Date;',
    'export const a = new globalThis.Date();',
    'export const a = globalThis.Date.now();',
    'export const a = new globalThis["Date"]();',
    `${sql}sql\`SELECT now()\`;`,
    `${sql}sql<Date>\`SELECT ${'${1}'}, Current_Date\`;`,
    `${sql}sql\`SELECT statement_timestamp()\`;`,
    `${sql}sql\`SELECT transaction_timestamp ()\`;`,
    `${sql}sql\`SELECT 'now'::timestamptz\`;`,
    `${sql}sql\`SELECT date 'today'\`;`,
    `${sql}sql.raw("SELECT NOW()");`,
    `${sql}sql.lit("now");`,
    `${db}db.fn("now");`,
    `${db}db.fn<Date>("statement_timestamp");`,
    `${db}db.updateTable("device").set({ last_seen_at: "now" });`,
  ]) expect(await errors(code), code).toHaveLength(1);
}, TIMEOUT);

it('Clock: không bắt nhầm, và chỉ clock.ts được hỏi giờ', async () => {
  const fine = 'import { sql } from "kysely"; export const a = [new Date(0), Date.UTC(2027, 0, 1), Date.parse("2027-01-10"), sql`SELECT known FROM snow`];';
  expect(await errors(fine)).toEqual([]);
  expect(await errors('export const a = new Date();', 'apps/api/src/clock.ts')).toEqual([]);
}, TIMEOUT);

it('cổng kiểm quyền: src không tự mở cơ sở dữ liệu, không bỏ plugin, không đổi requestContext', async () => {
  for (const code of [
    'import { createDb } from "@rider-trip/db"; export const a = createDb({});',
    'import { createDb as open } from "@rider-trip/db"; export const a = open({});',
    'import { Kysely } from "kysely"; export const a = (dialect: never) => new Kysely({ dialect });',
    'import type { Database } from "./database.ts"; export const a = (db: Database) => db.withoutPlugins();',
    'import { requestContext } from "./request-context.ts"; export const a = () => requestContext.run({ requestId: "" }, () => 1);',
    'import { requestContext } from "./request-context.ts"; export const a = () => requestContext.exit(() => 1);',
    'import { requestContext } from "./request-context.ts"; export const a = () => requestContext["run"]({ requestId: "" }, () => 1);',
    'import { requestContext } from "./request-context.ts"; export const a = () => { requestContext.getStore()!.trxOnly = false; };',
    'import { requestContext as context } from "./request-context.ts"; export const a = context;',
    'import * as lib from "@rider-trip/db"; export const a = lib;',
    'import { openDatabase } from "./database.ts"; export const a = openDatabase;',
  ]) expect(await errors(code), code).toHaveLength(1);
  // Kiểm thử được mở kết nối riêng để dựng và phá.
  expect(await errors('import { createDb } from "@rider-trip/db"; export const a = createDb({});', 'apps/api/test/harness.ts')).toEqual([]);
}, TIMEOUT);
