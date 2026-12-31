-- Vai trò và ma trận quyền, theo BA mục 10.2, 10.3 và câu trả lời của chủ dự án ngày 31/12/2026 trong docs/QUYET-DINH.md (thắng BA).
-- Dòng nào theo sổ quyết định thì có ghi "Sổ 31/12/2026". Đây là dữ liệu nền: máy chủ thật cũng cần, không phải dữ liệu giả.
-- Tài khoản chủ dự án, quản trị đầu tiên KHÔNG tạo ở đây.

INSERT INTO role (code, name, scope) VALUES
  ('customer', 'Khách', 'own'),
  ('partner', 'Đối tác', 'own'),
  ('office', 'Văn phòng', 'province'),
  ('admin', 'Quản trị', 'system'),
  ('owner', 'Chủ dự án', 'system'),
  ('privacy', 'Bảo vệ dữ liệu', 'system'),
  ('technical', 'Kỹ thuật', 'system'); -- Không có quyền nào: không xem dữ liệu thật.

-- Mỗi dòng của ma trận 10.3 là một nhóm, name giữ đúng chữ của BA. Hai nhóm cuối là sổ thêm.
-- Mức là mức cao nhất trong các trường mà nhóm đó cho người khác mở (mục 10.1 và 19); khóa bí mật, mã băm không tính vì không ai mở.
-- Riêng province_config: mục 19 ghi giá trần là công khai, nhưng ma trận không cho khách xem, nên lấy mức chặt hơn.
INSERT INTO data_resource (code, name, sensitivity) VALUES
  ('account', 'Tài khoản', 'private'),
  ('customer_profile', 'Hồ sơ khách', 'private'),
  ('emergency_contact', 'Liên hệ khẩn cấp', 'private'),
  ('document', 'Giấy tờ, thông tin cá nhân đối tác', 'sensitive'),
  ('payout_account', 'Tài khoản nhận cọc', 'sensitive'),
  ('listing', 'Hồ sơ, giá, lịch, phòng', 'public'),
  ('itinerary', 'Lộ trình', 'private'),
  ('card', 'Thẻ, phiếu', 'private'),
  ('deposit', 'Cọc, ảnh giao dịch', 'sensitive'),
  ('location', 'Vị trí', 'sensitive'),
  ('chat', 'Chat', 'private'),
  ('review', 'Đánh giá', 'public'),
  ('complaint', 'Khiếu nại, vi phạm', 'private'),
  ('advance', 'Khoản ứng trả', 'sensitive'),  -- Có ảnh chuyển tiền.
  ('incident', 'Sự cố, SOS', 'sensitive'),    -- Có vị trí.
  ('alert', 'Cảnh báo, điểm hỗ trợ', 'public'),
  ('content', 'Banner, bài viết, điểm dừng, ảnh, tin', 'public'),
  ('province_config', 'Cấu hình tỉnh', 'internal'),
  ('staff', 'Nhân viên, vai trò', 'internal'),
  ('log', 'Nhật ký', 'internal'),
  ('data_request', 'Yêu cầu về dữ liệu riêng', 'private'),
  ('metric', 'Số liệu tổng hợp', 'internal'),
  -- Sổ 31/12/2026. Bảng task chưa có câu trả lời nên chưa có nhóm, chưa ai có quyền.
  ('absence_report', 'Báo vắng', 'sensitive'),  -- Có giấy khám, ảnh bằng chứng.
  ('guest_note', 'Ghi chú về khách', 'private');

