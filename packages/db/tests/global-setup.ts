import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    memoryDbFile: string;
  }
}

const repo = new URL('../../../', import.meta.url);

function readSql(folder: string): string {
  const dir = new URL(folder, repo);
  return readdirSync(dir).filter((name) => name.endsWith('.sql')).sort().map((name) => readFileSync(new URL(name, dir), 'utf8')).join('\n');
}

/** Dựng một lần rồi các file kiểm thử nạp bản sao. Để mỗi file tự dựng thì máy đang bận mất hơn một phút, quá giờ chờ. */
export default async function setup(project: TestProject) {
  const lite = await PGlite.create({ extensions: { postgis } });
  await lite.exec(readSql('db/migrations/'));
  await lite.exec(`BEGIN;\n${readSql('db/seed/')}\nCOMMIT;`);
  const folder = mkdtempSync(join(tmpdir(), 'rider-trip-db-'));
  const file = join(folder, 'data.tar');
  writeFileSync(file, Buffer.from(await (await lite.dumpDataDir('none')).arrayBuffer()));
  await lite.close();
  project.provide('memoryDbFile', file);
  return () => rmSync(folder, { recursive: true, force: true });
}
