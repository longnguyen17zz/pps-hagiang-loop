import { openAsBlob } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { inject } from 'vitest';
import { createDb } from '../src/index.ts';

/** PostgreSQL trong bộ nhớ, đủ migration và dữ liệu giả, nối qua đúng `createDb` mà ứng dụng dùng. Không cần Docker. Mỗi lần gọi là một bản sao riêng. */
export async function startMemoryDb() {
  const lite = await PGlite.create({ extensions: { postgis }, loadDataDir: await openAsBlob(inject('memoryDbFile')) });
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
