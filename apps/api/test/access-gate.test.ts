import { randomUUID } from 'node:crypto';
import { Controller, Injectable } from '@nestjs/common';
import { endpoint } from '@rider-trip/contracts';
import type { DB } from '@rider-trip/db';
import { sql, type Transaction } from 'kysely';
import * as z from 'zod';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Access } from '../src/access/access.ts';
import { CurrentAccess, RequirePermission } from '../src/access/access.guard.ts';
import { Cipher } from '../src/crypto.ts';
import { Database } from '../src/database.ts';
import { Input, Route } from '../src/endpoint.ts';
import { fixtures, startApp, until, wait, type TestApp } from './harness.ts';

type Handler = (access: Access, documentId: string, db: Database) => Promise<{ number: string | null }>;
/** Mỗi kiểm thử đặt vào đây một service viết ẩu. */
let service: Handler;

const params = z.object({ documentId: z.string() });
const target = endpoint({ method: 'POST', path: '/thu/giay-to/{documentId}', summary: 'Chỉ để thử', params, response: z.object({ number: z.string().nullable() }), errors: [] });

@Injectable()
@Controller()
class CarelessController {
  constructor(private readonly db: Database) {}

  @Route(target)
  @RequirePermission('document.view')
  call(@CurrentAccess() access: Access, @Input() { params: { documentId } }: { params: z.infer<typeof params> }) {
    return service(access, documentId, this.db);
  }
}

let api: TestApp;
let make: ReturnType<typeof fixtures>;
let token: string;
let partnerId: string;
let documentId: string;
beforeAll(async () => {
  api = await startApp({ controllers: [CarelessController] });
  make = fixtures(api.db, api.app.get(Cipher));
  const hg = await make.haGiang();
  token = (await make.person({ role: 'office', provinceId: hg })).token;
  partnerId = await make.partner(hg);
});
afterAll(() => api.close());
beforeEach(async () => { documentId = await make.document({ partnerId }, '001 099 000 123'); });

