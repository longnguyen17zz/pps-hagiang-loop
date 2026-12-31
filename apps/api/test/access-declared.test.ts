import { randomUUID } from 'node:crypto';
import { Controller, Get, Injectable, type Type } from '@nestjs/common';
import { MetadataScanner, ModulesContainer } from '@nestjs/core';
import { api as contract, endpoint } from '@rider-trip/contracts';
import { sql } from 'kysely';
import * as z from 'zod';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { Access } from '../src/access/access.ts';
import { ACCESS_KEY, CurrentAccess, Public, RequirePermission } from '../src/access/access.guard.ts';
import { Cipher } from '../src/crypto.ts';
import { Database } from '../src/database.ts';
import { endpointOf, Route } from '../src/endpoint.ts';
import { fixtures, startApp, type TestApp } from './harness.ts';

const route = (path: `/${string}`) => endpoint({ method: 'GET', path, summary: 'Chỉ để thử', response: z.object({ ok: z.boolean() }), errors: [] });

/** Những lỗi lập trình mà khung phải chặn. Không có trong API thật. */
@Injectable()
@Controller()
class CarelessController {
  static wrote = false;
  constructor(private readonly db: Database) {}

  @Route(route('/thu/khong-khai'))
  undeclared() { return { ok: true }; }

  @Get('/thu/khong-hop-dong')
  @Public()
  withoutContract() { return { secret: 1 }; }

  @Route(route('/thu/thua-truong'))
  @Public()
  extraField() { return { ok: true, homeAddress: 'không được ra ngoài' }; }

  @Route(route('/thu/quen-kiem-roi-doc'))
  @RequirePermission('document.view')
  async readsUnchecked() {
    await this.db.selectFrom('partner_document').select('id').execute();
    return { ok: true };
  }

  @Route(route('/thu/quen-kiem-roi-ghi'))
  @RequirePermission('document.view')
  async writesUnchecked() {
    await this.db.transaction().execute((trx) => sql`UPDATE province SET name = 'bị sửa trộm'`.execute(trx));
    CarelessController.wrote = true;
    return { ok: true };
  }

  @Route(route('/thu/quen-kiem-khong-truy-van'))
  @RequirePermission('document.view')
  answersUnchecked() { return { ok: true }; }

  @Route(route('/thu/kiem-hong-roi-doc-tiep'))
  @RequirePermission('document.view')
  async ignoresRefusal(@CurrentAccess() access: Access) {
    await access.withRecord(randomUUID(), 'review_partner', () => Promise.resolve()).catch(() => {});
    return { ok: true };
  }
}

let api: TestApp;
let token: string;
beforeAll(async () => {
  api = await startApp({ controllers: [CarelessController] });
  const make = fixtures(api.db, api.app.get(Cipher));
  token = (await make.person({ role: 'office', provinceId: await make.haGiang() })).token;
});
afterAll(() => api.close());

const get = async (path: string) => {
  const response = await fetch(api.baseUrl + path, { headers: { authorization: `Bearer ${token}` } });
  return { status: response.status, body: await response.json() as { error?: { code: string } } };
};

function handlers() {
  const scanner = new MetadataScanner();
  return [...api.app.get(ModulesContainer).values()].flatMap((module) => [...module.controllers.values()])
    .filter(({ metatype }) => metatype !== CarelessController)
    .flatMap(({ metatype }) => {
      const prototype = (metatype as Type).prototype as Record<string, () => unknown>;
      return scanner.getAllMethodNames(prototype).map((name) => ({ name: `${metatype!.name}.${name}`, handler: prototype[name]! }));
    })
    .filter(({ handler }) => Reflect.hasMetadata('path', handler));
}

it('mọi API đều khai công khai hoặc một quyền có thật trong bảng permission, và có trong hợp đồng', async () => {
  const known = new Set((await api.db.selectFrom('permission').select('code').execute()).map(({ code }) => code));
  const found = handlers();
  const inContract: unknown[] = Object.values(contract);
  for (const { name, handler } of found) {
    const declared = Reflect.getMetadata(ACCESS_KEY, handler) as string | undefined;
    expect(declared === 'public' || known.has(declared ?? ''), `${name} khai quyền`).toBe(true);
    expect(inContract, `${name} có trong hợp đồng`).toContain(endpointOf(handler));
  }
  // Ngược lại, hợp đồng không hứa API nào chưa có.
  expect(found).toHaveLength(inContract.length);
});

it('chỉ những API trong danh sách này được công khai. Thêm vào đây là quyết định cho người lạ xem', () => {
  const open = handlers().filter(({ handler }) => Reflect.getMetadata(ACCESS_KEY, handler) === 'public').map(({ name }) => name).sort();
  expect(open).toEqual(['HealthController.health', 'PlaceController.list']);
});

it('API không khai quyền thì bị chặn', async () => {
  expect(await get('/thu/khong-khai')).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN' } } });
});

it.each(['/thu/quen-kiem-roi-doc', '/thu/quen-kiem-roi-ghi', '/thu/quen-kiem-khong-truy-van', '/thu/kiem-hong-roi-doc-tiep'])(
  'service quên kiểm quyền trên bản ghi thì không trả gì: %s', async (path) => {
    expect(await get(path)).toMatchObject({ status: 500, body: { error: { code: 'INTERNAL' } } });
  });

it('quên kiểm quyền thì cũng không ghi được gì', async () => {
  await get('/thu/quen-kiem-roi-ghi');
  expect(CarelessController.wrote).toBe(false);
  expect(await api.db.selectFrom('province').select('id').where('name', '=', 'bị sửa trộm').execute()).toEqual([]);
});

it('chỉ trường có trong hợp đồng được ra ngoài; không có hợp đồng thì không trả gì', async () => {
  expect(await get('/thu/thua-truong')).toEqual({ status: 200, body: { ok: true } });
  expect((await get('/thu/khong-hop-dong')).status).toBe(500);
});
