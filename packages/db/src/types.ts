import { types, type CustomTypesConfig } from 'pg';

type Parser = (text: string) => unknown;

const { DATE, INT8, NUMERIC } = types.builtins;
// Mã kiểu mảng cố định của PostgreSQL, thư viện `pg` không đặt tên sẵn.
const [TEXT_ARRAY, INT8_ARRAY, NUMERIC_ARRAY, DATE_ARRAY] = [1009, 1016, 1231, 1182];

const defaultParser = types.getTypeParser as (oid: number, format?: 'text' | 'binary') => Parser;
const splitArray = defaultParser(TEXT_ARRAY) as (text: string) => (string | null)[];

/** Số quá lớn thì báo lỗi, không lặng lẽ làm tròn. */
function toNumber(text: string): number {
  const value = Number(text);
  if (!(Math.abs(value) <= Number.MAX_SAFE_INTEGER)) {
    throw new RangeError(`Số ${text} nằm ngoài khoảng JavaScript giữ được chính xác`);
  }
  return value;
}

const toNumberArray: Parser = (text) => splitArray(text).map((item) => (item === null ? null : toNumber(item)));

/**
 * Nơi duy nhất đổi kiểu PostgreSQL sang JavaScript, khớp với lựa chọn trong scripts/types.mjs.
 * Mặc định `pg` trả bigint, numeric thành chuỗi và date thành Date ở múi giờ của máy chủ, dễ lệch một ngày.
 */
const parsers = new Map<number, Parser>([
  [INT8, toNumber],
  [NUMERIC, toNumber],
  [DATE, (text) => text],
  [INT8_ARRAY, toNumberArray],
  [NUMERIC_ARRAY, toNumberArray],
  [DATE_ARRAY, splitArray],
]);

export const customTypes: CustomTypesConfig = {
  getTypeParser: (oid: number, format?: 'text' | 'binary') =>
    (format !== 'binary' && parsers.get(oid)) || defaultParser(oid, format),
};
