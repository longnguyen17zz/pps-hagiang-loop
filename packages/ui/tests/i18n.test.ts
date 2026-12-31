import { afterEach, expect, it, vi as mock } from 'vitest';
import { createMessages, formatDate, formatMoney, formatTime, pluralEn, type Translation } from '../src/i18n/index.ts';

const vi = { choose: 'Chọn xế', free: ({ count }: { count: number }) => `Có ${count} xế rảnh`, pay: { cash: 'Tiền mặt' } };

it('chọn câu theo ngôn ngữ, chèn giá trị, số ít số nhiều tiếng Anh', () => {
  const messages = createMessages(vi, { en: { choose: 'Choose a rider', free: ({ count }) => `${pluralEn(count, 'rider', 'riders')} free`, pay: { cash: 'Cash' } } });
  expect(messages('vi').free({ count: 1 })).toBe('Có 1 xế rảnh');
  expect([0, 1, 2].map((count) => messages('en').free({ count }))).toEqual(['0 riders free', '1 rider free', '2 riders free']);
  expect(messages('en').pay.cash).toBe('Cash');
});

it('thiếu câu, thừa câu, sai kiểu giá trị chèn thì typecheck báo lỗi', () => {
  const free = ({ count }: { count: number }) => `${count}`;
  // Các dòng dưới chỉ để tsc kiểm: hết lỗi thì "@ts-expect-error" tự thành lỗi.
  const wrong: Translation<typeof vi>[] = [
    // @ts-expect-error thiếu `choose`
    { free, pay: { cash: '' } },
    // @ts-expect-error thiếu câu trong nhóm
    { choose: '', free, pay: {} },
    // @ts-expect-error thừa câu
    { choose: '', free, pay: { cash: '' }, extra: '' },
    // @ts-expect-error đòi giá trị khác bản tiếng Việt
    { choose: '', free: ({ people }: { people: string }) => people, pay: { cash: '' } },
  ];
  // @ts-expect-error số người phải là số
  const call = () => createMessages(vi, { en: vi })('vi').free({ count: '1' });
  // @ts-expect-error app chỉ có tiếng Việt thì không hỏi được tiếng Anh; cũng là lỗi sẽ thấy khi mở thêm ngôn ngữ mà chưa dịch
  expect(createMessages(vi, {})('en')).toBeUndefined();
  expect(wrong).toHaveLength(4);
  expect(call()).toBe('Có 1 xế rảnh');
});

it('tiền là số nguyên, chấm ngăn hàng nghìn', () => {
  expect([0, 999, 35_000, 1_800_000, -540_000].map(formatMoney)).toEqual(['0đ', '999đ', '35.000đ', '1.800.000đ', '-540.000đ']);
  for (const wrong of [0.5, Number.NaN, 2 ** 53]) expect(() => formatMoney(wrong)).toThrow(RangeError);
});

it('ngày giờ theo Việt Nam, không theo múi giờ của máy', () => {
  expect(formatDate('2027-01-14', 'vi')).toBe('Thứ 5, 14/1');
  expect(formatDate('2027-01-14', 'en')).toBe('Thu 14 Jan');
  expect(formatDate('2027-01-13T18:30:00Z', 'en')).toBe('Thu 14 Jan');
  expect(formatDate('2027-10-05', 'en')).toBe('Tue 5 Oct');
  expect(formatTime('2027-01-13T18:30:00Z')).toBe('01:30');
  expect(formatTime('2027-01-14T00:05:00+07:00')).toBe('00:05');
  expect(() => formatTime('2027-01-14')).toThrow(RangeError);
});

afterEach(() => mock.unstubAllEnvs());

it.each([['America/New_York', 300], ['Pacific/Auckland', -780], ['Asia/Ho_Chi_Minh', -420]])('ngày giờ: máy ở %s vẫn ra như nhau, thiếu múi giờ hoặc ngày không có thật thì báo lỗi', (zone, offset) => {
  mock.stubEnv('TZ', zone);
  expect(new Date('2027-01-14T00:00:00Z').getTimezoneOffset()).toBe(offset); // Chắc rằng máy đã đổi múi giờ thật.
  expect(formatDate('2027-01-14', 'vi')).toBe('Thứ 5, 14/1');
  expect(formatDate('2028-02-29', 'vi')).toBe('Thứ 3, 29/2');
  expect(formatDate('2027-01-14T23:00:00-05:00', 'vi')).toBe('Thứ 6, 15/1');
  expect(formatTime('2027-01-14T23:00:00.123Z')).toBe('06:00');
  for (const wrong of [
    '2027-01-14T23:00:00', '2027-02-30', '2027-02-29', '2027-02-30T10:00:00Z', '2027-13-01', '2027-01-14T24:00:00Z', '2027-01-14T10:60:00Z',
    '2027-01-14T10:00:00+25:00', '2027-01-14 10:00:00Z', '14/01/2027', '2027-1-4', 'mai', '', ' 2027-01-14',
  ]) expect(() => formatDate(wrong, 'vi'), wrong).toThrow(RangeError);
});
