import * as z from 'zod';

/** Mã lỗi và mã HTTP đi kèm. Web và app dịch theo mã, không hiện `message` cho người dùng. */
export const ERROR_STATUS = {
  INVALID_INPUT: 400, // Xem `fields` để báo ngay tại ô nhập.
  REASON_REQUIRED: 400, // Phải chọn lý do trước khi mở.
  UNAUTHENTICATED: 401, // Chưa đăng nhập hoặc hết phiên.
  FORBIDDEN: 403,
  STAFF_CONFLICT: 403, // Hồ sơ của chính nhân viên đó hoặc của người nhà.
  NOT_FOUND: 404, // Gồm cả hồ sơ ngoài phạm vi được xem, để không lộ là có hồ sơ đó.
  BODY_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  DATA_UNREADABLE: 500, // Dữ liệu mã hóa bị hỏng, bị đổi chỗ hoặc chưa được mã hóa.
  UNAVAILABLE: 503, // Cơ sở dữ liệu không trả lời hoặc hủy giao dịch vì đụng nhau, thử lại sau.
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export const errorBody = z.object({
  error: z.object({
    code: z.enum(Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]]),
    message: z.string(),
    /** Người dùng đọc mã này cho văn phòng để tìm đúng dòng nhật ký. */
    requestId: z.string(),
    /** Chỉ có với INVALID_INPUT. `rule` là mã lỗi của Zod, ví dụ too_big. */
    fields: z.array(z.object({ path: z.string(), rule: z.string() })).optional(),
  }),
});
export type ErrorBody = z.infer<typeof errorBody>;
