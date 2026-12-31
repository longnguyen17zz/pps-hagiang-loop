import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Redis } from 'ioredis';
import { Clock } from './clock.ts';
import { CONFIG, type Config } from './config.ts';
import { ApiException } from './errors.ts';

const WINDOW_MS = 60_000;

/**
 * Giới hạn số lần gọi mỗi phút theo địa chỉ mạng.
 * Redis hỏng thì CHO QUA, không chặn: thà bỏ giới hạn một lúc còn hơn chặn người đang bấm SOS.
 * API gửi SOS (việc 7.3) PHẢI được miễn hẳn giới hạn này: nhiều khách chung một địa chỉ mạng (wifi quán, mạng di động),
 * một người gọi nhiều là cả nhóm bị chặn. Lúc làm API đó, thêm đánh dấu miễn đọc bằng Reflector ở đầu `canActivate`,
 * kèm kiểm thử vượt giới hạn mà SOS vẫn vào.
 * Đăng nhập (việc 4.1) vì vậy không được dựa vào đây để chống dò mật khẩu, phải dùng account.failed_logins trong PostgreSQL.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly redis: Redis,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const window = Math.floor(this.clock.now().getTime() / WINDOW_MS);
    const key = `rate:${http.getRequest<Request>().ip}:${window}`;
    const count = await this.increase(key);
    if (count !== undefined && count > this.config.RATE_LIMIT_PER_MINUTE) {
      http.getResponse<Response>().setHeader('retry-after', WINDOW_MS / 1000);
      throw new ApiException('RATE_LIMITED');
    }
    return true;
  }

  private async increase(key: string): Promise<number | undefined> {
    if (this.redis.status !== 'ready') return undefined;
    try {
      const replies = await this.redis.multi().incr(key).pexpire(key, WINDOW_MS * 2).exec();
      const count = replies?.[0]?.[1];
      return typeof count === 'number' ? count : undefined;
    } catch {
      return undefined; // openRedis đã ghi nhật ký lúc mất kết nối.
    }
  }
}
