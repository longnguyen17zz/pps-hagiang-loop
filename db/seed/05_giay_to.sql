-- Mỗi đối tác đủ giấy theo required_document, đã đạt. Không có tệp ảnh nào thật sau các đường dẫn này.
-- number_encrypted là chữ giữ chỗ, number_hash để trống: cả hai chờ lớp mã hóa ở việc 3.3.
CREATE TEMP TABLE seed_document ON COMMIT DROP AS
SELECT s.n * 100 + row_number() OVER (PARTITION BY s.n ORDER BY r.document_type) AS n, s.n AS partner_n, r.document_type AS type,
  r.document_type IN ('vehicle_registration', 'insurance') AS of_vehicle
FROM seed_partner s JOIN required_document r ON r.partner_type = s.type;

INSERT INTO media (id, uploaded_by, kind, storage_key, sensitivity, checksum)
SELECT pg_temp.uid('media', 1000 + n), pg_temp.uid('account', 1), 'image',
  'gia/khong-co-tep/' || partner_n || '-' || type, 'sensitive', repeat('0', 64)
FROM seed_document;

INSERT INTO partner_document (id, partner_id, vehicle_id, type, number_encrypted, media_id, expires_at, result, checked_by, checked_at)
SELECT pg_temp.uid('partner_document', n),
  CASE WHEN NOT of_vehicle THEN pg_temp.uid('partner', partner_n) END,
  CASE WHEN of_vehicle THEN pg_temp.uid('vehicle', partner_n) END,
  type, CASE WHEN type <> 'portrait' THEN 'GIU-CHO-CHUA-MA-HOA' END, pg_temp.uid('media', 1000 + n),
  -- Bảo hiểm xe của Tuấn còn 18 ngày, theo prototype/web-van-phong, để thử việc nhắc trước 30 ngày.
  CASE WHEN type = 'insurance' AND partner_n = 1 THEN pg_temp.today() + 18
       WHEN type IN ('insurance', 'licence') THEN pg_temp.today() + 400 END,
  'passed', pg_temp.uid('staff', 1), pg_temp.today() - 60
FROM seed_document;
