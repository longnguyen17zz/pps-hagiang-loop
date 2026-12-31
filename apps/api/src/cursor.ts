import type * as z from 'zod';
import { ApiException } from './errors.ts';

/** Con trỏ trang: vị trí của dòng cuối, viết gọn cho vào đường dẫn. Không chứa gì bí mật. */
export const encodeCursor = (position: unknown[]) => Buffer.from(JSON.stringify(position)).toString('base64url');

export function decodeCursor<Position>(cursor: string, schema: z.ZodType<Position>): Position {
  try {
    return schema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')));
  } catch {
    throw new ApiException('INVALID_INPUT', { fields: [{ path: 'cursor', rule: 'invalid_format' }] });
  }
}
