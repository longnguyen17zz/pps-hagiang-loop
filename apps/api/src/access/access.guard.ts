import { createParamDecorator, Injectable, SetMetadata, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Database } from '../database.ts';
import { ApiException } from '../errors.ts';
import { Journal } from '../journal.ts';
import { AppLogger } from '../logger.ts';
import { requestContext } from '../request-context.ts';
import { Access } from './access.ts';
import { ActorService } from './actor.ts';
import { resourceOf, RESOURCE_RULES, type PermissionCode } from './rules.ts';

export const ACCESS_KEY = 'rider-trip:access';

/** Ai cũng gọi được, kể cả chưa đăng nhập. */
export const Public = () => SetMetadata(ACCESS_KEY, 'public');
/** Phải đăng nhập và có quyền này. Service phải gọi `access.withRecord()` để kiểm tiếp trên từng bản ghi. */
export const RequirePermission = (permission: PermissionCode) => SetMetadata(ACCESS_KEY, permission);

type AccessRequest = Request & { access?: Access };
export const accessOf = (context: ExecutionContext) => context.switchToHttp().getRequest<AccessRequest>().access;

export const CurrentAccess = createParamDecorator((_: unknown, context: ExecutionContext): Access => {
  const access = accessOf(context);
  if (!access) throw new Error('@CurrentAccess() chỉ dùng cùng @RequirePermission()');
  return access;
});

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly actors: ActorService,
    private readonly db: Database,
    private readonly journal: Journal,
    private readonly logger: AppLogger,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Chỉ đọc ở hàm, không đọc ở lớp: mỗi API phải tự khai.
    const declared = this.reflector.get<PermissionCode | 'public' | undefined>(ACCESS_KEY, context.getHandler());
    if (declared === 'public') return true;
    if (!declared) {
      this.logger.error('API chưa khai quyền nên bị chặn. Thêm @Public() hoặc @RequirePermission()', {
        handler: `${context.getClass().name}.${context.getHandler().name}`,
      });
      throw new ApiException('FORBIDDEN');
    }

    const request = context.switchToHttp().getRequest<AccessRequest>();
    const actor = await this.actors.find(request.headers.authorization, declared);
    if (!actor) throw new ApiException('UNAUTHENTICATED');
    if (actor.grants.length === 0) throw new ApiException('FORBIDDEN');

    const resource = resourceOf(declared);
    request.access = new Access(actor, resource, RESOURCE_RULES[resource], this.db, this.journal);
    // Từ đây mọi truy vấn bị chặn cho tới khi vào withRecord.
    const store = requestContext.getStore();
    if (!store) throw new Error('Thiếu requestContext, xem app.ts');
    store.access = 'unchecked';
    return true;
  }
}
