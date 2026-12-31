-- DỮ LIỆU GIẢ cho máy dev. Không để trong migrations nên không bao giờ lên máy chủ thật.
-- Chỉ `pnpm db:reset` nạp thư mục này, cả thư mục trong một giao dịch, theo thứ tự tên file.
-- Tên, giá, điểm dừng lấy từ prototype/web-khach; con số quy tắc lấy từ BA, ghi mã BR bên cạnh.
-- Người, số điện thoại (+84000…), biển số, giấy tờ, tài khoản đều bịa.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM account) THEN RAISE EXCEPTION 'Chỉ nạp dữ liệu giả vào cơ sở dữ liệu trống'; END IF;
END $$;
SET LOCAL TIME ZONE 'Asia/Ho_Chi_Minh';

-- UUIDv7 cố định theo loại và số thứ tự, để lần nào nạp cũng ra cùng id.
CREATE FUNCTION pg_temp.uid(kind text, n bigint) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$
  SELECT ('019b76da-a800-7' || substr(md5(kind), 1, 3) || '-8' || substr(md5(kind), 4, 3) || '-' || lpad(to_hex(n), 12, '0'))::uuid $$;
CREATE FUNCTION pg_temp.today() RETURNS date LANGUAGE sql STABLE AS $$
  SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date $$;

-- Người làm việc
INSERT INTO account (id, display_name, email, language, status, email_verified_at, failed_logins, created_at)
SELECT pg_temp.uid('account', n), name, email, 'vi', 'active', pg_temp.today() - 90, 0, pg_temp.today() - 90
FROM (VALUES
  (1, 'Lan', 'lan@example.com'),
  (2, 'Hùng', 'hung@example.com'),
  (3, 'Minh', 'minh@example.com'),
  (4, 'Chủ dự án (mẫu)', 'chu-du-an@example.com')
) v(n, name, email);

INSERT INTO staff (id, account_id, full_name, work_phone, status)
SELECT pg_temp.uid('staff', n), pg_temp.uid('account', n), name, '+8400000000' || n, 'working'
FROM (VALUES (1, 'Lan (mẫu)'), (2, 'Hùng (mẫu)'), (3, 'Minh (mẫu)')) v(n, name);

-- Bảy vai trò ở BA mục 10.2
INSERT INTO role (code, name, scope) VALUES
  ('customer', 'Khách', 'own'),
  ('partner', 'Đối tác', 'own'),
  ('office', 'Văn phòng', 'province'),
  ('admin', 'Quản trị', 'system'),
  ('owner', 'Chủ dự án', 'system'),
  ('data_protection', 'Bảo vệ dữ liệu', 'system'),
  ('technical', 'Kỹ thuật', 'system');

INSERT INTO province (id, code, name, status) VALUES (pg_temp.uid('province', 1), 'HG', 'Hà Giang', 'trial');

INSERT INTO account_role (id, account_id, role_code, province_id, granted_by, granted_at)
SELECT pg_temp.uid('account_role', n), pg_temp.uid('account', n), role_code,
  CASE WHEN role_code = 'office' THEN pg_temp.uid('province', 1) END, pg_temp.uid('account', 4), pg_temp.today() - 90
FROM (VALUES (1, 'office'), (2, 'office'), (3, 'admin'), (4, 'owner')) v(n, role_code);

INSERT INTO province_text (province_id, language, intro, season_note, safety_note) VALUES
  (pg_temp.uid('province', 1), 'vi',
   'Cao nguyên đá, đèo dốc và những phiên chợ vùng cao.',
   'Tháng 9 tới tháng 11 trời khô, lúa chín rồi tới mùa hoa. Tháng 6 tới tháng 8 hay mưa.',
   'Đường đèo dốc, sương mù về đêm. Nên dừng chạy trước 18:00.'),
  (pg_temp.uid('province', 1), 'en',
   'Karst plateau, high passes and mountain markets.',
   'September to November is dry, with ripe rice and then the flower season. June to August is often rainy.',
   'Steep mountain roads, fog at night. Stop riding before 18:00.');

-- Bộ quy tắc của tỉnh, đúng con số BA
INSERT INTO province_rule (id, province_id, max_deposit_percent, deposit_hours, group_deposit_hours,
  rider_reply_minutes, lodging_reply_minutes, rider_urgent_hours, rider_urgent_minutes, lodging_today_minutes,
  quiet_from, quiet_until, rider_cancel_hours, lodging_cancel_days, max_ride_hours, peak_increase_percent, effective_from, approved_by)
