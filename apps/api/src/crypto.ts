import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import type { Config } from './config.ts';
import { ApiException } from './errors.ts';

const FORMAT = 'RT1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

const unreadable = (reason: string) => new ApiException('DATA_UNREADABLE', { cause: new Error(reason) });

/**
 * Mã hóa AES-256-GCM cho giấy tờ, số tài khoản và file. Dạng lưu: RT1.<mã khóa>.<iv, tag, nội dung>.
 * `place` là nơi lưu, ví dụ `partner_document.number_encrypted/<id>`. Nó được trộn vào chữ ký:
 * chép dữ liệu mã hóa của người này sang dòng của người khác thì không mở được.
 */
export class Cipher {
  private readonly keys: Config['ENCRYPTION_KEYS'];
  private readonly hashKey: Buffer;

  constructor({ ENCRYPTION_KEYS, HASH_KEY }: Pick<Config, 'ENCRYPTION_KEYS' | 'HASH_KEY'>) {
    this.keys = ENCRYPTION_KEYS;
    this.hashKey = HASH_KEY;
  }

  encryptText(text: string, place: string): string {
    const { header, sealed } = this.seal(Buffer.from(text, 'utf8'), place);
    return header + sealed.toString('base64url');
  }

  decryptText(stored: string, place: string): string {
    const header = this.headerOf(stored);
    return this.open(header, Buffer.from(stored.slice(header.length), 'base64url'), place).toString('utf8');
  }

  encryptBytes(bytes: Buffer, place: string): Buffer {
    const { header, sealed } = this.seal(bytes, place);
    return Buffer.concat([Buffer.from(header, 'latin1'), sealed]);
  }

  decryptBytes(stored: Buffer, place: string): Buffer {
    const header = this.headerOf(stored.subarray(0, 20).toString('latin1'));
    return this.open(header, stored.subarray(header.length), place);
  }

  /** 64 ký tự, để tìm hai hồ sơ dùng chung một số mà không phải mở mã hóa. Bỏ khoảng trắng, dấu chấm, gạch và chữ hoa thường. */
  fingerprint(kind: string, text: string): string {
    const plain = text.normalize('NFKC').replace(/[\s.-]/g, '').toUpperCase();
    return createHmac('sha256', this.hashKey).update(`${kind}:${plain}`).digest('hex');
  }

  private seal(bytes: Buffer, place: string) {
    const [current] = this.keys;
    if (!current) throw new Error('Không có khóa mã hóa nào');
    const [keyId, key] = current;
    const header = `${FORMAT}.${keyId}.`;
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(header + place));
    const content = Buffer.concat([cipher.update(bytes), cipher.final()]);
    return { header, sealed: Buffer.concat([iv, cipher.getAuthTag(), content]) };
  }

  private headerOf(stored: string): string {
    const header = /^RT1\.[a-z0-9]{1,10}\./.exec(stored)?.[0];
    if (!header) throw unreadable('Dữ liệu chưa được mã hóa, hoặc không phải dạng RT1');
    return header;
  }

  private open(header: string, sealed: Buffer, place: string): Buffer {
    const keyId = header.split('.')[1] ?? '';
    const key = this.keys.get(keyId);
    if (!key) throw unreadable(`Không có khóa "${keyId}" trong ENCRYPTION_KEYS`);
    try {
      const decipher = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES })
        .setAAD(Buffer.from(header + place))
        .setAuthTag(sealed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
      return Buffer.concat([decipher.update(sealed.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
    } catch {
      throw unreadable('Dữ liệu mã hóa bị sửa, bị đổi chỗ hoặc sai khóa');
    }
  }
}
