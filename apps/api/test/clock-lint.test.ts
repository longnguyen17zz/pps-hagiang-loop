import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const eslint = new ESLint({ cwd: root });

/** Lint đoạn code như thể nó nằm trong file đó. */
async function clockErrors(code: string, file = 'apps/api/src/journal.ts') {
  const [result] = await eslint.lintText(code, { filePath: root + file });
  return result!.messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax' || ruleId === null).map(({ message }) => message);
}

it('luật lint bắt được mọi cách hỏi giờ không qua Clock', async () => {
  for (const code of [
    'export const a = new Date();',
    'export const a = Date.now();',
    'export const a = Date["now"]();',
    'export const a = Date();',
    'export const now = Date.now;',
    'import { sql } from "kysely"; export const a = sql`SELECT now()`;',
    'import { sql } from "kysely"; export const a = sql<Date>`SELECT ${1}, Current_Date`;',
  ]) expect(await clockErrors(code), code).toHaveLength(1);
}, 60_000);

it('không bắt nhầm, và chỉ Clock được hỏi giờ', async () => {
  const fine = 'import { sql } from "kysely"; export const a = [new Date(0), Date.UTC(2027, 0, 1), Date.parse("2027-01-10"), sql`SELECT known FROM snow`];';
  expect(await clockErrors(fine)).toEqual([]);
  expect(await clockErrors('export const a = new Date();', 'apps/api/src/clock.ts')).toEqual([]);
}, 60_000);
