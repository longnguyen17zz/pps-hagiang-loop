import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RiderProfileView } from '../src/index.ts';
import { startMemoryDb } from './memory-db.ts';

let memory: Awaited<ReturnType<typeof startMemoryDb>>;
beforeAll(async () => {
  memory = await startMemoryDb();
}, 60_000);
afterAll(() => memory.stop());

async function rowsOf<T>(query: ReturnType<typeof sql<T>>): Promise<T[]> {
  return (await query.execute(memory.db)).rows;
}

it('đủ số lượng của việc 3.2, mọi thứ ở Hà Giang', async () => {
  expect(await rowsOf(sql`
    SELECT (SELECT count(*) FROM province WHERE code = 'HG') AS province,
      (SELECT count(*) FROM rider) AS rider, (SELECT count(*) FROM lodging) AS lodging, (SELECT count(*) FROM eatery) AS eatery,
      (SELECT count(*) FROM place) AS place, (SELECT count(*) FROM banner) AS banner, (SELECT count(*) FROM article) AS article,
      (SELECT count(*) FROM partner WHERE status = 'active') AS active_partner`,
  )).toEqual([{ province: 1, rider: 7, lodging: 5, eatery: 3, place: 11, banner: 3, article: 3, active_partner: 15 }]);
});

it('nơi nghỉ đêm nào trong lộ trình mẫu cũng có chỗ ở trong vòng 5 km', async () => {
  expect(await rowsOf(sql`
    SELECT p.name FROM place p WHERE p.name IN ('Yên Minh', 'Phố cổ Đồng Văn', 'Mèo Vạc', 'Du Già')
      AND EXISTS (SELECT 1 FROM lodging g WHERE ST_DWithin(g.location, p.location, 5000)) ORDER BY p.name`,
  )).toHaveLength(4);
});

it('điểm dừng, banner, bài viết đều có đủ tiếng Việt và tiếng Anh', async () => {
  expect(await rowsOf(sql`
    SELECT id FROM (
      SELECT place_id AS id, language FROM place_text UNION ALL SELECT banner_id, language FROM banner_text
      UNION ALL SELECT article_id, language FROM article_text) t
    GROUP BY id HAVING array_agg(language::text ORDER BY language) = ARRAY['en', 'vi']`,
  )).toHaveLength(11 + 3 + 3);
});

it('BR-22: không có chữ cấm trong bất kỳ ô chữ nào', async () => {
  const columns = await rowsOf(sql<{ table_name: string; column_name: string }>`
    SELECT table_name, column_name FROM information_schema.columns JOIN information_schema.tables USING (table_schema, table_name)
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> 'spatial_ref_sys'
      AND data_type IN ('text', 'character varying')`);
  const banned = String.raw`\m(tours?|guides?|packages?|hướng dẫn viên|giá trọn gói)\M`;
  expect(await rowsOf(sql`SELECT 'Tour 3 ngày' ~* ${banned} AS hit, 'A detour' ~* ${banned} AS miss`)).toEqual([{ hit: true, miss: false }]);
  const found = [];
  for (const { table_name, column_name } of columns) {
    found.push(...await rowsOf(sql`SELECT ${sql.ref(column_name)} AS text FROM ${sql.table(table_name)} WHERE ${sql.ref(column_name)} ~* ${banned}`));
  }
  expect(columns.length).toBeGreaterThan(100);
  expect(found).toEqual([]);
});

it('BR-09, BR-25, BR-35: mỗi xế một xe một chỗ, một giá riêng; chỉ nơi nhận chuyển khoản mới có tài khoản nhận cọc', async () => {
  expect(await rowsOf(sql`
    SELECT v.display_name, v.day_price FROM rider_profile_view v JOIN vehicle x ON x.partner_id = v.partner_id AND x.seats = 1
    ORDER BY v.day_price DESC, v.display_name COLLATE "C"`,
  )).toEqual([
    { display_name: 'Dũng', day_price: 700000 }, { display_name: 'Tuấn', day_price: 700000 }, { display_name: 'Hoa', day_price: 650000 },
    { display_name: 'Lừ', day_price: 600000 }, { display_name: 'Mai', day_price: 600000 }, { display_name: 'Sính', day_price: 600000 },
    { display_name: 'Páo', day_price: 550000 },
  ]);
  expect(await rowsOf(sql`
    SELECT p.display_name FROM partner p LEFT JOIN payout_account a ON a.partner_id = p.id AND a.status = 'verified'
    WHERE (p.payment_mode = 'transfer_deposit') <> (a.id IS NOT NULL)`)).toEqual([]);
});

