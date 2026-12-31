import type { accessReason, ErrorCode } from '@rider-trip/contracts';
import type { DB } from '@rider-trip/db';
import type { Transaction } from 'kysely';
import type * as z from 'zod';
import type { Database } from '../database.ts';
import { ApiException } from '../errors.ts';
import type { Journal } from '../journal.ts';
import { requestContext } from '../request-context.ts';
import type { Actor, Grant } from './actor.ts';

export type AccessReason = z.infer<typeof accessReason>;

/** Những gì cần biết về một bản ghi để quyết định ai được mở. */
export interface RecordFacts {
  provinceId: string;
  /** Đối tác đứng sau bản ghi, để xét nhân viên có người nhà là đối tác. */
  partnerId: string;
  isOwn: boolean;
}

/** Luật của một loại dữ liệu trong `data_resource`. Điều kiện nào chưa có luật thì không cho qua. */
export interface ResourceRule {
  facts(trx: Transaction<DB>, recordId: string, actor: Actor): Promise<RecordFacts | undefined>;
  /** Điều kiện `open_case`: đang có vụ cho phép vai trò này mở bản ghi với lý do này không. */
  hasOpenCase?(role: string, reason: AccessReason): boolean;
}

/** Các luật ở đầu db/migrations/0002_quyen.sql. Trả về lỗi, hoặc cho qua kèm việc lần mở này có phải ghi lại không. */
export function decide(
  { grants, facts, hasConflict, reason, rule }:
  { grants: Grant[]; facts: RecordFacts; hasConflict: boolean; reason: AccessReason | undefined; rule: Pick<ResourceRule, 'hasOpenCase'> },
): { refuse: ErrorCode } | { log: AccessReason | null } {
  const refusals = new Set<ErrorCode>();
  let log: AccessReason | undefined;
  for (const { role, condition, needsReason, provinceId } of grants) {
    // Văn phòng luôn trong tỉnh được gán, kể cả khi điều kiện là open_case. Vai trò khác có ghi tỉnh thì cũng chỉ trong tỉnh đó.
    const provinceBound = role === 'office' || condition === 'province' || provinceId !== null;
    if (provinceBound && provinceId !== facts.provinceId) continue;

    if (condition === 'own') {
      if (facts.isOwn) return { log: null };
      continue;
    }
    if (hasConflict) {
      refusals.add('STAFF_CONFLICT');
      continue;
    }
    const mustGiveReason = condition === 'open_case' || (needsReason && (condition === 'province' || condition === 'all'));
    if (!mustGiveReason) {
      if (condition === 'all' || condition === 'province') return { log: null };
      continue; // related_trip: chưa có loại dữ liệu nào cần, viết luật khi có.
    }
    // Từ điển dữ liệu: periodic_check chỉ dành cho chủ dự án.
    if (!reason || (reason === 'periodic_check' && role !== 'owner')) refusals.add('REASON_REQUIRED');
    else if (condition === 'open_case' && !rule.hasOpenCase?.(role, reason)) refusals.add('FORBIDDEN');
    else log = reason;
  }
  if (log) return { log };
  // Không quyền nào chạm tới bản ghi này thì báo như không có, để không lộ là có hồ sơ.
  const refuse = (['REASON_REQUIRED', 'STAFF_CONFLICT', 'FORBIDDEN'] as const).find((code) => refusals.has(code));
  return { refuse: refuse ?? 'NOT_FOUND' };
}

/** Quyền của yêu cầu đang chạy. Lấy bằng `@CurrentAccess()`. */
export class Access {
  /** Còn false khi trả lời thì yêu cầu bị chặn (xem endpoint.ts). */
  checked = false;

  constructor(
    readonly actor: Actor,
    private readonly resource: string,
    private readonly rule: ResourceRule,
    private readonly db: Database,
    private readonly journal: Journal,
  ) {}

  /**
   * Cách duy nhất để API cần quyền chạm vào cơ sở dữ liệu: kiểm quyền trên đúng bản ghi, ghi access_log nếu là
   * dữ liệu phải có lý do, rồi mới chạy `work`. Tất cả trong một giao dịch: hỏng ở đâu thì không ghi và không trả gì.
   */
  withRecord<Result>(
    recordId: string,
    reason: AccessReason | undefined,
    work: (trx: Transaction<DB>, facts: RecordFacts) => Promise<Result>,
  ): Promise<Result> {
    const context = requestContext.getStore();
    if (!context) throw new Error('Access chỉ dùng trong một yêu cầu HTTP');
    return requestContext.run({ ...context, access: 'allowed' }, () => this.db.transaction().execute(async (trx) => {
      const facts = await this.rule.facts(trx, recordId, this.actor);
      if (!facts) throw new ApiException('NOT_FOUND');
      const decision = decide({
        grants: this.actor.grants, facts, reason, rule: this.rule, hasConflict: await this.hasConflict(trx, facts.partnerId),
      });
      if ('refuse' in decision) throw new ApiException(decision.refuse);
      if (decision.log) {
        await this.journal.access(trx, {
          account_id: this.actor.accountId, resource: this.resource, record_id: recordId, reason: decision.log,
        });
      }
      this.checked = true;
      return work(trx, facts);
    }));
  }

  private async hasConflict(trx: Transaction<DB>, partnerId: string): Promise<boolean> {
    if (!this.actor.staffId) return false;
    const row = await trx.selectFrom('staff_conflict').select('partner_id')
      .where('staff_id', '=', this.actor.staffId).where('partner_id', '=', partnerId).executeTakeFirst();
    return row !== undefined;
  }
}
