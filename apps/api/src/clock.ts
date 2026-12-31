import { Injectable } from '@nestjs/common';

/**
 * Nơi duy nhất trong apps/api được hỏi "bây giờ là mấy giờ", để kiểm thử tua giờ được. ESLint chặn new Date(), Date.now().
 *
 * now(), current_date của PostgreSQL KHÔNG đi theo đồng hồ này. Trong câu SQL phải truyền giờ vào:
 * `WHERE expires_at > ${clock.now()}`. Cột thời gian cũng ghi bằng clock.now(). ESLint chặn hai từ đó trong sql`...`.
 */
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}