it('BR-04: giá trần tạm là 750.000đ, cao điểm 900.000đ, chưa có ngày cao điểm; giá xế không vượt trần', async () => {
  expect(await memory.db.selectFrom('price_cap').select(['vehicle_type', 'season', 'amount']).orderBy('amount').execute()).toEqual([
    { vehicle_type: 'motorbike', season: 'normal', amount: 750000 },
    { vehicle_type: 'motorbike', season: 'peak', amount: 900000 },
  ]);
  expect(await memory.db.selectFrom('peak_season').selectAll().execute()).toEqual([]);
  expect(await rowsOf(sql`
    SELECT l.id FROM price_list l JOIN price_cap c ON c.season = 'normal' WHERE l.rider_id IS NOT NULL AND l.amount > c.amount`)).toEqual([]);
});

it('bộ quy tắc của tỉnh đúng từng con số trong BA', async () => {
  const [rule, ...others] = await memory.db.selectFrom('province_rule').selectAll().execute();
  expect(others).toEqual([]);
  const { id, province_id, effective_from, approved_by, ...numbers } = rule ?? {};
  expect([id, province_id, effective_from, approved_by]).not.toContain(undefined);
  expect(numbers).toEqual({
    max_deposit_percent: 30, deposit_hours: 24, group_deposit_hours: 48, // BR-12
    rider_reply_minutes: 240, lodging_reply_minutes: 120, rider_urgent_hours: 48, rider_urgent_minutes: 60, // BR-07
    lodging_today_minutes: 30, quiet_from: '22:00:00', quiet_until: '06:00:00', // BR-07
    rider_cancel_hours: 48, lodging_cancel_days: 3, // BA mục 5.3
    max_ride_hours: 8, // BR-18
    peak_increase_percent: 20, // BA mục 19, bảng province_rule
  });
});

it('app_setting đủ và đúng từng con số trong BA, không thừa khóa nào', async () => {
  const expected = {
    'BR-04': { lodging_price_jump_percent: 30 },
    'BR-05': { price_change_interval_days: 7 },
    'BR-06': { price_confirm_interval_days: 30 },
    'BR-10': { room_requests_per_night: 3 },
    'BR-12': { no_deposit_within_hours: 24 },
    'BR-15': { advance_case_cap: 500000, advance_total_cap: 10000000, advance_total_months: 3 },
    'BR-18': { rest_reminder_hours: 2 },
    'BR-19': { review_window_days: 14 },
    'BR-23': { reconfirm_days_before: 3, reconfirm_call_from: '20:00', reconfirm_release_at: '22:00' },
    'BR-24': { no_show_transfer_only_months: 12 },
    'BR-26': { instant_calendar_stale_days: 7, instant_off_days: 30 },
    'BR-27': { reply_reminder_elapsed_percent: 50, reply_office_call_left_percent: 25, reply_time_min_requests: 5, reply_time_window_days: 90 },
    'BR-29': { change_answer_hours: 2 },
    'BR-30': { calendar_confirm_days: 7 },
    'BR-31': { sick_call_minutes: 30, absence_proof_days: 3 },
    'BR-32': { sick_lock_days: 2, absence_waiver_limit: 2, absence_waiver_months: 12 },
    'BR-35': { group_price_gap: 100000 },
  };
  const settings = await memory.db.selectFrom('app_setting').select(['key', 'value']).execute();
  expect(Object.fromEntries(settings.map(({ key, value }) => [key, value]))).toEqual(Object.assign({}, ...Object.values(expected)));
});