VALUES (pg_temp.uid('province_rule', 1), pg_temp.uid('province', 1),
  30, 24, 48,          -- BR-12
  240, 120, 48, 60, 30, '22:00', '06:00', -- BR-07
  48, 3,               -- mục 5.3
  8,                   -- BR-18
  20,                  -- mục 19, bảng province_rule
  pg_temp.today() - 90, pg_temp.uid('account', 4));

-- SỐ TẠM theo docs/QUYET-DINH.md ngày 31/12/2026: 750.000đ một ngày, mùa cao điểm 900.000đ. Chỉnh lại sau khảo sát thực tế.
-- Bảng peak_season cố ý để trống: chủ dự án báo ngày sau khảo sát. Tới lúc đó mọi ngày tính theo giá trần ngày thường.
INSERT INTO price_cap (id, province_id, vehicle_type, season, amount, valid_from, approved_by) VALUES
  (pg_temp.uid('price_cap', 1), pg_temp.uid('province', 1), 'motorbike', 'normal', 750000, pg_temp.today() - 90, pg_temp.uid('account', 4)),
  (pg_temp.uid('price_cap', 2), pg_temp.uid('province', 1), 'motorbike', 'peak', 900000, pg_temp.today() - 90, pg_temp.uid('account', 4));

-- Con số quy tắc không có cột riêng trong province_rule. Tên khóa do việc 3.2 đặt.
-- CHƯA CÓ ở đây: mức phạt đối tác trong BA mục 5.3 (tạm ẩn 14 ngày, tạm ẩn 30 ngày, đếm vi phạm trong 12 tháng). Thêm khi làm việc 7.2.
INSERT INTO app_setting (key, value, approved_by, changed_at)
SELECT key, value::jsonb, pg_temp.uid('account', 4), pg_temp.today() - 90
FROM (VALUES
  ('lodging_price_jump_percent', '30'),        -- BR-04
  ('price_change_interval_days', '7'),         -- BR-05
  ('price_confirm_interval_days', '30'),       -- BR-06
  ('room_requests_per_night', '3'),            -- BR-10
  ('no_deposit_within_hours', '24'),           -- BR-12
  ('advance_case_cap', '500000'),              -- BR-15
  ('advance_total_cap', '10000000'),           -- BR-15
  ('advance_total_months', '3'),               -- BR-15
  ('rest_reminder_hours', '2'),                -- BR-18
  ('review_window_days', '14'),                -- BR-19
  ('reconfirm_days_before', '3'),              -- BR-23
  ('reconfirm_call_from', '"20:00"'),          -- BR-23
  ('reconfirm_release_at', '"22:00"'),         -- BR-23
  ('no_show_transfer_only_months', '12'),      -- BR-24
  ('instant_calendar_stale_days', '7'),        -- BR-26
  ('instant_off_days', '30'),                  -- BR-26
  ('reply_reminder_elapsed_percent', '50'),    -- BR-27
  ('reply_office_call_left_percent', '25'),    -- BR-27
  ('reply_time_min_requests', '5'),            -- BR-27
  ('reply_time_window_days', '90'),            -- BR-27
  ('change_answer_hours', '2'),                -- BR-29
  ('calendar_confirm_days', '7'),              -- BR-30
  ('sick_call_minutes', '30'),                 -- BR-31
  ('absence_proof_days', '3'),                 -- BR-31
  ('sick_lock_days', '2'),                     -- BR-32
  ('absence_waiver_limit', '2'),               -- BR-32
  ('absence_waiver_months', '12'),             -- BR-32
  ('group_price_gap', '100000')                -- BR-35
) v(key, value);

INSERT INTO policy_version (id, kind, version, language, content, effective_at) VALUES
  (pg_temp.uid('policy_version', 1), 'partner_commitment', 'mau-1', 'vi',
   'BẢN GIẢ để thử phần mềm, chưa phải bản cam kết thật.', pg_temp.today() - 90);

-- Giấy phải nộp: xế, chủ nhà theo UC-01 trong BA. Ảnh chân dung của xế và giấy của quán theo prototype/web-van-phong.
INSERT INTO required_document (province_id, partner_type, document_type, mandatory)
SELECT pg_temp.uid('province', 1), partner_type, document_type, true
FROM (VALUES
  ('rider', 'id_card'), ('rider', 'portrait'), ('rider', 'licence'), ('rider', 'vehicle_registration'),
  ('rider', 'insurance'), ('rider', 'commune_registration'),
  ('lodging', 'id_card'), ('lodging', 'business_registration'), ('lodging', 'security_certificate'), ('lodging', 'fire_safety'),
  ('eatery', 'business_registration'), ('eatery', 'food_safety')
) v(partner_type, document_type);
