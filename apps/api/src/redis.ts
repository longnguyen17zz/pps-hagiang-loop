import { Redis, type RedisOptions } from 'ioredis';
import type { AppLogger } from './logger.ts';

/**
 * Kết nối Redis không bao giờ làm API treo: chưa nối được thì lệnh báo lỗi ngay, đang nối mà Redis im lặng quá 1 giây
 * thì cắt rồi tự nối lại. Nơi gọi luôn phải có cách chạy khi Redis hỏng, vì dữ liệu thật nằm ở PostgreSQL.
 */
export function openRedis(url: string, name: string, logger: AppLogger, options: RedisOptions = {}): Redis {
  const redis = new Redis(url, {
    connectionName: name,
    connectTimeout: 2_000,
    socketTimeout: 1_000,
    maxRetriesPerRequest: 0,
    enableOfflineQueue: false,
    autoResendUnfulfilledCommands: false,
    retryStrategy: (times) => Math.min(times * 200, 5_000),
    ...options,
  });
  // Mỗi lần thử nối lại hỏng là một sự kiện 'error'. Chỉ ghi lúc mất và lúc có lại, không ghi từng lần thử.
  let lost = false;
  const onLost = (error?: Error) => {
    if (lost) return;
    lost = true;
    logger.warn('Mất Redis, API vẫn chạy và tự nối lại', { connection: name, ...(error && { error }) });
  };
  redis.on('error', onLost);
  redis.on('close', () => {
    if (redis.status !== 'end') onLost();
  });
  redis.on('ready', () => {
    if (lost) logger.log('Đã nối lại Redis', { connection: name });
    lost = false;
  });
  return redis;
}
