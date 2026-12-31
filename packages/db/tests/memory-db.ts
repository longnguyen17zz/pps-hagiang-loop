import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { createDb } from '../src/index.ts';

const repo = new URL('../../../', import.meta.url);

function readSql(folder: string): string {
  const dir = new URL(folder, repo);
  return readdirSync(dir).filter((name) => name.endsWith('.sql')).sort().map((name) => readFileSync(new URL(name, dir), 'utf8')).join('\n');
}

/** PostgreSQL trong bộ nhớ, đủ migration và dữ liệu giả, nối qua đúng `createDb` mà ứng dụng dùng. Không cần Docker. */
export async function startMemoryDb() {
  const lite = await PGlite.create({ extensions: { postgis } });
  await lite.exec(readSql('db/migrations/'));
  await lite.exec(`BEGIN;\n${readSql('db/seed/')}\nCOMMIT;`);
  const listen = async (port: number) => {
    const started = new PGLiteSocketServer({ db: lite, port, maxConnections: 5 });
    await started.start();
    return started;
  };
  let server = await listen(0);
  const [host, port] = server.getServerConn().split(':');
  const db = createDb({ host, port: Number(port), user: 'postgres', database: 'postgres', max: 1 });
  return {
    db,
    port: Number(port),
    /** Ngắt mọi kết nối rồi mở lại đúng cổng cũ, như khi PostgreSQL khởi động lại. */
    async restart() {
      await server.stop();
      server = await listen(Number(port));
    },
    async stop() {
      await db.destroy();
      await server.stop();
      await lite.close();
    },
  };
}
