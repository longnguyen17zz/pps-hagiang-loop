import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Clock } from '../clock.ts';
import { Database } from '../database.ts';

/** Một dòng của role_permission, kèm tỉnh ghi ở account_role. */
export interface Grant {
  role: string;
  condition: 'own' | 'related_trip' | 'province' | 'open_case' | 'all';
  needsReason: boolean;
  provinceId: string | null;
}

export interface Actor {
  accountId: string;
  staffId: string | null;
  /** Chỉ các quyền ứng với việc API này làm. */
  grants: Grant[];
}

/** Giá trị lưu ở device.session_hash. Token là 32 byte ngẫu nhiên nên băm thường là đủ, không dò ngược được. */
export const hashSessionToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class ActorService {
  constructor(private readonly db: Database, private readonly clock: Clock) {}

  /** Ai đang gọi và có quyền `permission` theo những vai trò nào. Đọc lại mỗi lần gọi: khóa tài khoản, thu hồi vai trò có tác dụng ngay. */
  async find(authorization: string | undefined, permission: string): Promise<Actor | undefined> {
    const token = /^Bearer ([\w-]{43})$/.exec(authorization ?? '')?.[1];
    if (!token) return undefined;
    // account.locked_until chỉ chặn đăng nhập mới, không cắt phiên đang có: kẻ gõ sai mật khẩu 5 lần không đuổi được chủ tài khoản ra.
    const session = await this.db.selectFrom('device')
      .innerJoin('account', 'account.id', 'device.account_id')
      .leftJoin('staff', (join) => join.onRef('staff.account_id', '=', 'account.id').on('staff.status', '=', 'working'))
      .select(['account.id as accountId', 'staff.id as staffId'])
      .where('device.session_hash', '=', hashSessionToken(token))
      .where('device.expires_at', '>', this.clock.now())
      .where('device.revoked_at', 'is', null)
      .where('account.status', '=', 'active')
      .executeTakeFirst();
    if (!session) return undefined;

    const grants = await this.db.selectFrom('account_role')
      .innerJoin('role_permission', 'role_permission.role_code', 'account_role.role_code')
      .innerJoin('permission', 'permission.code', 'role_permission.permission_code')
      .select(['account_role.role_code as role', 'condition', 'needs_reason as needsReason', 'province_id as provinceId'])
      .where('account_id', '=', session.accountId)
      .where('account_role.revoked_at', 'is', null)
      .where('permission.code', '=', permission)
      .execute() as Grant[];
    // Không còn là nhân viên thì vai trò văn phòng hết tác dụng, dù chưa ai kịp thu hồi.
    return { ...session, grants: session.staffId ? grants : grants.filter(({ role }) => role !== 'office') };
  }
}
