import * as z from 'zod';

// Quy ước chung cho mọi API:
// - Tên trường camelCase, đường dẫn kebab-case và bắt đầu bằng /v1.
// - Không có giá trị thì trả null, không bỏ trường.

/** Đổi về chữ thường như PostgreSQL trả ra: cùng một mã mà viết hoa thì so sánh chuỗi, giải mã đều hỏng. */
export const id = z.uuid().toLowerCase();

/** Ngày theo lịch Việt Nam, không có giờ: "2027-01-10". */
export const dateOnly = z.iso.date();

/** Thời điểm có múi giờ: "2027-01-10T08:00:00+07:00" hoặc "...Z". Hiển thị theo Asia/Ho_Chi_Minh. */
export const dateTime = z.iso.datetime({ offset: true });

/** Số tiền, đơn vị đồng, luôn là số nguyên. */
export const money = z.int().nonnegative();

/** Các ngôn ngữ đang mở cho khách. Thêm một mã ở đây thì typecheck chỉ ra mọi chỗ còn thiếu bản dịch. */
export const languages = ['vi', 'en'] as const;

export const language = z.enum(languages);
export type Language = z.infer<typeof language>;

/** Tham số trang: máy chủ trả `nextCursor`, gửi lại nguyên văn vào `cursor` để lấy trang sau. */
export const pageQuery = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const page = <Item extends z.ZodType>(item: Item) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });
