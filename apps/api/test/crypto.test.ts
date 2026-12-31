import { randomBytes } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Cipher } from '../src/crypto.ts';
import { DiskStorage, FileStore, MAX_FILE_BYTES } from '../src/files.ts';

const [k1, k2, HASH_KEY] = [randomBytes(32), randomBytes(32), randomBytes(32)];
const cipher = new Cipher({ ENCRYPTION_KEYS: new Map([['k1', k1]]), HASH_KEY });
const PLACE = 'partner_document.number_encrypted/1';
const unreadable = (cause: string) => expect.objectContaining({ code: 'DATA_UNREADABLE', cause: expect.objectContaining({ message: expect.stringContaining(cause) as string }) as Error }) as Error;

describe('mã hóa chữ', () => {
  it('mở ra đúng chữ cũ; mã hóa hai lần ra hai kết quả khác nhau, không lộ chữ', () => {
    const stored = cipher.encryptText('Số 001 ở Đồng Văn', PLACE);
    expect(cipher.decryptText(stored, PLACE)).toBe('Số 001 ở Đồng Văn');
    expect(stored).toMatch(/^RT1\.k1\.[\w-]+$/);
    expect(cipher.encryptText('Số 001 ở Đồng Văn', PLACE)).not.toBe(stored);
  });

  it('sửa bất kỳ ký tự nào cũng bị phát hiện', () => {
    const stored = cipher.encryptText('001099000123', PLACE);
    for (let i = 0; i < stored.length - 1; i++) {
      const broken = stored.slice(0, i) + (stored[i] === 'A' ? 'B' : 'A') + stored.slice(i + 1);
      expect(() => cipher.decryptText(broken, PLACE), `ký tự ${i}`).toThrow(expect.objectContaining({ code: 'DATA_UNREADABLE' }) as Error);
    }
    expect(() => cipher.decryptText(stored.slice(0, 12), PLACE)).toThrow(unreadable('bị sửa'));
  });

  it('chép sang chỗ khác, chưa mã hóa, hoặc thiếu khóa thì báo đúng lý do', () => {
    const stored = cipher.encryptText('001099000123', PLACE);
    expect(() => cipher.decryptText(stored, 'partner_document.number_encrypted/2')).toThrow(unreadable('đổi chỗ'));
    expect(() => cipher.decryptText('GIU-CHO-CHUA-MA-HOA', PLACE)).toThrow(unreadable('chưa được mã hóa'));
    expect(() => new Cipher({ ENCRYPTION_KEYS: new Map([['k2', k2]]), HASH_KEY }).decryptText(stored, PLACE)).toThrow(unreadable('Không có khóa "k1"'));
  });

  it('đổi khóa: dữ liệu cũ vẫn đọc được, dữ liệu mới dùng khóa mới', () => {
    const rotated = new Cipher({ ENCRYPTION_KEYS: new Map([['k2', k2], ['k1', k1]]), HASH_KEY });
    expect(rotated.decryptText(cipher.encryptText('cũ', PLACE), PLACE)).toBe('cũ');
    expect(rotated.encryptText('mới', PLACE)).toMatch(/^RT1\.k2\./);
  });
});

it('băm tìm trùng: đúng 64 ký tự, cùng số viết khác kiểu thì trùng, khác loại giấy hay khác khóa thì không', () => {
  const hash = cipher.fingerprint('id_card', '001 099.000-123');
  expect(hash).toMatch(/^[0-9a-f]{64}$/);
  expect(cipher.fingerprint('id_card', '001099000123')).toBe(hash);
  expect(cipher.fingerprint('id_card', 'ab1')).toBe(cipher.fingerprint('id_card', 'AB1'));
  expect(cipher.fingerprint('licence', '001099000123')).not.toBe(hash);
  expect(cipher.fingerprint('id_card', '001099000124')).not.toBe(hash);
  expect(new Cipher({ ENCRYPTION_KEYS: new Map(), HASH_KEY: k1 }).fingerprint('id_card', '001099000123')).not.toBe(hash);
});

describe('lưu file', () => {
  let folder: string;
  let files: FileStore;
  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), 'rider-trip-file-'));
    files = new FileStore(new DiskStorage(folder), cipher);
  });
  afterAll(() => rm(folder, { recursive: true }));

  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('noi dung anh can cuoc')]);

  it('lưu rồi mở ra đúng như cũ; trên đĩa không đọc được nội dung', async () => {
    const saved = await files.save(jpeg);
    expect(saved).toMatchObject({ kind: 'image', checksum: expect.stringMatching(/^[0-9a-f]{64}$/) as string });
    expect(await files.open(saved.storageKey)).toEqual({ bytes: jpeg, type: 'image/jpeg' });
    expect((await readFile(join(folder, saved.storageKey))).includes('can cuoc')).toBe(false);
  });

  it('file bị sửa, hoặc hai file bị tráo cho nhau, thì không mở được', async () => {
    const [a, b] = [await files.save(jpeg), await files.save(jpeg)];
    const [bytesA, bytesB] = [await readFile(join(folder, a.storageKey)), await readFile(join(folder, b.storageKey))];
    await writeFile(join(folder, a.storageKey), bytesB);
    await expect(files.open(a.storageKey)).rejects.toEqual(unreadable('đổi chỗ'));
    bytesA[bytesA.length - 1]! ^= 1;
    await writeFile(join(folder, a.storageKey), bytesA);
    await expect(files.open(a.storageKey)).rejects.toEqual(unreadable('bị sửa'));
  });

  it('nhận loại theo nội dung; loại lạ, quá lớn thì không nhận và không để lại gì', async () => {
    const count = async () => (await readdir(folder, { recursive: true })).length;
    expect((await files.save(Buffer.from('%PDF-1.7 ...'))).kind).toBe('pdf');
    const before = await count();
    for (const content of ['<script>alert(1)</script>', 'MZ\x90\0', '', '<svg xmlns="http://www.w3.org/2000/svg"/>']) {
      await expect(files.save(Buffer.from(content, 'latin1'))).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    }
    await expect(files.save(Buffer.concat([jpeg, Buffer.alloc(MAX_FILE_BYTES)]))).rejects.toMatchObject({ code: 'BODY_TOO_LARGE' });
    expect(await count()).toBe(before);
  });

  it.each(['../ngoai', 'a/../../ngoai', '/etc/passwd', 'C:/Windows/win-ini', 'a\\..\\b', '..', '', 'a//b', 'a\0b'])('không đọc ghi ra ngoài thư mục: %j', async (key) => {
    const disk = new DiskStorage(folder);
    expect(() => disk.read(key)).toThrow('không hợp lệ');
    await expect(disk.write(key, jpeg)).rejects.toThrow('không hợp lệ');
  });

  it('không ghi đè file đã có', async () => {
    const { storageKey } = await files.save(jpeg);
    await expect(new DiskStorage(folder).write(storageKey, jpeg)).rejects.toMatchObject({ code: 'EEXIST' });
    expect((await files.open(storageKey)).bytes).toEqual(jpeg);
  });

  it('ghi dở rồi hỏng thì không để lại file cụt', async () => {
    // Đưa từng mẩu, mẩu thứ hai hỏng: file đã được tạo và đã có vài byte.
    async function* broken() {
      yield jpeg;
      await expect(readFile(join(folder, 'thu/do-dang'))).resolves.toHaveLength(jpeg.length);
      throw new Error('đầy đĩa');
    }
    await expect(new DiskStorage(folder).write('thu/do-dang', broken() as unknown as Buffer)).rejects.toThrow('đầy đĩa');
    await expect(readFile(join(folder, 'thu/do-dang'))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
