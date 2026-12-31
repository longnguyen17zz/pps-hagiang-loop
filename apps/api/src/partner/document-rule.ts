import type { ResourceRule } from '../access/access.ts';

/** Giấy tờ, thông tin cá nhân đối tác (BA mục 10.3). */
export const documentRule: ResourceRule = {
  async facts(trx, documentId, { accountId }) {
    // Giấy ghi thẳng đối tác, hoặc ghi xe, tài xế; xe và tài xế cho biết đối tác.
    const row = await trx.selectFrom('partner_document as document')
      .leftJoin('vehicle', 'vehicle.id', 'document.vehicle_id')
      .leftJoin('driver', 'driver.id', 'document.driver_id')
      .innerJoin('partner', (join) => join.on((eb) =>
        eb('partner.id', '=', eb.fn.coalesce('document.partner_id', 'vehicle.partner_id', 'driver.partner_id'))))
      // Giấy tờ có căn cước của chủ hồ sơ, nên người phụ giúp không mở được.
      .leftJoin('partner_member as owner', (join) => join
        .onRef('owner.partner_id', '=', 'partner.id').on('owner.account_id', '=', accountId).on('owner.member_role', '=', 'owner'))
      .select(['partner.id as partnerId', 'partner.province_id as provinceId', 'owner.account_id as ownerId'])
      .where('document.id', '=', documentId)
      .executeTakeFirst();
    return row && { provinceId: row.provinceId, partnerId: row.partnerId, isOwn: row.ownerId !== null };
  },

  // Chủ dự án kiểm tra định kỳ thì không cần vụ. Xét theo khiếu nại, theo yêu cầu dữ liệu riêng: thêm khi làm hai phần đó.
  hasOpenCase: (role, reason) => role === 'owner' && reason === 'periodic_check',
};
