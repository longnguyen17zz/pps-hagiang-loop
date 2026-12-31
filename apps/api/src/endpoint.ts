import {
  applyDecorators, createParamDecorator, HttpCode, Injectable, RequestMapping, RequestMethod, SetMetadata,
  type CallHandler, type ExecutionContext, type NestInterceptor,
} from '@nestjs/common';
import type { Endpoint } from '@rider-trip/contracts';
import type { Request } from 'express';
import { map, type Observable } from 'rxjs';
import { accessOf } from './access/access.guard.ts';
import { invalidInput } from './errors.ts';

const ENDPOINT_KEY = 'rider-trip:endpoint';

export const endpointOf = (handler: object) => Reflect.getMetadata(ENDPOINT_KEY, handler) as Endpoint | undefined;

/** Nối một hàm của controller với hợp đồng: đường dẫn và cách gọi lấy từ đó, không viết lại. Đi kèm @Public() hoặc @RequirePermission(). */
export const Route = (endpoint: Endpoint) => applyDecorators(
  RequestMapping({ method: RequestMethod[endpoint.method], path: endpoint.path.replace(/\{(\w+)\}/g, ':$1') }),
  HttpCode(200),
  SetMetadata(ENDPOINT_KEY, endpoint),
);

/** Dữ liệu gửi lên, đã kiểm theo hợp đồng. Sai thì trả INVALID_INPUT kèm tên ô. */
export const Input = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const endpoint = endpointOf(context.getHandler());
  if (!endpoint) throw new Error('@Input() chỉ dùng cùng @Route()');
  const request = context.switchToHttp().getRequest<Request>();
  return Object.fromEntries((['params', 'query', 'body'] as const).flatMap((part) => {
    const schema = endpoint[part];
    if (!schema) return [];
    const result = schema.safeParse(request[part] ?? {});
    if (!result.success) throw invalidInput(result.error);
    return [[part, result.data]];
  }));
});

/**
 * Chặn cuối trước khi trả lời: API cần quyền mà chưa kiểm trên bản ghi nào thì không trả gì,
 * và chỉ những trường có trong hợp đồng mới được ra ngoài.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map((data: unknown) => {
      const access = accessOf(context);
      if (access && !access.checked) throw new Error('API này cần quyền nhưng service chưa kiểm quyền trên bản ghi nào');
      const endpoint = endpointOf(context.getHandler());
      if (!endpoint) throw new Error('API phải khai bằng @Route() để có hợp đồng');
      return endpoint.response.parse(data);
    }));
  }
}
