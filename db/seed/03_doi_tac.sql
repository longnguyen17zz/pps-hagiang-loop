-- 15 đối tác: 7 xế (1-7), 5 chỗ ở (11-15), 3 quán (21-23). Tài khoản của đối tác n có số 100 + n.
-- Cách nhận tiền, "Nhận ngay" theo dep, CASH, INS trong prototype/web-khach.
CREATE TEMP TABLE seed_partner ON COMMIT DROP AS
SELECT * FROM (VALUES
  (1,  'rider',   'Tuấn', 'Nguyễn Văn Tuấn (mẫu)', 'male',   'transfer_deposit', false),
  (2,  'rider',   'Hoa',  'Trần Thị Hoa (mẫu)',    'female', 'no_deposit',       true),
  (3,  'rider',   'Sính', 'Lù Mí Sính (mẫu)',      'male',   'cash_on_meeting',  false),
  (4,  'rider',   'Páo',  'Giàng Mí Páo (mẫu)',    'male',   'no_deposit',       false),
  (5,  'rider',   'Dũng', 'Hoàng Văn Dũng (mẫu)',  'male',   'transfer_deposit', false),
  (6,  'rider',   'Mai',  'Sùng Thị Mai (mẫu)',    'female', 'no_deposit',       false),
  (7,  'rider',   'Lừ',   'Vàng Mí Lừ (mẫu)',      'male',   'transfer_deposit', true),
  (11, 'lodging', 'Yên Minh Pine Homestay', 'Đỗ Thị Thông (mẫu)',    'female', 'transfer_deposit', true),
  (12, 'lodging', 'Đồng Văn Stone House',   'Lương Huy Bình (mẫu)',  'male',   'transfer_deposit', false),
  (13, 'lodging', 'Mèo Vạc Valley Lodge',   'Mua Thị Dính (mẫu)',    'female', 'cash_on_meeting',  false),
  (14, 'lodging', 'Du Già Stream Homestay', 'Nguyễn Thị Suối (mẫu)', 'female', 'no_deposit',       true),
  (15, 'lodging', 'Nhà Sàn Du Già',         'Hoàng Văn Già (mẫu)',   'male',   'no_deposit',       false),
  (21, 'eatery',  'Quán thắng cố Bà Mỷ', 'Vàng Thị Mỷ (mẫu)',    'female', 'no_deposit', false),
  (22, 'eatery',  'Cơm chay Yên Minh',   'Phạm Thị Thanh (mẫu)', 'female', 'no_deposit', false),
  (23, 'eatery',  'Phở chua Mèo Vạc',    'Sùng Thị Chở (mẫu)',   'female', 'no_deposit', false)
) v(n, type, display_name, legal_name, gender, payment_mode, instant_accept);

INSERT INTO partner (id, province_id, type, display_name, legal_name, contact_phone, status, payment_mode, instant_accept,
  calendar_checked_at, commitment_id, committed_at, created_at)
SELECT pg_temp.uid('partner', n), pg_temp.uid('province', 1), type, display_name, legal_name, '+84000000' || 100 + n, 'active',
  payment_mode, instant_accept, CASE WHEN type <> 'eatery' THEN pg_temp.today()::timestamptz END,
  pg_temp.uid('policy_version', 1), pg_temp.today() - 60, pg_temp.today() - 70
FROM seed_partner;

-- Quán không dùng app nên không có tài khoản.
INSERT INTO account (id, display_name, phone, language, status, phone_verified_at, failed_logins, created_at)
SELECT pg_temp.uid('account', 100 + n), CASE type WHEN 'rider' THEN display_name ELSE legal_name END, '+84000000' || 100 + n, 'vi', 'active',
  pg_temp.today() - 70, 0, pg_temp.today() - 70
FROM seed_partner WHERE type <> 'eatery';

INSERT INTO account_role (id, account_id, role_code, granted_at)
SELECT pg_temp.uid('account_role', 100 + n), pg_temp.uid('account', 100 + n), 'partner', pg_temp.today() - 70
FROM seed_partner WHERE type <> 'eatery';

INSERT INTO partner_member (partner_id, account_id, member_role, added_at)
SELECT pg_temp.uid('partner', n), pg_temp.uid('account', 100 + n), 'owner', pg_temp.today() - 70
FROM seed_partner WHERE type <> 'eatery';

-- Cột mã hóa: lớp mã hóa làm ở việc 3.3. Chỗ này chỉ là chữ giữ chỗ, giải mã sẽ lỗi, không phải dữ liệu.
INSERT INTO partner_person (account_id, full_name, gender, birth_date, home_address_encrypted, updated_at)
SELECT pg_temp.uid('account', 100 + n), legal_name, gender, '1990-01-01', 'GIU-CHO-CHUA-MA-HOA', pg_temp.today() - 70
FROM seed_partner WHERE type <> 'eatery';

INSERT INTO payout_account (id, partner_id, kind, bank, holder_name, holder, number_encrypted, number_last4, status, verified_by)
SELECT pg_temp.uid('payout_account', n), pg_temp.uid('partner', n), 'bank', 'Ngân hàng mẫu', legal_name, 'self',
  'GIU-CHO-CHUA-MA-HOA', '0000', 'verified', pg_temp.uid('staff', 1)
FROM seed_partner WHERE payment_mode = 'transfer_deposit';

INSERT INTO partner_language (partner_id, language)
SELECT pg_temp.uid('partner', n), 'vi' FROM seed_partner
UNION ALL
-- Bản mẫu có hai mức "Nói tiếng Anh tốt" (Tuấn, Hoa, Dũng) và "cơ bản" (Sính, Mai, Lừ). Bảng chỉ ghi có nói hay không.
SELECT pg_temp.uid('partner', n), 'en' FROM seed_partner WHERE display_name IN ('Tuấn', 'Hoa', 'Dũng', 'Sính', 'Mai', 'Lừ')
UNION ALL
SELECT pg_temp.uid('partner', n), 'hmn' FROM seed_partner WHERE display_name IN ('Sính', 'Páo');