const call = async (id = documentId) => {
  const response = await fetch(`${api.baseUrl}/thu/giay-to/${id}`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  return { status: response.status, text: await response.text() };
};
const read = (trx: Transaction<DB>, id: string) =>
  trx.selectFrom('partner_document').select('number_encrypted as number').where('id', '=', id).executeTakeFirstOrThrow();
const open = (access: Access, id: string) => access.withRecord(id, 'review_partner', (trx) => read(trx, id));

it('làm đúng thì trả lời và có nhật ký, kể cả mở hai bản ghi cùng lúc', async () => {
  const other = await make.document({ partnerId }, '001 099 000 456');
  service = async (access, id) => (await Promise.all([open(access, id), open(access, other)]))[0];
  expect(await call()).toMatchObject({ status: 200 });
  expect(await make.accessLog(documentId)).toHaveLength(1);
  expect(await make.accessLog(other)).toHaveLength(1);
});

describe('đã đọc giấy tờ mà nhật ký không ghi được thì không trả gì', () => {
  it.each<[string, Handler]>([
    ['bước sau hỏng, service nuốt lỗi rồi trả phần đã đọc', async (access, id) => {
      let result: { number: string | null } = { number: null };
      await access.withRecord(id, 'review_partner', async (trx) => {
        result = await read(trx, id);
        throw new Error('bước sau hỏng');
      }).catch(() => {});
      return result;
    }],
    ['câu lệnh sau hỏng và bị nuốt ngay bên trong, nên PostgreSQL hủy lúc commit', async (access, id) => {
      let result: { number: string | null } = { number: null };
      await access.withRecord(id, 'review_partner', async (trx) => {
        result = await read(trx, id);
        await sql`SELECT 1 / 0`.execute(trx).catch(() => {});
      }).catch(() => {});
      return result;
    }],
    ['không chờ withRecord xong đã trả lời', async (access, id) => {
      let result: { number: string | null } | undefined;
      void access.withRecord(id, 'review_partner', async (trx) => {
        result = await read(trx, id);
        await wait(200);
        throw new Error('hỏng sau khi đã trả lời');
      }).catch(() => {});
      await until(() => result !== undefined);
      return result!;
    }],
  ])('%s', async (_name, handler) => {
    service = handler;
    const { status, text } = await call();
    expect(status).toBe(500);
    expect(text).not.toContain('RT1.');
    await wait(300);
    expect(await make.accessLog(documentId)).toEqual([]);
  });

  it('một lần mở tốt không che cho lần mở khác bị hỏng', async () => {
    const other = await make.document({ partnerId }, '001 099 000 456');
    service = async (access, id) => {
      await open(access, other);
      let result: { number: string | null } = { number: null };
      await access.withRecord(id, 'review_partner', async (trx) => {
        result = await read(trx, id);
        throw new Error('hỏng');
      }).catch(() => {});
      return result;
    };
    expect(await call()).toMatchObject({ status: 500 });
    expect(await make.accessLog(documentId)).toEqual([]);
  });

  it('bị từ chối ở một bản ghi thì chưa đọc gì, nên vẫn trả lời được bằng bản ghi khác', async () => {
    service = async (access, id) => {
      await open(access, randomUUID()).catch(() => {});
      return open(access, id);
    };
    expect(await call()).toMatchObject({ status: 200 });
  });
});

describe('trong API cần quyền, không gì ghi được ngoài trx của withRecord', () => {
  const CODE = 'GHI-LEN';
  const steal = (db: Database) => db.insertInto('province').values({ id: randomUUID(), code: CODE, name: 'Ghi lén', status: 'trial' });
  let blocked: string | undefined;
  /** Ghi lén rồi nuốt lỗi, để kiểm thử chỉ dựa vào việc có ghi được hay không. */
  const attempt = async (work: () => Promise<unknown>) => {
    blocked = await work().then(() => 'ghi được', (error: unknown) => (error as Error).message);
  };
  beforeEach(() => { blocked = undefined; });

  it.each<[string, Handler]>([
    ['ghi bằng this.db ở bên trong', (access, id, db) => access.withRecord(id, 'review_partner', async (trx) => {
      await attempt(() => steal(db).execute());
      return read(trx, id);
    })],
    ['mở giao dịch riêng ở bên trong', (access, id, db) => access.withRecord(id, 'review_partner', async (trx) => {
      await attempt(() => db.transaction().execute((own) => steal(own).execute()));
      return read(trx, id);
    })],
    ['câu lệnh đã dựng sẵn, bỏ hết plugin', (access, id, db) => access.withRecord(id, 'review_partner', async (trx) => {
      await attempt(() => db.withoutPlugins().executeQuery(steal(db).compile()));
      return read(trx, id);
    })],
    ['chạy song song, đúng lúc withRecord đang mở', async (access, id, db) => {
      let opened = false;
      const [result] = await Promise.all([
        access.withRecord(id, 'review_partner', async (trx) => {
          opened = true;
          await until(() => blocked !== undefined);
          return read(trx, id);
        }),
        until(() => opened).then(() => attempt(() => steal(db).execute())),
      ]);
      return result;
    }],
    ['chạy tiếp sau khi withRecord xong và đã trả lời', async (access, id, db) => {
      const result = await open(access, id);
      void wait(100).then(() => attempt(() => steal(db).execute()));
      return result;
    }],
    ['việc bắt đầu bên trong, ghi sau khi withRecord xong', (access, id, db) => access.withRecord(id, 'review_partner', (trx) => {
      void wait(100).then(() => attempt(() => steal(db).execute()));
      return read(trx, id);
    })],
    ['giữ lại trx để dùng sau', async (access, id) => {
      let kept: Transaction<DB> | undefined;
      const result = await access.withRecord(id, 'review_partner', (trx) => { kept = trx; return read(trx, id); });
      await attempt(() => steal(kept!).execute());
      return result;
    }],
  ])('%s', async (_name, handler) => {
    service = handler;
    expect(await call()).toMatchObject({ status: 200 });
    await until(() => blocked !== undefined);
    expect(blocked).toMatch(/chỉ được truy vấn bằng `trx`|already committed|has been committed/i);
    expect(await api.db.selectFrom('province').select('id').where('code', '=', CODE).execute()).toEqual([]);
  });
});