-- CÁCH ĐỌC BẢNG QUYỀN
-- Mỗi dòng là một quyền, mã là <resource>.<action>. Ô trống là không có quyền.
-- Được làm thì được xem. Hai ngoại lệ:
--   admin, account.hide: không có account.view. Sổ 31/12/2026 cho quản trị tìm theo tên, tên đăng nhập, email để vô hiệu hóa;
--     việc tìm này thuộc quyền account.hide, chỉ trả về tên, email, trạng thái, đủ để nhận đúng người.
--   partner, guest_note.create: viết xong không xem lại được, vì mục 19 ghi phần nhận xét "chỉ văn phòng xem".
-- create: thêm, gửi. update: sửa, hủy, xử lý. approve: duyệt, đồng ý, xác nhận. hide: ẩn, gỡ, khóa, vô hiệu hóa.
-- Không ô nào trong BA cho xuất dữ liệu nên không có quyền export.
--
-- CHỖ BA NÓI KỸ HƠN CẤU TRÚC BẢNG. Ở đây chọn mức chặt hơn, phần còn lại phần mềm phải kiểm thêm:
--  1. Dấu * (phải chọn lý do) đi theo từng ô, còn needs_reason đi theo quyền. Quy tắc chung:
--       cần lý do = condition là 'open_case', HOẶC needs_reason và condition là 'province' hay 'all'.
--     card.view, review.view, incident.view để needs_reason = false vì có vai trò được xem mà không cần lý do;
--     các ô có dấu * của ba quyền này đều là 'open_case' nên vẫn phải chọn lý do.
--     Ba ô BA không có dấu * nhưng theo quy tắc này cũng phải chọn lý do: itinerary.view và listing.update của office, chat.view của admin.
--  2. Văn phòng luôn chỉ trong tỉnh được gán, kể cả khi condition là 'open_case'. Người có staff_conflict với đối tác thì không được.
--  3. 'open_case' là vụ nào thì tùy ô:
--       office, listing.update: assist_grant còn hạn, đúng nhân viên, đúng scope ("sửa hộ khi có mã").
--       office, deposit: cọc đang đối chiếu hoặc có khiếu nại. Chỉ ghi kết luận (check_result, checked_by), không bấm "Đã nhận cọc" thay.
--       office, emergency_contact và location: đang có sự cố. office, chat: có khiếu nại hoặc sự cố.
--       admin, chat: chỉ tin bị báo cáo, không phải cả cuộc trò chuyện.
--       owner, emergency_contact và location: đã được báo SOS. owner, incident: quá 5 phút chưa ai nhận.
--       owner, document: khiếu nại được chuyển tới; kiểm tra định kỳ không có vụ, chỉ cho qua khi lý do là periodic_check.
--       owner, các ô còn lại: khiếu nại được chuyển tới. privacy: data_request đang xử lý của đúng người đó.
--  4. Có quyền không có nghĩa là thấy mọi trường:
--       partner, customer_profile: chỉ phần ở mục 10.4. customer, payout_account: chỉ sau khi đối tác đồng ý.
--       partner, province_config: chỉ giá trần. privacy, log: chỉ access_log.
--       partner, review.update: chỉ trả lời, một lần. customer và partner, alert.create: chỉ gửi tin báo, không đăng cảnh báo.
--       partner, document: chỉ chủ hồ sơ (partner_member.member_role = 'owner'). Người phụ giúp (helper) không xem giấy tờ (Sổ 31/12/2026).
--       admin, absence_report.view: xem đơn, không mở giấy khám (Sổ 31/12/2026).
--       owner, absence_report.view: xem đơn và mở được giấy khám (Sổ 31/12/2026, thắng mục 10.7). Một tài khoản có cả admin và owner thì theo owner.
--       partner, absence_report.create: gồm cả gửi bằng chứng sau, trong hạn của BR-31.
--  5. listing.hide là văn phòng, chủ dự án tạm ẩn hồ sơ đối tác, phải ghi hidden_reason. Đối tác tự ẩn hồ sơ của mình (BA mục 4.2) thuộc listing.update. Ngừng hợp tác là việc khác, vẫn theo complaint.approve.
--  6. BR-20: office không được có card.create, card.update, card.approve, deposit.create, deposit.approve, payout_account.create, payout_account.update.
WITH matrix (resource, action, needs_reason, customer, partner, office, admin, owner, privacy) AS (VALUES
  ('account',           'view',    true,  'own',          'own',          NULL,        NULL,        NULL,        'open_case'),
  ('account',           'update',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('account',           'hide',    true,  NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('customer_profile',  'view',    true,  'own',          'related_trip', 'open_case', NULL,        'open_case', 'open_case'),
  ('customer_profile',  'update',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('emergency_contact', 'view',    true,  'own',          'own',          'open_case', NULL,        'open_case', 'open_case'),
  ('emergency_contact', 'create',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('emergency_contact', 'update',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('document',          'view',    true,  NULL,           'own',          'province',  NULL,        'open_case', 'open_case'),
  ('document',          'create',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('document',          'approve', true,  NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('payout_account',    'view',    true,  'related_trip', 'own',          'province',  NULL,        'open_case', 'open_case'),
  ('payout_account',    'create',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('payout_account',    'update',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('payout_account',    'approve', true,  NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('listing',           'view',    false, 'all',          'own',          'province',  'all',       'all',       NULL),
  ('listing',           'create',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('listing',           'update',  false, NULL,           'own',          'open_case', NULL,        NULL,        NULL),
  ('listing',           'approve', false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  -- Sổ 31/12/2026: văn phòng và chủ dự án được tạm ẩn hồ sơ đối tác.
  ('listing',           'hide',    true,  NULL,           NULL,           'province',  NULL,        'all',       NULL),
  ('itinerary',         'view',    true,  'own',          'related_trip', 'open_case', NULL,        'open_case', 'open_case'),
  ('itinerary',         'create',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('itinerary',         'update',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('card',              'view',    false, 'own',          'own',          'province',  NULL,        'open_case', 'open_case'),
  ('card',              'create',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('card',              'update',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('card',              'approve', false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('deposit',           'view',    true,  'own',          'own',          'open_case', NULL,        'open_case', 'open_case'),
  ('deposit',           'create',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('deposit',           'update',  true,  NULL,           NULL,           'open_case', NULL,        NULL,        NULL),
  ('deposit',           'approve', false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('location',          'view',    true,  'related_trip', 'related_trip', 'open_case', NULL,        'open_case', 'open_case'),
  ('location',          'create',  false, 'related_trip', 'related_trip', NULL,        NULL,        NULL,        NULL),
  ('chat',              'view',    true,  'own',          'own',          'open_case', 'open_case', 'open_case', 'open_case'),
  ('chat',              'create',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('review',            'view',    false, 'all',          'all',          'province',  'all',       'all',       'open_case'),
  ('review',            'create',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('review',            'update',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('review',            'hide',    true,  NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('complaint',         'view',    false, 'own',          'own',          'province',  NULL,        'all',       NULL),
  ('complaint',         'create',  false, 'own',          NULL,           NULL,        NULL,        NULL,        NULL),
  ('complaint',         'update',  false, NULL,           'own',          'province',  NULL,        NULL,        NULL),
  ('complaint',         'approve', false, NULL,           NULL,           NULL,        NULL,        'all',       NULL),
  ('advance',           'view',    false, 'own',          'own',          'province',  NULL,        'all',       NULL),
  ('advance',           'create',  false, NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('advance',           'approve', false, NULL,           NULL,           NULL,        NULL,        'all',       NULL),
  ('incident',          'view',    false, 'own',          'own',          'province',  NULL,        'open_case', NULL),
  ('incident',          'create',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('incident',          'update',  false, NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('alert',             'view',    false, 'all',          'all',          'province',  'all',       'all',       NULL),
  ('alert',             'create',  false, 'own',          'own',          'province',  NULL,        NULL,        NULL),
  ('alert',             'update',  false, NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('alert',             'hide',    false, NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('content',           'view',    false, 'all',          'all',          'province',  'all',       'all',       NULL),
  ('content',           'create',  false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('content',           'update',  false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('content',           'hide',    false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('province_config',   'view',    false, NULL,           'province',     'province',  'all',       'all',       NULL),
  ('province_config',   'create',  false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('province_config',   'update',  false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('province_config',   'approve', false, NULL,           NULL,           NULL,        NULL,        'all',       NULL),
  ('staff',             'view',    false, NULL,           NULL,           NULL,        'all',       'all',       NULL),
  ('staff',             'create',  false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('staff',             'update',  false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('staff',             'hide',    false, NULL,           NULL,           NULL,        'all',       NULL,        NULL),
  ('staff',             'approve', false, NULL,           NULL,           NULL,        NULL,        'all',       NULL),
  ('log',               'view',    false, NULL,           NULL,           NULL,        'all',       'all',       'all'),
  ('data_request',      'view',    false, 'own',          'own',          NULL,        NULL,        'all',       'all'),
  ('data_request',      'create',  false, 'own',          'own',          NULL,        NULL,        NULL,        NULL),
  ('data_request',      'update',  false, NULL,           NULL,           NULL,        NULL,        NULL,        'all'),
  ('metric',            'view',    false, NULL,           'own',          'province',  'all',       'all',       NULL),
  -- Sổ 31/12/2026: văn phòng, quản trị xem báo vắng và ghi chú về khách; chủ dự án xem báo vắng (BR-32); chỉ văn phòng kết luận báo vắng. Phải chọn lý do: giấy khám phải ghi lượt mở (BA),
  -- ghi chú về khách thì BA không nói, lấy mức chặt hơn.
  -- Phần của đối tác theo BA: báo ốm, gửi bằng chứng (BR-31, màn X6, L6); viết nhận xét khách (mục 19, màn X8, L7).
  ('absence_report',    'view',    true,  NULL,           'own',          'province',  'all',       'all',       NULL),
  ('absence_report',    'create',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL),
  ('absence_report',    'approve', true,  NULL,           NULL,           'province',  NULL,        NULL,        NULL),
  ('guest_note',        'view',    true,  NULL,           NULL,           'province',  'all',       NULL,        NULL),
  ('guest_note',        'create',  false, NULL,           'own',          NULL,        NULL,        NULL,        NULL)
), added AS (
  INSERT INTO permission (code, resource, action, needs_reason)
  SELECT resource || '.' || action, resource, action, needs_reason FROM matrix
)
INSERT INTO role_permission (role_code, permission_code, condition)
SELECT cell.role_code, m.resource || '.' || m.action, cell.condition
FROM matrix m
CROSS JOIN LATERAL (VALUES
  ('customer', m.customer), ('partner', m.partner), ('office', m.office),
  ('admin', m.admin), ('owner', m.owner), ('privacy', m.privacy)
) cell(role_code, condition)
WHERE cell.condition IS NOT NULL;
