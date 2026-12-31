-- Ảnh, quyền dùng ảnh và 11 điểm dừng kèm thời gian dừng.
-- storage_key là đường dẫn trong kho code, để màn hình thử lấy được đúng ảnh của bản mẫu.
-- Người chụp, giấy phép: theo mục "Nguồn ảnh" cuối trang prototype/web-khach. Danh sách đó không ghi ảnh nào của ai,
-- nên ngày 31/12/2026 đã đối chiếu từng ảnh với trang Wikimedia Commons có số curid bên dưới.
--
-- CHỈ DÙNG CHO MÁY DEV, KHÔNG MANG SANG BẢN THẬT:
--   ym1, mv2 chụp ở Mai Châu, dg1 chụp ở Ba Bể, không phải Hà Giang.
--   f4 là ảnh bún bò, đang gắn tạm cho món phở chua.
CREATE TEMP TABLE seed_photo ON COMMIT DROP AS
SELECT * FROM (VALUES
  (1,  'hero',  '9f3b0eac51ba4ea4a9243a0e7f1539948c6cd9d922ea2c5a2f0fa473ecd58d67', 'Benjamin Smith',     'CC BY-SA 4.0',  132251902),
  (2,  'grand', '5216c3d81d7507f9da571356f2f5b1f97fd33be20f949d44c29bbc41e61cea20', 'NKSTTSSHNVN',        'CC BY-SA 4.0',  116879522),
  (3,  'hg',    '23ac9e106f6a3b835e132a046bb0386427b5386e05e69b12be96752c1c9f3cb8', 'Idan Robbins',       'CC BY-SA 4.0',  35699141),
  (4,  'qb',    '91ad9b972af61e1f84945bedbef9bf1cd091ed650528a61bec9f3af85cfecf0c', 'Thái Nhi',           'Public domain', 16977184),
  (5,  'ym',    '88ed4fcdd4099462e6907c9e68fcbb8180013b2eb1454b9c0dc33bb56d95ba21', 'BacLuong',           'Public domain', 68784856),
  (6,  'pc',    'be51476f45bc405a6d7b0d0cb793addcfce6b0438ae2d7005b11126fe29f9e53', 'BacLuong',           'Public domain', 89278852),
  (7,  'vm',    'ea6d72ca061cc38b6285809e95c27b1fc189a0014fba7440fb0350ee8d702e86', 'Daniel Berthold',    'CC BY-SA 3.0',  11430167),
  (8,  'lc',    '39c48d7e3df83d971be9ee11e9591c2aba36a5f226d1c8a4a1002b0058892c43', 'Zennysmile',         'CC BY-SA 4.0',  50428673),
  (9,  'dv',    'fb1e94c447143be5839eabb1e1074cf86bb97bf02e835ccebe05e879df722374', 'trungydang',         'CC BY 3.0',     59880333),
  (10, 'mp',    '9f641d2c866edd653a22885bcd816117341ab9e1aba4307c1d4849e8494ad800', 'Khánh Hmoong',       'CC BY 2.0',     183402455),
  (11, 'nq',    '699976c9203bc582c235e5426723a54bb13241ce737e6903e8a6da7300130f81', 'Benjamin Smith',     'CC BY-SA 4.0',  132255318),
  (12, 'mv',    '61f7f106be974ab4fbc6923def577a07a89279d5b7af4e23c1e18958a34b67ba', 'Khoitran1957',       'CC BY-SA 4.0',  81549649),
  (13, 'dg',    '197124b1159e696be6d00099393aae4462e9b804cf7e39eec24c9fa6a46991c5', 'NKSTTSSHNVN',        'CC BY-SA 4.0',  127371363),
  (14, 'ym1',   '02e64e631f8fe60e58a6c3b98d3b303a532d4a472500fbe7a4366dde044cd9f3', 'Jos Dielis',         'CC BY 2.0',     4731769),
  (15, 'dv1',   'd4ef9335229cef92e7996348fcee6d43ed096cfe5c0422bf49e10c8fff168fb7', 'Benjamin Smith',     'CC BY-SA 4.0',  132255306),
  (16, 'mv1',   'fa7c59ddfaedfa0bb2b741e12165419ec33fbf21818d857a70dcc0b8f44771a8', 'Vuong Tri Binh',     'CC BY-SA 4.0',  63512072),
  (17, 'mv2',   'bd1aa253cdf2401d1dbdec3a32c459fc41c7e5ddaea4604cc0b50089c743cd96', 'Franzfoto',          'CC BY-SA 3.0',  18009811),
  (18, 'dg1',   '25548c3a5be8df3dcc1da335f1c94f20ca86ed1d44e1a8c1aead89a8e8bf9902', 'Ba Be National Park', 'CC BY-SA 3.0', 33168688),
  (19, 'dg2',   'df4442de18a3f0f16f101b0198e402180c63e4aa67aef3c82e60a63195432b1a', 'NKSTTSSHNVN',        'CC BY-SA 4.0',  127371363),
  (20, 'f1',    '93b3bba5ae1ba73103af70d0a2dc2fd3181bacdf96b013e9759d78a07a5d4926', 'Zennysmile',         'CC BY-SA 4.0',  50428677),
  (21, 'f3',    'd1f3cda827ed98d5764a3b9af7d7f562d1202efd6b34579ce1a4a0ca2380537b', 'Phương Huy',         'CC BY-SA 4.0',  128975439),
  (22, 'f4',    'b442351ae6e869df843839d83e41f43198d3aefb5317d3abb338043e97d29e4d', 'Andy Li',            'CC0',           164772742)
) v(n, key, checksum, creator, licence, curid);

