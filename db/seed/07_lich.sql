-- Lịch 180 ngày kể từ hôm nay. Bận hay trống tính theo ngày thật, nên nạp vào hôm nào cũng ra đúng lịch như bản mẫu.
-- Xế: mỗi người bận 3 ngày trong 14 ngày, lệch nhau theo bảng OFF trong prototype/web-khach.
INSERT INTO calendar_day (id, day, rider_id, kind)
SELECT pg_temp.uid('calendar_day', n * 100000 + (day - date '1970-01-01')), day, pg_temp.uid('rider', n), 'busy'
FROM (VALUES (1, 0), (2, 3), (3, 6), (4, 1), (5, 0), (6, 5), (7, 6)) v(n, shift)
CROSS JOIN (SELECT pg_temp.today() + i AS day FROM generate_series(0, 179) i) d
WHERE (day - date '1970-01-01' - shift) % 14 < 3;

-- Phòng: cứ 9 đêm thì 2 đêm chủ nhà không mở phòng nào, các đêm khác mở đủ.
-- held_units là 0 vì chưa có phiếu giữ phòng nào; số này phải đi cùng phiếu.
INSERT INTO room_day (room_type_id, day, open_units, held_units, updated_at)
SELECT pg_temp.uid('room_type', n), day, CASE WHEN (day - date '1970-01-01' + n * 2) % 9 < 2 THEN 0 ELSE units END, 0, pg_temp.today()
FROM seed_room CROSS JOIN (SELECT pg_temp.today() + i AS day FROM generate_series(0, 179) i) d;
