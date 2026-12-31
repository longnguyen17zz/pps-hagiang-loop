-- Xế, xe, giá. Giá, số năm, dòng xe, lời giới thiệu: bảng R trong prototype/web-khach.
CREATE TEMP TABLE seed_rider ON COMMIT DROP AS
SELECT * FROM (VALUES
  (1, 700000, 8,  'Honda XR 150',   'Đồng Văn – Mèo Vạc',  'Chạy đều tay, dừng nhiều chỗ chụp ảnh. Quen đường Đồng Văn, Mèo Vạc.'),
  (2, 650000, 5,  'Honda Winner X', NULL,                  'Xế nữ, đi chậm, hợp với khách đi một mình.'),
  (3, 600000, 10, 'Honda Wave 110', 'Đồng Văn – Lũng Cú',  'Người Đồng Văn, biết nhiều đường vào bản và chợ phiên.'),
  (4, 550000, 4,  'Honda Wave 110', 'Yên Minh – Du Già',   'Ít nói tiếng Anh, dùng chat có dịch. Giá mềm.'),
  (5, 700000, 7,  'Honda XR 150',   'Hà Giang – Quản Bạ',  'Từng chạy xe đường dài, có đồ sửa xe mang theo.'),
  (6, 600000, 3,  'Honda Winner X', 'Đồng Văn – Mèo Vạc',  'Xế nữ người Mèo Vạc, chạy êm, biết quán ngon.'),
  (7, 600000, 6,  'Honda XR 150',   'Mèo Vạc – Du Già',    'Quen đường Du Già và các đoạn đường khó.')
) v(n, day_price, years, model, route, intro);

INSERT INTO rider (id, partner_id, intro, riding_since)
SELECT pg_temp.uid('rider', n), pg_temp.uid('partner', n), intro, extract(year FROM pg_temp.today()) - years FROM seed_rider;

INSERT INTO rider_route (rider_id, route)
SELECT pg_temp.uid('rider', n), route FROM seed_rider WHERE route IS NOT NULL;

INSERT INTO vehicle (id, partner_id, type, model, plate, seats, status)
SELECT pg_temp.uid('vehicle', n), pg_temp.uid('partner', n), 'motorbike', model, '23-XX 000.0' || n, 1, 'active' FROM seed_rider;

-- Chỗ ở: ST, SI trong prototype/web-khach; loại phòng, số phòng theo L0 trong prototype/web-van-phong.
-- Riêng số phòng của Yên Minh Pine Homestay không có trong bản mẫu nào, tự đặt là 3.
-- "Chỗ ngủ nhà sàn" đã quy đổi: web-van-phong tính từng chỗ (1 người, 130.000–140.000đ, 3–4 chỗ),
-- ở đây gộp hai chỗ 140.000đ thành một phòng 2 người 280.000đ, còn 2 phòng, để khớp giá theo phòng của web-khach.
CREATE TEMP TABLE seed_lodging ON COMMIT DROP AS
SELECT * FROM (VALUES
  (11, 'homestay',   'Gần đường Trần Hưng Đạo, xã Yên Minh', 23.1172, 105.1437, ARRAY['hot_water', 'wifi', 'parking'], false),
  (12, 'guesthouse', 'Đường 19 Tháng 8, xã Đồng Văn',        23.2766, 105.3655, ARRAY['hot_water', 'wifi', 'heating'], false),
  (13, 'hotel',      'Quốc lộ 4C, đầu thị trấn, xã Mèo Vạc', 23.1692, 105.4099, ARRAY['hot_water', 'wifi'], false),
  (14, 'homestay',   'Cạnh suối Du Già, xã Du Già',          22.9305, 105.2262, ARRAY['hot_water', 'parking'], true),
  (15, 'homestay',   'Giữa cánh đồng Du Già, xã Du Già',     22.9342, 105.2195, ARRAY['parking'], true)
) v(n, kind, address, lat, lon, amenities, dinner);

INSERT INTO lodging (id, partner_id, kind, address, location, checkin_from, checkout_until, late_arrival, house_rules,
  night_contact_name, night_contact_phone)
SELECT pg_temp.uid('lodging', n), pg_temp.uid('partner', n), kind, address || ', tỉnh Tuyên Quang (Hà Giang cũ)',
  ST_MakePoint(lon, lat)::geography, '14:00', '11:00', true, 'Không hút thuốc trong nhà, giữ yên lặng sau 22:00',
  'Người nhà trực đêm (mẫu)', '+84000000' || 200 + n
FROM seed_lodging;

INSERT INTO lodging_amenity (lodging_id, amenity)
SELECT pg_temp.uid('lodging', n), unnest(amenities) FROM seed_lodging;

INSERT INTO extra_price (id, partner_id, kind, name, amount, is_active)
SELECT pg_temp.uid('extra_price', n), pg_temp.uid('partner', n), 'dinner', 'Bữa tối, mỗi người', 100000, true
FROM seed_lodging WHERE dinner;