INSERT INTO media (id, uploaded_by, kind, storage_key, sensitivity, checksum)
SELECT pg_temp.uid('media', n), pg_temp.uid('account', 3), 'image', 'prototype/web-khach/img/' || key || '.jpg', 'public', checksum
FROM seed_photo;

-- XÁC NHẬN GIẢ: confirmed_by là tài khoản mẫu "Minh", confirmed_at là ngày đối chiếu ghi ở đầu file.
-- Lên máy thật phải có người thật xem lại quyền từng ảnh rồi tự xác nhận.
INSERT INTO media_credit (media_id, creator, basis, note, confirmed_by, confirmed_at)
SELECT pg_temp.uid('media', n), creator, 'open_licence',
  licence || ', đã cắt khung, https://commons.wikimedia.org/?curid=' || curid, pg_temp.uid('account', 3), '2026-12-31'
FROM seed_photo;

-- Phim nền của bản mẫu không ghi nguồn: để "chưa rõ" thì khách không được thấy.
INSERT INTO media (id, uploaded_by, kind, storage_key, sensitivity, checksum) VALUES
  (pg_temp.uid('media', 23), pg_temp.uid('account', 3), 'video', 'prototype/web-khach/vid/hero.mp4', 'public',
   'ae705e2d737dc004a9a8249943cd6b64d6450c88eb89d2115ce6c7ba50894f1b');
INSERT INTO media_credit (media_id, creator, basis, note) VALUES
  (pg_temp.uid('media', 23), 'Chưa rõ', 'unknown', 'Bản mẫu không ghi ai quay, được dùng hay không.');

UPDATE province SET cover_media_id = pg_temp.uid('media', 2) WHERE id = pg_temp.uid('province', 1);