describe('free_riders', () => {
  const OFF: Record<string, number> = { Tuấn: 0, Hoa: 3, Sính: 6, Páo: 1, Dũng: 0, Mai: 5, Lừ: 6 };
  // Phép tính của bản mẫu web khách (hàm isFree), để màn hình thật ra đúng xế như bản mẫu.
  const freeInPrototype = (start: string, days: number) => {
    const first = Date.parse(start) / 86_400_000;
    return Object.keys(OFF).filter((name) =>
      Array.from({ length: days }, (_, i) => (first + i - (OFF[name] ?? 0)) % 14).every((step) => step >= 3)).sort();
  };

  it('14 ngày liền, chuyến 1, 3 và 5 ngày đều ra đúng xế như bản mẫu; có ngày rảnh, có ngày bận', async () => {
    const [today] = await rowsOf(sql<{ day: string }>`SELECT current_date AS day`);
    const counts = new Set<number>();
    for (const days of [1, 3, 5]) {
      for (let i = 0; i < 14; i++) {
        const start = new Date(Date.parse(today?.day ?? '') + i * 86_400_000).toISOString().slice(0, 10);
        const riders = await rowsOf(sql<RiderProfileView>`
          SELECT * FROM free_riders((SELECT id FROM province WHERE code = 'HG'), ${start}::date, ${days}::int)`);
        expect(riders.map((rider) => rider.display_name).sort(), `${start}, ${days} ngày`).toEqual(freeInPrototype(start, days));
        counts.add(riders.length);
      }
    }
    expect(Math.max(...counts)).toBe(7);
    expect(Math.min(...counts)).toBeLessThan(5);
  });

  it('phòng nào cũng có đêm còn và đêm hết trong 14 ngày tới', async () => {
    expect(await rowsOf(sql`
      SELECT room_type_id FROM room_day WHERE day < current_date + 14 GROUP BY room_type_id
      HAVING bool_or(open_units > held_units) AND bool_or(open_units = 0)`)).toHaveLength(7);
  });
});

describe('ảnh và quyền dùng', () => {
  it('mọi ảnh, video khách có thể thấy đều có dòng media_credit', async () => {
    expect(await rowsOf(sql`
      SELECT storage_key FROM media WHERE sensitivity = 'public' AND id NOT IN (SELECT media_id FROM media_credit)`)).toEqual([]);
  });

  it('ảnh được dùng phải có người chụp, giấy phép và nguồn; tệp chưa rõ quyền thì chưa ai xác nhận', async () => {
    const credits = await memory.db.selectFrom('media_credit').innerJoin('media', 'media.id', 'media_id').selectAll('media_credit')
      .select('storage_key').execute();
    const usable = credits.filter((credit) => credit.basis !== 'unknown');
    expect(usable).toHaveLength(22);
    for (const credit of usable) {
      expect(credit.creator).not.toMatch(/chưa rõ/i);
      expect(credit.note).toMatch(/^(CC|Public domain).*https:\/\/commons\.wikimedia\.org\/\?curid=\d+$/);
      expect(credit.confirmed_by).not.toBeNull();
    }
    expect(credits.filter((credit) => credit.basis === 'unknown').map((credit) => [credit.storage_key, credit.confirmed_by, credit.confirmed_at]))
      .toEqual([['prototype/web-khach/vid/hero.mp4', null, null]]);
  });

  it('banner, bài viết và ảnh bìa tỉnh đều dùng ảnh đã rõ quyền', async () => {
    expect(await rowsOf(sql`
      SELECT c.basis FROM (SELECT media_id FROM banner UNION ALL SELECT cover_media_id FROM article UNION ALL SELECT cover_media_id FROM province) x
      JOIN media_credit c ON c.media_id = x.media_id AND c.basis <> 'unknown'`)).toHaveLength(7);
  });

  it('đường dẫn ảnh trỏ đúng tệp trong prototype', async () => {
    const files = await memory.db.selectFrom('media').select(['storage_key', 'checksum']).where('sensitivity', '=', 'public').execute();
    for (const file of files) {
      const content = readFileSync(new URL(`../../../${file.storage_key}`, import.meta.url));
      expect(createHash('sha256').update(content).digest('hex'), file.storage_key).toBe(file.checksum);
    }
  });
});

it('người và giấy tờ nhìn là biết giả, cột mã hóa chỉ có chữ giữ chỗ', async () => {
  expect(await rowsOf(sql`
    SELECT phone FROM (SELECT phone FROM account UNION SELECT contact_phone FROM partner UNION SELECT night_contact_phone FROM lodging
      UNION SELECT work_phone FROM staff) t WHERE phone NOT LIKE '+84000000%'`)).toEqual([]);
  expect(await rowsOf(sql`SELECT email FROM account WHERE email NOT LIKE '%@example.com'`)).toEqual([]);
  expect(await rowsOf(sql`
    SELECT DISTINCT value FROM (SELECT home_address_encrypted AS value FROM partner_person UNION ALL SELECT number_encrypted FROM payout_account
      UNION ALL SELECT number_encrypted FROM partner_document) t WHERE value IS NOT NULL`)).toEqual([{ value: 'GIU-CHO-CHUA-MA-HOA' }]);
});
