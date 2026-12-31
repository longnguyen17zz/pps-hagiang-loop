import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Cipher } from './crypto.ts';
import { ApiException } from './errors.ts';

export const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Nơi cất file đã mã hóa. Bản này ghi ra đĩa máy dev; kho thật chọn ở việc 8.5, chỉ cần viết lớp khác có đủ hai hàm. */
export interface FileStorage {
  write(key: string, bytes: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
}

export class DiskStorage implements FileStorage {
  constructor(private readonly folder: string) {}

  async write(key: string, bytes: Buffer): Promise<void> {
    const path = this.pathOf(key);
    await mkdir(dirname(path), { recursive: true });
    const file = await open(path, 'wx'); // Không bao giờ ghi đè file đã có.
    try {
      await file.writeFile(bytes).finally(() => file.close());
    } catch (error) {
      await rm(path, { force: true }); // Đầy đĩa giữa chừng: không để lại file cụt.
      throw error;
    }
  }

  read(key: string): Promise<Buffer> {
    return readFile(this.pathOf(key));
  }

  /** Không có dấu chấm, gạch chéo ngược, ổ đĩa hay gạch chéo ở đầu nên không ra ngoài thư mục được. */
  private pathOf(key: string): string {
    if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(key)) throw new Error('Đường dẫn file không hợp lệ');
    return resolve(this.folder, key);
  }
}

const SIGNATURES: [type: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf', matches: (head: string) => boolean][] = [
  ['image/jpeg', (head) => head.startsWith('\xff\xd8\xff')],
  ['image/png', (head) => head.startsWith('\x89PNG\r\n\x1a\n')],
  ['image/webp', (head) => head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP'],
  ['application/pdf', (head) => head.startsWith('%PDF-')],
];

/** Theo nội dung, không theo tên file hay kiểu do máy gửi tự khai. */
function typeOf(bytes: Buffer) {
  const head = bytes.subarray(0, 12).toString('latin1');
  return SIGNATURES.find(([, matches]) => matches(head))?.[0];
}

/** File nhạy cảm: giấy tờ, ảnh giao dịch. Mã hóa trước khi rời bộ nhớ. */
export class FileStore {
  constructor(private readonly storage: FileStorage, private readonly cipher: Cipher) {}

  /** Trả về đúng các giá trị để ghi vào bảng `media`. */
  async save(bytes: Buffer): Promise<{ storageKey: string; kind: 'image' | 'pdf'; checksum: string }> {
    if (bytes.length > MAX_FILE_BYTES) throw new ApiException('BODY_TOO_LARGE');
    const type = typeOf(bytes);
    if (!type) throw new ApiException('INVALID_INPUT', { fields: [{ path: 'file', rule: 'unsupported_type' }] });
    const name = randomUUID();
    const storageKey = `sensitive/${name.slice(0, 2)}/${name}`;
    const stored = this.cipher.encryptBytes(bytes, `file/${storageKey}`);
    await this.storage.write(storageKey, stored);
    return {
      storageKey,
      kind: type === 'application/pdf' ? 'pdf' : 'image',
      // Băm bản đã mã hóa: kiểm được file hỏng mà không cần khóa, và không lộ hai người nộp cùng một ảnh.
      checksum: createHash('sha256').update(stored).digest('hex'),
    };
  }

  async open(storageKey: string): Promise<{ bytes: Buffer; type: string }> {
    const bytes = this.cipher.decryptBytes(await this.storage.read(storageKey), `file/${storageKey}`);
    return { bytes, type: typeOf(bytes) ?? 'application/octet-stream' };
  }
}