-- Ưu tiên, số phút dừng, tọa độ, mô tả: bảng D và G trong prototype/web-khach.
-- Thành phố Hà Giang là nơi xuất phát, bản mẫu không xếp ưu tiên; để "worth" vì bảng bắt buộc phải có.
CREATE TEMP TABLE seed_place ON COMMIT DROP AS
SELECT * FROM (VALUES
  (1, 'hg', 'town', 'worth', 0, 22.8233, 104.9836, 'Thành phố Hà Giang', 'Hà Giang city',
   'Điểm bắt đầu và kết thúc. Rút tiền mặt, mua thuốc, đổ xăng ở đây.', 'Start and finish. Get cash, medicine and fuel here.',
   'Trên đường rất ít ATM', 'ATMs are rare on the road'),
  (2, 'qb', 'viewpoint', 'worth', 30, 23.0493, 104.993, 'Cổng trời Quản Bạ', 'Quản Bạ Heaven Gate',
   'Đứng trên đèo nhìn xuống Núi Đôi và thị trấn Tam Sơn.', 'Look down from the pass over the twin hills and Tam Sơn town.',
   'Sáng sớm hay có sương', 'Often misty early in the morning'),
  (3, 'ym', 'town', 'if_time', 30, 23.1185, 105.141, 'Yên Minh', 'Yên Minh',
   'Rừng thông và ruộng bậc thang, chỗ nghỉ trưa hợp lý.', 'Pine forest and terraced fields, a handy lunch stop.',
   'Có bệnh viện, ATM, cây xăng', 'Has a hospital, ATM and fuel'),
  (4, 'pc', 'village', 'if_time', 45, 23.1864, 105.1968, 'Phố Cáo', 'Phố Cáo',
   'Làng người Mông với nhà tường đất, mái ngói, hàng rào đá.', 'Hmong village with earth walls, tiled roofs and stone fences.',
   'Xin phép trước khi chụp người', 'Ask before photographing people'),
  (5, 'vm', 'museum', 'worth', 60, 23.2562, 105.2621, 'Dinh thự họ Vương', 'Vương family palace',
   'Nhà của thủ lĩnh người Mông, dựng bằng gỗ và đá đầu thế kỷ 20.', 'Home of a Hmong leader, built of wood and stone in the early 1900s.',
   'Có bán vé vào cửa', 'Entry ticket needed'),
  (6, 'lc', 'viewpoint', 'worth', 90, 23.3635, 105.3163, 'Cột cờ Lũng Cú', 'Lũng Cú flag tower',
   'Cột cờ gần cực Bắc, leo bậc thang lên nhìn sang biên giới.', 'Flag tower near the northern tip. Climb the steps for border views.',
   'Đường vòng, tốn thêm nửa buổi', 'A detour that takes about half a day'),
  (7, 'dv', 'town', 'must', 90, 23.2784, 105.3615, 'Phố cổ Đồng Văn', 'Đồng Văn old quarter',
   'Khu nhà cổ và chợ giữa thung lũng đá.', 'Old houses and a market in a valley of rock.',
   'Chợ phiên sáng Chủ nhật', 'Weekly market on Sunday morning'),
  (8, 'mp', 'viewpoint', 'must', 60, 23.2406, 105.4121, 'Đèo Mã Pì Lèng', 'Mã Pì Lèng pass',
   'Đèo dài khoảng 20 km, cao khoảng 1.200 m, nhìn thẳng xuống sông Nho Quế.', 'A pass about 20 km long and 1,200 m high, right above the Nho Quế river.',
   'Đẹp nhất sáng sớm và chiều muộn', 'Best light early and late in the day'),
  (9, 'nq', 'viewpoint', 'must', 150, 23.2282, 105.43, 'Sông Nho Quế', 'Nho Quế river',
   'Xuống bến đi thuyền qua hẻm Tu Sản.', 'Go down to the pier for a boat through Tu Sản canyon.',
   'Đường xuống bến dốc, tránh ngày mưa', 'Steep road to the pier, avoid rainy days'),
  (10, 'mv', 'town', 'worth', 45, 23.1644, 105.4088, 'Mèo Vạc', 'Mèo Vạc',
   'Thị trấn dưới chân núi, chỗ nghỉ đêm sau đèo Mã Pì Lèng.', 'A town ringed by mountains, a good overnight after the pass.',
   'Chợ phiên Chủ nhật', 'Weekly market on Sunday'),
  (11, 'dg', 'village', 'worth', 90, 22.9323, 105.2232, 'Du Già', 'Du Già',
   'Thung lũng lúa, nhà sàn và thác nước, yên tĩnh.', 'Rice valley, stilt houses and a waterfall, very quiet.',
   'Không thấy ATM trên bản đồ', 'No ATM shown on the map')
) v(n, key, kind, priority, stay_minutes, lat, lon, name_vi, name_en, about_vi, about_en, tip_vi, tip_en);

INSERT INTO place (id, province_id, name, kind, location, priority, stay_minutes, checked_by, checked_at, is_active)
SELECT pg_temp.uid('place', n), pg_temp.uid('province', 1), name_vi, kind, ST_MakePoint(lon, lat)::geography, priority, stay_minutes,
  pg_temp.uid('staff', 1), pg_temp.today() - 12, true
FROM seed_place;

-- Bảng không có cột riêng cho câu "Lưu ý" của bản mẫu, nên để thành đoạn thứ hai của mô tả.
INSERT INTO place_text (place_id, language, name, description)
SELECT pg_temp.uid('place', n), 'vi', name_vi, about_vi || E'\n\n' || tip_vi FROM seed_place
UNION ALL
SELECT pg_temp.uid('place', n), 'en', name_en, about_en || E'\n\n' || tip_en FROM seed_place;

-- Bộ ảnh từng điểm, đúng thứ tự bảng GL trong bản mẫu
INSERT INTO media_link (id, media_id, place_id, sort)
SELECT pg_temp.uid('media_link', row_number() OVER (ORDER BY l.n, x.sort)), pg_temp.uid('media', p.n), pg_temp.uid('place', l.n), x.sort
FROM seed_place l
CROSS JOIN LATERAL (
  SELECT l.key AS photo, 1 AS sort
  UNION ALL
  SELECT g.photo, 2 FROM (VALUES ('mp', 'nq'), ('nq', 'mp'), ('dv', 'vm'), ('mv', 'mv2')) g(place, photo) WHERE g.place = l.key
) x
JOIN seed_photo p ON p.key = x.photo;
INSERT INTO media_link (id, media_id, place_id, sort) VALUES
  (pg_temp.uid('media_link', 99), pg_temp.uid('media', 23), pg_temp.uid('place', 8), 3);
