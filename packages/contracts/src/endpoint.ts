import type * as z from 'zod';
import type { ErrorCode } from './errors.ts';

type Shape = z.ZodObject;

export interface Endpoint<
  Params extends Shape | undefined = Shape | undefined,
  Query extends Shape | undefined = Shape | undefined,
  Body extends Shape | undefined = Shape | undefined,
  Response extends z.ZodType = z.ZodType,
> {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Tham số viết trong ngoặc nhọn: /v1/provinces/{provinceCode}/places */
  path: `/${string}`;
  summary: string;
  params?: Params;
  query?: Query;
  body?: Body;
  response: Response;
  /** Lỗi riêng của API này. INTERNAL, UNAVAILABLE, RATE_LIMITED có ở mọi nơi nên không ghi. */
  errors: readonly ErrorCode[];
}

export function endpoint<
  Response extends z.ZodType,
  Params extends Shape | undefined = undefined,
  Query extends Shape | undefined = undefined,
  Body extends Shape | undefined = undefined,
>(definition: Endpoint<Params, Query, Body, Response>): Endpoint<Params, Query, Body, Response> {
  return definition;
}

type Part<Name extends string, Schema, Side extends 'input' | 'output'> = Schema extends Shape
  ? Record<Name, Side extends 'input' ? z.input<Schema> : z.output<Schema>>
  : unknown;
type Parts<E, Side extends 'input' | 'output'> = E extends Endpoint<infer P, infer Q, infer B>
  ? Part<'params', P, Side> & Part<'query', Q, Side> & Part<'body', B, Side>
  : never;

/** Dữ liệu nơi gọi phải đưa vào. */
export type RequestOf<E extends Endpoint> = Parts<E, 'input'>;
/** Dữ liệu máy chủ nhận được, đã kiểm và điền giá trị mặc định. */
export type InputOf<E extends Endpoint> = Parts<E, 'output'>;
export type ResponseOf<E extends Endpoint> = z.output<E['response']>;
