-- Ba banner theo prototype/web-van-phong màn Q7, ba bài cẩm nang theo prototype/web-khach.
CREATE TEMP TABLE seed_banner ON COMMIT DROP AS
SELECT * FROM (VALUES
  (1, 'hero', 'home', 'plan', pg_temp.today() - 20, NULL, 'Đi Hà Giang cùng xế bản địa', 'Ride Hà Giang with a local rider'),
  (2, 'mp', 'province', 'province', pg_temp.today() - 5, pg_temp.today() + 40, 'Đèo Mã Pì Lèng mùa trời trong', 'Clear skies over Mã Pì Lèng'),
  -- Mẫu cho banner chờ tới ngày: chưa hiện trước 10/9/2027.
  (3, 'dg', 'home', 'news', date '2027-09-10', date '2027-10-15', 'Mùa lúa chín Du Già', 'Golden rice in Du Già')
) v(n, photo, page, link_to, starts_on, ends_on, title_vi, title_en);

INSERT INTO banner (id, province_id, page, media_id, link_to, starts_on, ends_on, is_active, sort, updated_by, updated_at)
SELECT pg_temp.uid('banner', b.n), pg_temp.uid('province', 1), page, pg_temp.uid('media', p.n), link_to, starts_on, ends_on, true, b.n,
  pg_temp.uid('account', 3), pg_temp.today() - 5
FROM seed_banner b JOIN seed_photo p ON p.key = b.photo;

INSERT INTO banner_text (banner_id, language, title)
SELECT pg_temp.uid('banner', n), 'vi', title_vi FROM seed_banner
UNION ALL
SELECT pg_temp.uid('banner', n), 'en', title_en FROM seed_banner;

INSERT INTO article (id, province_id, cover_media_id, status, published_at, updated_by, updated_at)
SELECT pg_temp.uid('article', a.n), pg_temp.uid('province', 1), pg_temp.uid('media', p.n), 'published', pg_temp.today() - days,
  pg_temp.uid('account', 3), pg_temp.today() - days
FROM (VALUES (1, 'mv2', 6), (2, 'mp', 15), (3, 'dg', 20)) a(n, photo, days) JOIN seed_photo p ON p.key = a.photo;

-- Bảng không có cột riêng cho câu tóm tắt của bản mẫu, nên đoạn đầu của bài là câu tóm tắt đó.
INSERT INTO article_text (article_id, language, title, body) VALUES
  (pg_temp.uid('article', 1), 'vi', 'Đi Hà Giang tháng 10 cần mang gì?',
$$Sáng và tối lạnh, trưa vẫn nắng.

Quần áo: một áo khoác gió, một áo ấm mỏng, áo mưa bộ. Mặc nhiều lớp để dễ cởi khi trời nắng lên.

Giày kín mũi, găng tay, khẩu trang. Ngồi sau xe máy lâu dễ lạnh tay chân.

Tiền mặt, thuốc riêng của bạn, sạc dự phòng. Trên đường rất ít ATM.$$),
  (pg_temp.uid('article', 1), 'en', 'What to pack for Hà Giang in October',
$$Cold mornings and nights, still sunny at noon.

Clothes: a windbreaker, a thin warm layer and a two-piece raincoat. Wear layers you can take off when the sun comes out.

Closed shoes, gloves and a face cover. Hands and feet get cold on the back of a motorbike.

Cash, your own medicine and a power bank. ATMs are rare on the road.$$),
  (pg_temp.uid('article', 2), 'vi', 'Đường đèo: những điều nên biết trước',
$$Giờ chạy, sóng điện thoại, thời tiết.

Nên tới chỗ nghỉ trước 18:00. Tối trên đèo có sương mù, đường khó nhìn.

Có đoạn không có sóng. Hãy lưu hồ sơ chuyến đi vào điện thoại trước khi khởi hành.

Mưa to thì chờ. Bạn được dừng hoặc đổi lộ trình bất cứ lúc nào.$$),
  (pg_temp.uid('article', 2), 'en', 'Mountain roads: what to know first',
$$Riding hours, phone signal and weather.

Reach your stay before 18:00. Fog comes down at night and the road is hard to see.

Some stretches have no signal. Save your trip file to your phone before you leave.

Wait out heavy rain. You can stop or change your route at any time.$$),
  (pg_temp.uid('article', 3), 'vi', 'Ba ngày thì nên đi những đâu?',
$$Một cách chia ngày vừa sức.

Ngày 1: thành phố Hà Giang, Quản Bạ, nghỉ ở Yên Minh.

Ngày 2: dinh họ Vương, Lũng Cú, Đồng Văn, qua đèo Mã Pì Lèng rồi nghỉ ở Mèo Vạc.

Ngày 3: Du Già rồi về lại thành phố.$$),
  (pg_temp.uid('article', 3), 'en', 'Where to go in three days',
$$One easy way to split the days.

Day 1: Hà Giang city, Quản Bạ, overnight in Yên Minh.

Day 2: Vương family palace, Lũng Cú, Đồng Văn, over Mã Pì Lèng to Mèo Vạc.

Day 3: Du Già, then back to the city.$$);

INSERT INTO article_place (article_id, place_id)
SELECT pg_temp.uid('article', a.n), pg_temp.uid('place', l.n)
FROM (VALUES (1, 'dv'), (1, 'mv'), (2, 'mp'), (2, 'nq'), (3, 'qb'), (3, 'lc'), (3, 'dg')) a(n, place)
JOIN seed_place l ON l.key = a.place;
