import type { LoggerService } from '@nestjs/common';
import pino, { type DestinationStream, type Logger } from 'pino';
import type { Config } from './config.ts';
import { mask } from './mask.ts';
import { requestContext } from './request-context.ts';

type Level = 'debug' | 'info' | 'warn' | 'error';

/**
 * Nhật ký chạy của máy chủ, mỗi dòng một JSON. Luôn kèm mã yêu cầu và luôn đi qua `mask`.
 * Dữ liệu để ở tham số thứ hai, không ghép vào câu chữ: `logger.warn('Mở giấy tờ lỗi', { documentId, error })`.
 */
export class AppLogger implements LoggerService {
  private readonly pino: Logger;

  constructor(level: Config['LOG_LEVEL'], destination?: DestinationStream) {
    const options = {
      level,
      base: null,
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: (label: string) => ({ level: label }) },
    };
    this.pino = destination ? pino(options, destination) : pino(options);
  }

  debug(message: unknown, ...details: unknown[]) { this.write('debug', message, details); }
  log(message: unknown, ...details: unknown[]) { this.write('info', message, details); }
  warn(message: unknown, ...details: unknown[]) { this.write('warn', message, details); }
  error(message: unknown, ...details: unknown[]) { this.write('error', message, details); }

  /** NestJS gọi cùng các hàm này nhưng đưa tên lớp dạng chữ ở cuối, đôi khi đưa thẳng Error ở đầu. */
  private write(level: Level, message: unknown, details: unknown[]) {
    const data = [message, ...details].filter((item) => typeof item === 'object' && item !== null)
      .map((item) => (item instanceof Error ? { error: item } : item));
    const requestId = requestContext.getStore()?.requestId;
    this.pino[level](
      { ...(mask(Object.assign({}, ...data)) as object), ...(requestId && { requestId }) },
      typeof message === 'string' ? (mask(message) as string) : 'Lỗi',
    );
  }
}
