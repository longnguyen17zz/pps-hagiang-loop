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
  /** Đối tác đứng sau bản ghi, để xét người mở có phải người của đối tác hay người nhà không. */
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
    // related_trip là quyền của chính người trong chuyến (khách, đối tác), không phải việc nội bộ, nên cũng như own: không xét vướng người nhà.
    // Chưa có loại dữ liệu nào cần, viết luật khi có. Điều kiện lạ thêm vào bảng quyền sau này cũng dừng ở đây.
    if (condition !== 'province' && condition !== 'open_case' && condition !== 'all') continue;
    // Từ đây là mở theo tỉnh, theo vụ hoặc mọi hồ sơ: người nội bộ không tự xử lý hồ sơ của mình hay của người nhà.
    // Khách và đối tác thì không xét: quyền `all` của họ là xem thứ ai cũng xem được, ví dụ trang công khai của chính mình.
    if (hasConflict && role !== 'customer' && role !== 'partner') {
      refusals.add('STAFF_CONFLICT');
      continue;
    }
    const mustGiveReason = condition === 'open_case' || needsReason;
    if (!mustGiveReason) return { log: null };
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
  private opened = 0;
  private committed = 0;

  constructor(
    readonly actor: Actor,
    private readonly resource: string,
    private readonly rule: ResourceRule,
    private readonly db: Database,
    private readonly journal: Journal,
  ) {}

  /**
   * Còn false khi trả lời thì yêu cầu bị chặn (xem endpoint.ts). Mọi lần đã chạm vào bản ghi đều phải ghi xong:
   * chỉ một lần hỏng hay còn dở thì có thể service đang cầm dữ liệu mà access_log không có dòng nào.
   */
  get checked(): boolean {
    return this.opened > 0 && this.opened === this.committed;
  }

  /**
   * Cách duy nhất để API cần quyền chạm vào cơ sở dữ liệu: kiểm quyền trên đúng bản ghi, ghi access_log nếu là
   * dữ liệu phải có lý do, rồi mới chạy `work`. Tất cả trong một giao dịch: hỏng ở đâu thì không ghi và không trả gì.
   *
   * CHƯA CÓ, phải thiết kế ở API đầu tiên cần tới, không tự lách bằng cách khác:
   *  - tạo mới: chưa có bản ghi nào để xét quyền;
   *  - danh sách: lọc theo tỉnh, theo của mình ngay trong câu truy vấn, và ghi nhật ký cho nhiều bản ghi;
   *  - access_log.case_id: mở vì vụ nào.
   */
  async withRecord<Result>(
    recordId: string,
    reason: AccessReason | undefined,
    work: (trx: Transaction<DB>, facts: RecordFacts) => Promise<Result>,
  ): Promise<Result> {
    const context = requestContext.getStore();
    if (!context) throw new Error('Access chỉ dùng trong một yêu cầu HTTP');
    const transact = async (trx: Transaction<DB>) => {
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
      this.opened++;
      return work(trx, facts);
    };
    // Cổng chỉ mở cho đúng lúc mượn kết nối của giao dịch này. Bên trong đóng lại ngay, nên `this.db` ở đó vẫn bị chặn.
    /* eslint-disable no-restricted-syntax -- chính là cổng kiểm quyền */
    const result = await requestContext.run({ ...context, trxOnly: false }, () =>
      this.db.transaction().execute((trx) => requestContext.run({ ...context, trxOnly: true }, () => transact(trx))));
    /* eslint-enable no-restricted-syntax */
    this.committed++;
    return result;
  }

  private async hasConflict(trx: Transaction<DB>, partnerId: string): Promise<boolean> {
    const { accountId, staffId } = this.actor;
    // Chính mình là người của đối tác đó, kể cả chỉ là người phụ giúp, hoặc đã khai có người nhà là đối tác đó.
    const row = await trx.selectFrom('partner_member').select('partner_id')
      .where('account_id', '=', accountId).where('partner_id', '=', partnerId)
      .unionAll(trx.selectFrom('staff_conflict').select('partner_id').where('staff_id', '=', staffId).where('partner_id', '=', partnerId))
      .executeTakeFirst();
    return row !== undefined;
  }
}
