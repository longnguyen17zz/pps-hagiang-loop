import { readdirSync, readFileSync } from 'node:fs';
import { Redis } from 'ioredis';
import { sql } from 'kysely';
import type { TestProject } from 'vitest/node';
import { compose, dockerEndpoint, root, stop } from '../../../infra/scripts/docker.mjs';
import { refuseReason } from '../../../infra/scripts/local-target.mjs';
// Trỏ thẳng vào src: cấu hình resolve của vitest không áp dụng cho file này, dùng tên gói thì máy chưa build sẽ hỏng.
import { createDb } from '../../../packages/db/src/index.ts';

declare module 'vitest' {
  interface ProvidedContext { databaseUrl: string; redisUrl: string }
}

// Viết cứng, không đọc DATABASE_URL, REDIS_URL: không cấu hình nào trỏ được kiểm thử vào dữ liệu dev.
const DATABASE = 'rider_trip_test';
const REDIS_DB = 15;
const LOCK = 330_2026;

const readSql = (folder: string) => readdirSync(root + folder).filter((name) => name.endsWith('.sql')).sort()
  .map((name) => readFileSync(root + folder + name, 'utf8')).join('\n');

export default async function setup(project: TestProject) {
  const reason = refuseReason(process.env, dockerEndpoint());
  if (reason) stop(`Từ chối kiểm thử: ${reason} Kiểm thử chỉ chạy trên máy dev.`);
  compose(['up', '-d', '--wait', '--quiet-pull']);

  const server = `postgres://rider:rider_dev@127.0.0.1:${process.env.DB_PORT || 5442}`;
  const databaseUrl = `${server}/${DATABASE}`;
  const redisUrl = `redis://127.0.0.1:${process.env.REDIS_PORT || 6389}/${REDIS_DB}`;
  const patient = { max: 1, idleTimeoutMillis: 0, statement_timeout: 0, query_timeout: 600_000 };

  // Giữ khóa suốt lượt chạy: hai cửa sổ cùng chạy `pnpm test` thì lượt sau chờ, không xóa dữ liệu của lượt trước.
  const admin = createDb({ connectionString: `${server}/postgres`, ...patient });
  const { rows: [lock] } = await sql<{ free: boolean }>`SELECT pg_try_advisory_lock(${LOCK}) AS free`.execute(admin);
  if (!lock?.free) {
    console.log('Đang có lượt kiểm thử khác, chờ tới lượt...');
    await sql`SELECT pg_advisory_lock(${LOCK})`.execute(admin);
  }
  await sql.raw(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`).execute(admin);
  await sql.raw(`CREATE DATABASE ${DATABASE}`).execute(admin);
  const db = createDb({ connectionString: databaseUrl, ...patient });
  await sql.raw(readSql('db/migrations/')).execute(db);
  await sql.raw(`BEGIN;\n${readSql('db/seed/')}\nCOMMIT;`).execute(db);
  await db.destroy();

  const redis = new Redis(redisUrl);
  await redis.flushdb();
  await redis.quit();

  project.provide('databaseUrl', databaseUrl);
  project.provide('redisUrl', redisUrl);
  return () => admin.destroy();
}
