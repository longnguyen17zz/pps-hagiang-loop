import { createDb, type DB } from '@rider-trip/db';
import { Kysely, type KyselyPlugin, type PluginTransformQueryArgs, type PluginTransformResultArgs } from 'kysely';
import type { Config } from './config.ts';
import type { AppLogger } from './logger.ts';
import { requestContext } from './request-context.ts';

/** Tiêm bằng tên lớp này. Là chính `Kysely<DB>` do `createDb` tạo. */
export abstract class Database extends Kysely<DB> {}

/** Service quên gọi `access.withRecord` thì câu truy vấn đầu tiên báo lỗi, không đọc hay ghi được gì. */
class AccessGate implements KyselyPlugin {
  transformQuery({ node }: PluginTransformQueryArgs) {
    if (requestContext.getStore()?.access === 'unchecked') {
      throw new Error('API này cần quyền nhưng service truy vấn trước khi kiểm quyền trên bản ghi. Dùng access.withRecord().');
    }
    return node;
  }
  transformResult({ result }: PluginTransformResultArgs) {
    return Promise.resolve(result);
  }
}

export function openDatabase({ DATABASE_URL }: Pick<Config, 'DATABASE_URL'>, logger: AppLogger): Database {
  return createDb({ connectionString: DATABASE_URL }, (message) => logger.warn(message)).withPlugin(new AccessGate());
}
