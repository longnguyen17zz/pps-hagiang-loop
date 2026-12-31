import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { AppLogger } from '../src/logger.ts';
import { HIDDEN, mask } from '../src/mask.ts';

// Trường mức "Nhạy cảm" nhưng chỉ là mã nối, loại, giờ hoặc nguồn: tự nó không cho biết nội dung, và cần để lần theo sự việc.
const NOT_CONTENT = new Set([
  'media_id', 'first_media_id', 'proof_media_id', 'receipt_id', 'international_qr_id', 'payout_id', 'deposit_id', 'card_id',
  'kind', 'source', 'sensitivity', 'captured_at', 'located_at', 'accuracy_m',
]);

it('che mọi trường mức "Nhạy cảm" trong từ điển dữ liệu của BA', () => {
  const text = readFileSync(new URL('../../../docs/ba/19-tu-dien-du-lieu.md', import.meta.url), 'utf8');
  const fields = text.split('\n').map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => cells[3] === 'Nhạy cảm').map((cells) => cells[1]!.replace(/\s*\\?\*$/, ''));
  expect(fields.length).toBeGreaterThan(30);
  const shown = [...new Set(fields)].filter((name) => (mask({ [name]: 'x' }) as Record<string, unknown>)[name] !== HIDDEN);
  expect(shown.filter((name) => !NOT_CONTENT.has(name))).toEqual([]);
});

it('che theo tên trường ở mọi cấp, kể cả viết kiểu camelCase, header, Buffer', () => {
  expect(mask({
    headers: { Authorization: 'Bearer abc', cookie: 'a=b', 'set-cookie': ['a=b'] },
    list: [{ accountNumber: '19031234', lat: 23.1, name: 'giữ' }], file: Buffer.from('ảnh'), count: 3,
  })).toEqual({
    headers: { Authorization: HIDDEN, cookie: HIDDEN, 'set-cookie': HIDDEN },
    list: [{ accountNumber: HIDDEN, lat: HIDDEN, name: 'giữ' }], file: HIDDEN, count: 3,
  });
});

it('che cả tên viết tắt và tên tiếng Việt hay gặp, không che nhầm tên chỉ chứa mấy chữ đó', () => {
  const secret = ['cccd', 'soCccd', 'soCCCD', 'so_cccd', 'cccd2', 'cmnd', 'stk', 'stkNhanCoc', 'taiKhoan', 'soTaiKhoan', 'so_tai_khoan', 'sdt', 'sdt_khach', 'iban', 'IBANCode', 'dob', 'customerDob', 'gps', 'GPSPoint',
    'position', 'lastPosition', 'point', 'startPoint', 'account_no', 'accountNo', 'accountno', 'idCard', 'id_card_front', 'idcard', 'startLat', 'passport'];
  const shown = ['lastKnown', 'endpoint', 'appointment', 'errorCode', 'accountId', 'accountNote', 'status', 'geography', 'pinned', 'route', 'provinceId'];
  const masked = mask(Object.fromEntries([...secret, ...shown].map((name) => [name, 'x']))) as Record<string, unknown>;
  expect(secret.filter((name) => masked[name] !== HIDDEN)).toEqual([]);
  expect(shown.filter((name) => masked[name] !== 'x')).toEqual([]);
});

it('lỗi JSON.parse không chép nội dung; địa chỉ có mật khẩu chứa @, hoặc nằm sau dấu ?, đều bị che', () => {
  let broken: unknown;
  try { JSON.parse('cccd 001099'); } catch (error) { broken = error; }
  expect((broken as Error).message).toContain('cccd');
  const text = JSON.stringify(mask({ error: broken, wrapped: new Error('bọc ngoài', { cause: broken }) }));
  expect(text).not.toContain('cccd');
  expect(text).toContain('SyntaxError');
  expect(mask('postgres://rider:p@ss:w/o@rd@db:5432/x hỏng')).toBe(`postgres://rider:${HIDDEN}@db:5432/x hỏng`);
  expect(mask('postgres://rider@db/x?password=bi-mat&sslmode=require')).toBe(`postgres://rider@db/x?password=${HIDDEN}&sslmode=require`);
});

it('chuỗi rất dài không làm đứng tiến trình', () => {
  const started = performance.now();
  for (const text of ['a'.repeat(300_000), 'a://b:'.repeat(50_000), 'a://b:' + 'c'.repeat(300_000)]) mask(text);
  // Mẫu cũ mất vài chục giây.
  expect(performance.now() - started).toBeLessThan(2_000);
});

it('nhật ký máy chủ: token, mật khẩu, dữ liệu trong lỗi PostgreSQL đều bị che', () => {
  const lines: string[] = [];
  const logger = new AppLogger('info', { write: (line) => void lines.push(line) });
  const postgres = Object.assign(new Error('invalid input: "001099000123"'), {
    severity: 'ERROR', routine: 'x', code: '23505', table: 'account', constraint: 'account_email_key', detail: 'Key (email)=(an@example.com) already exists.',
  });
  logger.error('Gọi với Bearer abc.def', { sessionToken: 'ma-phien', error: postgres });
  logger.warn('Nối postgres://rider:mat-khau@db/x hỏng', { error: new Error('bọc ngoài', { cause: postgres }) });
  const text = lines.join('');
  for (const secret of ['abc.def', 'ma-phien', '001099000123', 'an@example.com', 'mat-khau']) expect(text).not.toContain(secret);
  expect(JSON.parse(lines[0]!)).toMatchObject({ level: 'error', error: { errorCode: '23505', table: 'account', constraint: 'account_email_key' } });
});
