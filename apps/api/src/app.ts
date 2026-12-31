import { randomUUID } from 'node:crypto';
import { Module, type DynamicModule, type OnApplicationShutdown } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { Redis } from 'ioredis';
import { AccessGuard } from './access/access.guard.ts';
import { ActorService } from './access/actor.ts';
import { PlaceController, PlaceService } from './catalog/place.controller.ts';
import { Clock } from './clock.ts';
import { CONFIG, type Config } from './config.ts';
import { Cipher } from './crypto.ts';
// eslint-disable-next-line no-restricted-syntax -- nơi duy nhất gọi openDatabase
import { Database, openDatabase } from './database.ts';
import { DeadlineService, WorkerRedis } from './deadline.service.ts';
import { ResponseInterceptor } from './endpoint.ts';
import { ErrorFilter } from './errors.ts';
import { DiskStorage, FileStore } from './files.ts';
import { HealthController } from './health.controller.ts';
import { Journal } from './journal.ts';
import { AppLogger } from './logger.ts';
import { DocumentController, DocumentService } from './partner/document.controller.ts';
import { RateLimitGuard } from './rate-limit.guard.ts';
import { openRedis } from './redis.ts';
import { requestContext } from './request-context.ts';

@Module({})
export class AppModule implements OnApplicationShutdown {
  constructor(private readonly db: Database, private readonly redis: Redis, private readonly workerRedis: WorkerRedis) {}

  static register(config: Config, logger: AppLogger): DynamicModule {
    return {
      module: AppModule,
      controllers: [HealthController, PlaceController, DocumentController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: AppLogger, useValue: logger },
        { provide: Database, useFactory: () => openDatabase(config, logger) },
        { provide: Redis, useFactory: () => openRedis(config.REDIS_URL, 'api', logger) },
        // Worker chờ việc bằng lệnh treo tới vài giây, nên được im lặng lâu hơn; BullMQ đòi maxRetriesPerRequest là null.
        { provide: WorkerRedis, useFactory: () => openRedis(config.REDIS_URL, 'api-worker', logger, { maxRetriesPerRequest: null, socketTimeout: 30_000, enableOfflineQueue: true }) },
        { provide: Cipher, useValue: new Cipher(config) },
        { provide: FileStore, useFactory: (cipher: Cipher) => new FileStore(new DiskStorage(config.FILE_DIR), cipher), inject: [Cipher] },
        Clock, Journal, DeadlineService, ActorService, PlaceService, DocumentService,
        // Hai guard chạy theo đúng thứ tự này.
        { provide: APP_GUARD, useClass: RateLimitGuard },
        { provide: APP_GUARD, useClass: AccessGuard },
        { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
        { provide: APP_FILTER, useClass: ErrorFilter },
      ],
    };
  }

  async onApplicationShutdown() {
    this.redis.disconnect();
    this.workerRedis.disconnect();
    await this.db.destroy();
  }
}

/** Mỗi yêu cầu một mã và một dòng nhật ký. Chỉ ghi mẫu đường dẫn: đường dẫn thật có thể chứa token của link chia sẻ. */
function trackRequest(logger: AppLogger) {
  return (request: Request, response: Response, next: NextFunction) => {
    const requestId = randomUUID();
    const startedAt = performance.now();
    response.setHeader('x-request-id', requestId);
    response.setHeader('cache-control', 'no-store');
    // eslint-disable-next-line no-restricted-syntax -- nơi mở đầu mỗi yêu cầu
    requestContext.run({ requestId }, () => {
      // eslint-disable-next-line no-restricted-syntax -- chỉ để dòng nhật ký có mã yêu cầu
      response.on('close', () => requestContext.run({ requestId }, () => {
        const { route } = request as { route?: { path?: string } };
        logger.log('Yêu cầu', {
          method: request.method,
          route: route?.path ?? '(không có)',
          status: response.statusCode,
          ms: Math.round(performance.now() - startedAt),
        });
      }));
      next();
    });
  };
}

/** Phần HTTP chung, tách ra để kiểm thử dùng đúng như bản thật. Thứ tự có ý nghĩa: mã yêu cầu phải có trước mọi lỗi. */
export function setUpHttp(app: NestExpressApplication, config: Config, logger: AppLogger): void {
  app.set('trust proxy', config.TRUSTED_PROXIES);
  app.use(trackRequest(logger));
  app.use(helmet());
  app.enableCors({ origin: config.CORS_ORIGINS, exposedHeaders: ['x-request-id', 'retry-after'], maxAge: 600 });
  app.useBodyParser('json', { limit: '100kb' });
}

export const NEST_OPTIONS = { bodyParser: false, routeConflictPolicy: { duplicate: 'error' } } as const;

export async function createApp(config: Config, logger = new AppLogger(config.LOG_LEVEL)): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config, logger), { ...NEST_OPTIONS, logger });
  setUpHttp(app, config, logger);
  app.enableShutdownHooks();
  return app;
}
