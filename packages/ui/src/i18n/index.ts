import type { Language } from '@rider-trip/contracts';

export type { Language };

/** Tên để khách chọn, viết bằng chính ngôn ngữ đó. */
export const languageNames: Record<Language, string> = { vi: 'Tiếng Việt', en: 'English' };

/** Mỗi câu là một chuỗi, hoặc một hàm nhận các giá trị cần chèn. Chia nhóm lồng nhau được. */
export interface Messages {
  readonly [key: string]: string | ((values: never) => string) | Messages;
}

/** Bản dịch phải đủ câu và nhận đúng giá trị như bản tiếng Việt: `export const en: Translation<typeof vi> = {...}`. */
export type Translation<Source> = Source extends string ? string
  : Source extends (...values: infer Values) => string ? (...values: Values) => string
  : { readonly [Key in keyof Source]: Translation<Source[Key]> };

/**
 * Tiếng Việt là bản gốc, các bản dịch đi sau: `createMessages(vi, { en })`. App chỉ có tiếng Việt: `createMessages(vi, {})`.
 * Hàm trả về chỉ nhận ngôn ngữ đã có bản dịch, nên thêm ngôn ngữ mà quên dịch thì typecheck báo lỗi ở app đó.
 */
export const createMessages = <Source extends Messages, Others extends Exclude<Language, 'vi'>>(vi: Source, others: { [Key in Others]: Translation<Source> }) =>
  (language: 'vi' | Others) => ({ vi, ...others } as Record<string, unknown>)[language] as Translation<Source>;

/** Số ít, số nhiều tiếng Anh. Ngôn ngữ khác có luật riêng thì viết hàm riêng, câu chữ là hàm nên không phải sửa màn hình. */
export const plural = (count: number, one: string, other: string): string => `${count} ${count === 1 ? one : other}`;

/** 1800000 thành "1.800.000đ", mọi ngôn ngữ viết như nhau theo bản mẫu. */
export function formatMoney(dong: number): string {
  if (!Number.isSafeInteger(dong)) throw new RangeError(`Tiền phải là số nguyên: ${dong}`);
  return `${String(dong).replace(/\B(?=(\d{3})+$)/g, '.')}đ`;
}

const WEEKDAYS_VI = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Cách viết ngày của từng ngôn ngữ. `weekday` 0 là Chủ nhật, `month` 0 là tháng 1. */
const DATE: Record<Language, (parts: { weekday: number; day: number; month: number }) => string> = {
  vi: ({ weekday, day, month }) => `${WEEKDAYS_VI[weekday]!}, ${day}/${month + 1}`,
  en: ({ weekday, day, month }) => `${WEEKDAYS_EN[weekday]!} ${day} ${MONTHS_EN[month]!}`,
};

const two = (number: number) => String(number).padStart(2, '0');

/** "2027-01-14", hoặc thời điểm kết thúc bằng Z, ±hh:mm. Thiếu múi giờ thì mỗi máy hiểu một kiểu, nên không nhận. */
const DATE_OR_TIME = /^(\d{4}-\d\d-\d\d)(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/;

/**
 * Asia/Ho_Chi_Minh luôn là UTC+7, không đổi giờ theo mùa. Không dùng Intl vì cùng một ngày
 * Node ghi "Th 5" còn Chrome ghi "Thứ 5", trang dựng ở máy chủ sẽ lệch với trình duyệt.
 */
function inVietnam(value: string): Date {
  const [, day] = DATE_OR_TIME.exec(value) ?? [];
  const midnight = Date.parse(`${day}T00:00:00Z`);
  // JavaScript tự đổi 30/2 thành 2/3, nên phải so lại ngày.
  if (Number.isNaN(midnight) || new Date(midnight).toISOString().slice(0, 10) !== day) throw new RangeError(`Ngày giờ sai hoặc thiếu múi giờ: ${value}`);
  return new Date(Date.parse(value) + 7 * 3_600_000);
}

/**
 * Nhận ngày "2027-01-14" hoặc thời điểm có múi giờ. Trả "Thứ 5, 14/1" hoặc "Thu 14 Jan".
 * Tiếng Anh khác bản mẫu ("Thu 14/01"), chủ dự án chốt: khách Mỹ đọc 05/10 thành ngày 10 tháng 5.
 */
export function formatDate(value: string, language: Language): string {
  const date = inVietnam(value);
  return DATE[language]({ weekday: date.getUTCDay(), day: date.getUTCDate(), month: date.getUTCMonth() });
}

/** Giờ Việt Nam, kiểu 24 giờ: "16:35". */
export function formatTime(value: string): string {
  if (!value.includes('T')) throw new RangeError(`Không có giờ: ${value}`);
  const date = inVietnam(value);
  return `${two(date.getUTCHours())}:${two(date.getUTCMinutes())}`;
}
