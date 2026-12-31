import * as z from 'zod';
import { endpoint } from './endpoint.ts';
import { dateOnly, dateTime, id, language, page, pageQuery } from './values.ts';

const place = z.object({
  id,
  name: z.string(),
  description: z.string().nullable(),
  kind: z.enum(['viewpoint', 'market', 'village', 'museum', 'town', 'rest_stop']),
  priority: z.enum(['must', 'worth', 'if_time']),
  stayMinutes: z.int(),
  location: z.object({ lat: z.number(), lng: z.number() }),
  /** Ảnh đã rõ quyền dùng. `creator` phải hiện dưới ảnh. */
  photo: z.object({ mediaId: id, creator: z.string() }).nullable(),
});

export const accessReason = z.enum([
  'review_partner', 'contact_partner', 'document_expiry', 'deposit_check',
  'complaint', 'incident', 'data_request', 'periodic_check',
]);

/** Toàn bộ API. Thêm API là thêm ở đây trước, rồi chạy `pnpm api:openapi`. */
export const api = {
  health: endpoint({
    method: 'GET',
    path: '/health',
    summary: 'Tình trạng máy chủ. Cơ sở dữ liệu hỏng thì báo lỗi UNAVAILABLE; chỉ Redis hỏng thì vẫn chạy, báo degraded.',
    response: z.object({ status: z.enum(['ok', 'degraded']), redis: z.enum(['up', 'down']) }),
    errors: [],
  }),

  listPlaces: endpoint({
    method: 'GET',
    path: '/v1/provinces/{provinceCode}/places',
    summary: 'Điểm đến của một tỉnh, nên đi xếp trước. Chưa có bản dịch thì trả tiếng Anh, rồi tiếng Việt, rồi tên gốc. Khách xem tiếng Việt thì tên lùi thẳng về tên gốc. Không có mô tả nào thì trả null.',
    params: z.object({ provinceCode: z.string().min(1).max(10) }),
    query: pageQuery.extend({ language: language.default('vi') }),
    response: page(place),
    errors: ['INVALID_INPUT', 'NOT_FOUND'],
  }),

  openPartnerDocument: endpoint({
    method: 'POST', // Mỗi lần mở để lại một dòng nhật ký, nên không phải GET.
    path: '/v1/partner-documents/{documentId}/open',
    summary: 'Mở một giấy tờ của đối tác. Văn phòng, chủ dự án phải chọn lý do; lần mở được ghi lại.',
    params: z.object({ documentId: id }),
    body: z.object({ reason: accessReason.optional() }),
    response: z.object({
      id,
      partnerId: id,
      type: z.enum([
        'id_card', 'portrait', 'licence', 'vehicle_registration', 'insurance', 'commune_registration',
        'business_registration', 'security_certificate', 'fire_safety', 'transport_licence', 'food_safety', 'authorization',
      ]),
      number: z.string().nullable(),
      expiresAt: dateOnly.nullable(),
      result: z.enum(['pending', 'passed', 'need_more', 'failed']),
      checkedAt: dateTime.nullable(),
    }),
    errors: ['INVALID_INPUT', 'REASON_REQUIRED', 'UNAUTHENTICATED', 'FORBIDDEN', 'STAFF_CONFLICT', 'NOT_FOUND', 'DATA_UNREADABLE'],
  }),
};
