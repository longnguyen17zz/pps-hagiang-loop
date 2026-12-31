import { Controller } from '@nestjs/common';
import { api, type ResponseOf } from '@rider-trip/contracts';
import { Redis } from 'ioredis';
import { sql } from 'kysely';
import { Public } from './access/access.guard.ts';
import { Database } from './database.ts';
import { Route } from './endpoint.ts';
import { ApiException } from './errors.ts';

const DATABASE_PATIENCE_MS = 2_000;

@Controller()
export class HealthController {
  constructor(private readonly db: Database, private readonly redis: Redis) {}

  @Route(api.health)
  @Public()
  async health(): Promise<ResponseOf<typeof api.health>> {
    let timer: NodeJS.Timeout | undefined;
    const tooSlow = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('PostgreSQL trả lời quá chậm')), DATABASE_PATIENCE_MS);
    });
    const [database, redis] = await Promise.allSettled([
      Promise.race([sql`SELECT 1`.execute(this.db), tooSlow]).finally(() => clearTimeout(timer)),
      this.redis.ping(),
    ]);
    if (database.status === 'rejected') throw new ApiException('UNAVAILABLE', { cause: database.reason });
    return redis.status === 'fulfilled' ? { status: 'ok', redis: 'up' } : { status: 'degraded', redis: 'down' };
  }
}