CREATE TEMP TABLE seed_room ON COMMIT DROP AS
SELECT * FROM (VALUES
  (1, 11, 'Phòng đôi',       2, '1 giường đôi', true,  3, 450000, true,  'ym1'),
  (2, 12, 'Phòng đôi',       2, '1 giường đôi', true,  4, 550000, true,  'dv1'),
  (3, 12, 'Phòng gia đình',  4, '2 giường đôi', true,  2, 900000, true,  NULL),
  (4, 13, 'Phòng đôi',       2, '1 giường đôi', true,  6, 600000, true,  'mv1'),
  (5, 13, 'Phòng ba',        3, '3 giường đơn', true,  2, 800000, true,  NULL),
  (6, 14, 'Phòng riêng',     2, '1 giường đôi', true,  2, 400000, false, 'dg1'),
  (7, 15, 'Chỗ ngủ nhà sàn', 2, 'Đệm trải sàn', false, 2, 280000, false, 'dg2')
) v(n, partner_n, name, max_people, bed, private_bathroom, units, night_price, breakfast, photo);

INSERT INTO room_type (id, lodging_id, name, max_people, bed, private_bathroom, unit, total_units, is_active)
SELECT pg_temp.uid('room_type', n), pg_temp.uid('lodging', partner_n), name, max_people, bed, private_bathroom, 'room', units, true
FROM seed_room;

-- Giá. Ngày chờ vì thời tiết bằng nửa giá ngày, theo bản mẫu.
CREATE TEMP TABLE seed_price ON COMMIT DROP AS
SELECT n * 10 + 1 AS n, n AS partner_n, pg_temp.uid('rider', n) AS rider_id, NULL::uuid AS room_type_id, 'normal' AS kind, day_price AS amount FROM seed_rider
UNION ALL
SELECT n * 10 + 2, n, pg_temp.uid('rider', n), NULL, 'waiting_day', day_price / 2 FROM seed_rider
UNION ALL
SELECT 1000 + n, partner_n, NULL, pg_temp.uid('room_type', n), 'normal', night_price FROM seed_room;

INSERT INTO price_list (id, rider_id, room_type_id, kind, amount, valid_from, confirmed_at, created_by)
SELECT pg_temp.uid('price_list', n), rider_id, room_type_id, kind, amount, pg_temp.today() - 20, pg_temp.today() - 3,
  pg_temp.uid('account', 100 + partner_n)
FROM seed_price;

INSERT INTO price_include (price_id, item, included)
SELECT pg_temp.uid('price_list', n * 10 + 1), item, true FROM seed_rider CROSS JOIN unnest(ARRAY['fuel', 'rider_meals', 'rider_bed']) item
UNION ALL
SELECT pg_temp.uid('price_list', 1000 + n), 'tax', true FROM seed_room
UNION ALL
SELECT pg_temp.uid('price_list', 1000 + n), 'breakfast', breakfast FROM seed_room;

-- Quán: F, FG trong prototype/web-khach; món, giờ mở cửa theo EXTRA trong prototype/web-van-phong.
INSERT INTO eatery (id, partner_id, location, allergy_phrase_note)
SELECT pg_temp.uid('eatery', n), pg_temp.uid('partner', n), ST_MakePoint(lon, lat)::geography, note
FROM (VALUES
  (21, 23.2773, 105.3613, 'Có nội tạng, không có lạc'),
  (22, 23.1183, 105.1425, 'Có đậu nành'),
  (23, 23.1641, 105.408, 'Có lạc: báo trước khi gọi món')
) v(n, lat, lon, note);

INSERT INTO eatery_hour (eatery_id, weekday, opens_at, closes_at)
SELECT pg_temp.uid('eatery', n), weekday, opens_at::time, closes_at::time
FROM (VALUES (21, '06:00', '14:00'), (22, '10:00', '20:00'), (23, '06:30', '20:00')) v(n, opens_at, closes_at)
CROSS JOIN generate_series(1, 7) weekday;

INSERT INTO dish (id, eatery_id, name, name_en, price, confirmed_at, is_active)
SELECT pg_temp.uid('dish', n), pg_temp.uid('eatery', eatery_n), name, name_en, price, pg_temp.today() - 12, is_active
FROM (VALUES
  (1, 21, 'Thắng cố một bát', 'Local hotpot bowl', 80000, true),
  (2, 21, 'Mèn mén', 'Steamed corn', 25000, true),
  (3, 22, 'Cơm chay một người', 'Vegetarian set', 60000, true),
  (4, 23, 'Phở chua', 'Sour noodles', 45000, true),
  (5, 23, 'Phở chua thêm thịt', 'With extra meat', 60000, true),
  (6, 23, 'Nước lê', 'Pear drink', 20000, false)
) v(n, eatery_n, name, name_en, price, is_active);

INSERT INTO dish_tag (dish_id, tag) VALUES (pg_temp.uid('dish', 2), 'vegetarian'), (pg_temp.uid('dish', 3), 'vegetarian');
INSERT INTO dish_allergen (dish_id, allergen) VALUES
  (pg_temp.uid('dish', 3), 'soy'), (pg_temp.uid('dish', 4), 'peanut'), (pg_temp.uid('dish', 5), 'peanut');

-- Ảnh phòng, ảnh món. Xế chưa có ảnh: bản mẫu dùng ảnh cung đường và chữ cái đầu tên.
INSERT INTO media_link (id, media_id, room_type_id, dish_id, sort)
SELECT pg_temp.uid('media_link', 100 + r.n), pg_temp.uid('media', p.n), pg_temp.uid('room_type', r.n), NULL, 1
FROM seed_room r JOIN seed_photo p ON p.key = r.photo
UNION ALL
SELECT pg_temp.uid('media_link', 200 + d.n), pg_temp.uid('media', p.n), NULL, pg_temp.uid('dish', d.n), 1
FROM (VALUES (1, 'f1'), (3, 'f3'), (4, 'f4')) d(n, photo) JOIN seed_photo p ON p.key = d.photo;
