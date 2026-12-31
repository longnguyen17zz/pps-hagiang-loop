# Kế hoạch code Rider Trip

**Mã việc giống cột "Số" trong sheet tiến độ** ("Rider Trip: tiến độ triển khai"). Ngày lấy từ sheet ngày 30/12/2026. Dời lịch thì sửa sheet trước, rồi sửa cột "Ngày" ở đây.

Việc phụ chỉ có trong file này, không có trên sheet: mã đuôi `.0` (chuẩn bị đầu giai đoạn), có chữ `b` (phần việc của subagent khác) và `soát`.

Trạng thái: `[ ]` chưa làm, `[~]` đang làm, `[x]` đã qua `soat-loi`. "Sau" là việc phải xong trước. Mỗi subagent một thư mục nên các việc khác subagent chạy cùng lúc được, tối đa 3.

| Giai đoạn | Làm gì | Từ ngày | Tới ngày | Dữ liệu |
|---|---|---|---|---|
| 3 | Phần nền | 4/1 | 15/1 | Giả |
| 4 | Đăng ký cho xế, chủ nhà | 18/1 | 17/2 | Giả |
| 5 | Chọn chuyến cho khách | 15/2 | 5/3 | Giả |
| 6 | Đặt xế, đặt phòng. Cổng A | 8/3 | 19/3 | Giả |
| 7 | Cọc, đi chuyến, cầu cứu. Cổng B | 22/3 | 20/4 | Giả tới 13/4, từ 14/4 có người thật dùng thử |
| 8 | Hoàn thiện, kiểm tra lần cuối | 8/4 | 29/4 | Giả, thêm của người dùng thử |
| | Mở cho khách thật. Cổng C | 4/5 | | Thật |

Nghỉ Tết 4/2 – 10/2. **Trước 14/4 không nhập thông tin của xế, chủ nhà hay khách thật vào hệ thống.**

## Giai đoạn 3. Phần nền

Làm lần lượt, chưa chạy song song.

| | Mã | Việc | Subagent | Ngày | Sau | Đạt khi |
|---|---|---|---|---|---|---|
| [x] | 3.1 | Kho code, pnpm, lint, typecheck, Docker chạy PostgreSQL + PostGIS và Redis, kiểm tra tự động khi đẩy code, file `.env.example` | ha-tang | 4/1–6/1 | – | Máy mới tải về, chạy theo README là lên |
| [x] | 3.2 | Chạy migration trên Docker, sinh kiểu cho Kysely, dữ liệu giả: Hà Giang, 7 xế, 5 chỗ ở, 3 quán, các điểm đến kèm thời gian dừng, 3 banner, 3 bài cẩm nang | co-so-du-lieu | 6/1–8/1 | 3.1 | `cd db && npm test` vẫn 92/92; tạo lại được từ đầu bằng một lệnh |
| [x] | 3.3 | Khung NestJS: cấu hình, lỗi thống nhất, `Clock`, Redis và BullMQ, phân quyền theo vai trò và tỉnh, nhật ký, lưu file mã hóa. `packages/contracts`: đặt tên, phân trang, mã lỗi, xuất OpenAPI | be-nestjs | 8/1–13/1 | 3.2 | Kiểm thử mẫu cho quyền, nhật ký, tua giờ, tắt Redis giữa chừng; web gọi được API mẫu có kiểu đầy đủ |
| [x] | 3.4 | `packages/ui`: màu, chữ, khoảng cách khai báo một chỗ trong `tokens` cho cả web và app; nút, thẻ lấy từ `prototype/web-khach/` và `brand/`; khung hai ngôn ngữ; kiểm tra chữ cấm | web-khach | 13/1–15/1 | 3.3 | Đổi một màu trong `tokens` thì đổi ở mọi nơi; gõ chữ "tour" thì kiểm tra báo lỗi |
| [x] | 3.soát | Soát cả phần nền | soat-loi | 15/1 | 3.4 | Không còn lỗi mức nặng |

## Giai đoạn 4. Đăng ký cho xế, chủ nhà

UC-01, UC-02, UC-14, một phần UC-17. Xong thì nộp, duyệt, đặt giá, mở lịch được bằng dữ liệu giả.

| | Mã | Việc | Subagent | Ngày | Sau | BR, TC |
|---|---|---|---|---|---|---|
| [ ] | 4.0 | Hợp đồng API của giai đoạn | be-nestjs | 18/1 | 3.soát | – |
| [ ] | 4.0b | Truy vấn, chỉ mục, dữ liệu giả thêm. Tách chữ của món ăn (`dish.name_en`) và cảnh báo đường (`road_alert.body_vi`, `body_en`) thành mỗi ngôn ngữ một dòng; làm giống vậy với giới thiệu của xế, nội quy và đường vào chỗ ở, tên phòng, phụ phí, điểm hỗ trợ | co-so-du-lieu | 18/1 | 4.0 | – |
| [ ] | 4.0c | Bảng, thẻ trang, hộp thoại, phân trang cho web văn phòng trong `packages/ui`, theo bản mẫu | web-khach | 18/1–20/1 | 3.soát | – |
| [ ] | 4.1 | Đăng nhập email, Google, Apple; nhân viên đăng nhập hai bước; khóa, vô hiệu hóa, đăng xuất mọi máy | be-nestjs | 18/1–22/1 | 4.0 | TC-21, TC-32 |
| [ ] | 4.2 | Hồ sơ đối tác gồm cả quán ăn, thông tin cá nhân (`partner_person`), giấy tờ mã hóa, các bước duyệt, nhắc giấy hết hạn | be-nestjs | 21/1–27/1 | 4.1 | TC-20 |
| [ ] | 4.3 | Giá, giá trần, lịch xế, số phòng, công tắc "Nhận ngay" | be-nestjs | 26/1–2/2 | 4.2 | BR-03 tới BR-06, BR-08; TC-03 |
| [ ] | 4.4 | App đối tác X1 tới X4, L1 tới L4 | app-di-dong | 20/1–3/2 | 4.0 | BR-30 |
| [ ] | 4.5 | Web văn phòng: đăng nhập, V2 (ba danh sách xế, chỗ ở, quán ăn; thêm quán ăn; hồ sơ chi tiết có mục Cá nhân), V3, Q1, Q3 theo BA mục 12.7 | web-van-phong | 20/1–3/2 | 4.0, 4.0c | BR-20; TC-20 |
| [ ] | 4.5b | API cho 4.5: cấu hình tỉnh, nhân viên, quyền; làm hộ khi đối tác đọc mã | be-nestjs | 28/1–3/2 | 4.2 | BR-20; TC-19 |
| [ ] | 4.6 | Tự đóng vai 5 xế, 5 chủ nhà bằng hồ sơ giả: nộp, duyệt, đặt giá, mở lịch; nhập sai, xem trộm, giá quá trần | kiem-thu | 11/2–17/2 | 4.1–4.5b | TC-03, 19, 20, 21, 32 |
| [ ] | 4.soát | Soát giai đoạn 4 | soat-loi | 17/2 | 4.6 | – |

App và web dùng dữ liệu giả theo hợp đồng 4.0 tới khi API xong.

### Việc thêm, tìm thấy khi soát phần nền (3.soát)

Người làm mã nào thì làm luôn phần của mã đó. Chi tiết và cách tái hiện do phiên chính đưa khi giao việc.

| Mã | Phải làm thêm |
|---|---|
| 4.0 | Khung quyền cho tạo mới, danh sách, bản ghi không thuộc đối tác hay tỉnh, và làm hộ (`access.ts` hiện chỉ mở được một bản ghi có đối tác). Đối tác xem được giá trần tỉnh mình: `decide` đang luôn từ chối vì đối tác không có `province_id`. Tải ảnh lên, trả ảnh về trong hợp đồng. Mã lỗi trùng (409). Hộp thư đi cho email, SMS, thông báo, ghi cùng giao dịch. Hàm tạo UUIDv7. Hàm đổi trạng thái luôn ghi `status_history`. Một chỗ đọc `province_rule`, `price_cap`, `app_setting`. Cách dùng `request_key` |
| 4.0b | Khóa thêm mã QR, giấy ủy quyền, loại và chủ của tài khoản nhận tiền đã duyệt (hiện vẫn đổi được). Email duy nhất không phân biệt hoa thường. Chặn hai giá cùng ngày bắt đầu, chặn xóa giá. Giá trong khung xem nhận ngày từ ngoài thay cho `current_date`. Khóa `policy_version` đã áp dụng, `advance` đã duyệt. Trần ứng tiền đọc từ `app_setting`. `cases.json` ghi tên ràng buộc mong đợi, bù ca còn thiếu |
| 4.1 | `verification_code` cần giờ tạo để hạn chế gửi dồn. Kiểm thử còn thiếu: tài khoản `soft_deleted` không giữ phiên, đếm lượt gọi theo từng địa chỉ mạng |
| 4.4 | Luật chữ chặn câu xin quyền viết trong `app.config.ts`: chốt chỗ để câu này. Thử trên điện thoại thật thì máy không tới được `127.0.0.1`: ghi cách nối vào README. Phông chữ dạng TTF. Luật lint cho React hooks |
| 4.5 | Next.js: tắt việc tự tạo `AGENTS.md` trong app; lệnh `typecheck` phải tự sinh `next-env.d.ts` trước, vì CI chạy typecheck trước build |
| 4.0, 4.4, 4.5, 5.5 | Nội dung động: hợp đồng và màn nhập có ô cho cả bảy ngôn ngữ, lấy từ một danh sách chung, đánh dấu tiếng nào còn thiếu. Danh sách tiếng nhập được tách khỏi danh sách tiếng đang mở cho khách. Bài viết chỉ bắt buộc Việt và Anh |
| 5.3 | Chặn hai hội thoại trùng khách, trùng đối tác khi chưa có chuyến |
| 5.5, 6.4, 7.7, 8.4 | Vẽ và duyệt màn con còn thiếu (BA mục 12.7) trước: Q2 trước 24/2; V1 (giao việc cho người khác) trước 10/3; V4, V6, V7 trước 29/3; V5, Q4, Q5, Q6 trước 8.4. Chưa có việc nào nhận: lịch trực của Q3 (BA ghi lượt 3); chi tiết một chuyến, hồ sơ khách, khóa và mở tài khoản (BA ghi lượt 2) |
| 7.0 | `request_key` cho `incident`, `deposit`, `deposit_proof`: máy mất sóng tự gửi lại không được tạo hai vụ SOS |
| 7.3 | TC-30: tài khoản bị vô hiệu hóa giữa chuyến vẫn phải bấm được SOS, trong khi phiên hiện bị cắt hẳn |
| 8.5 | Đặt đúng `TRUSTED_PROXIES`: sai thì vượt được giới hạn gọi, hoặc mọi khách chung một hạn mức |
| Mở ngôn ngữ mới | Chữ cấm và cách tách từ riêng cho từng tiếng (Trung không có dấu cách; Hàn, Nga, Đức biến đổi và ghép từ; Pháp "tour" còn nghĩa khác). Phông cho chữ Nga, Trung, Hàn. Số nhiều từng tiếng. Chỉ nạp ngôn ngữ đang xem |

## Giai đoạn 5. Chọn chuyến cho khách

UC-03, UC-04, UC-15. Xong thì khách xem và nhắn tin được, chưa gửi yêu cầu.

| | Mã | Việc | Subagent | Ngày | Sau | BR, TC |
|---|---|---|---|---|---|---|
| [ ] | 5.0 | Hợp đồng API của giai đoạn | be-nestjs | 15/2 | 4.6 | – |
| [ ] | 5.0b | Điểm đến, tìm theo khoảng cách, kiểm tốc độ `free_riders` | co-so-du-lieu | 15/2–17/2 | 5.0 | BR-34 |
| [ ] | 5.1 | Lộ trình, km và giờ từ OSRM, giờ tới từng điểm (giờ xuất phát + chạy + dừng + nghỉ trưa 1 giờ; tính ra, không lưu), báo tới sau 18:00, báo đi vòng thêm từ 5 km và thứ tự gọn nhất, đếm xế rảnh, gợi ý nhóm xế | be-nestjs | 15/2–24/2 | 5.0b | BR-18, 21, 34, 35; TC-43, 44, 45, 46 |
| [ ] | 5.2 | Web khách K1 tới K5, K8. K1 đọc banner, ảnh bìa, bài giới thiệu, cẩm nang từ dữ liệu, không viết cứng. K2: mỗi ngày một thẻ đúng như bản mẫu (ảnh, km, giờ đi và tới, ăn trưa, nghỉ đêm; mở ra là lịch theo giờ; kéo đổi thứ tự, chuyển ngày, đổi giờ xuất phát; dùng được bằng bàn phím); bấm điểm dừng xem bộ ảnh, video, bài liên quan | web-khach | 17/2–3/3 | 5.0 | BR-01, 02, 03, 22, 34, 35 |
| [ ] | 5.3 | Chat, dịch, tin thoại, che số điện thoại và số tài khoản | be-nestjs | 22/2–3/3 | 5.1 | – |
| [ ] | 5.4 | App đối tác X5, L5 | app-di-dong | 24/2–3/3 | 5.0 | – |
| [ ] | 5.5 | Web văn phòng Q7 (banner, trang Hà Giang, điểm dừng kèm bộ ảnh và video, bài viết, lễ hội) và Q2 kiểm duyệt | web-van-phong | 24/2–3/3 | 5.0 | BR-21, 22 |
| [ ] | 5.5b | API cho 5.5: banner theo ngày và thứ tự, tối đa 3 mỗi trang; điểm dừng; bài viết nháp, đăng, gỡ; tải ảnh, video tối đa 60 giây, tự thu nhỏ; ảnh chưa rõ quyền (`media_credit.basis = unknown`) không bao giờ trả về cho khách; tin; kiểm duyệt | be-nestjs | 24/2–3/3 | 5.1 | BR-21, 22 |
| [ ] | 5.6 | Trọn luồng của Emma: 5 người, 3 ngày, thiếu xế rồi đổi ngày | kiem-thu | 4/3–5/3 | 5.1–5.5b | TC-11, 43, 44, 45 |
| [ ] | 5.soát | Soát giai đoạn 5 | soat-loi | 5/3 | 5.6 | – |

## Giai đoạn 6. Đặt xế, đặt phòng. CỔNG A phải mở

UC-05.

| | Mã | Việc | Subagent | Ngày | Sau | BR, TC |
|---|---|---|---|---|---|---|
| [ ] | 6.0 | Hợp đồng API của giai đoạn | be-nestjs | 8/3 | 5.soát, cổng A | – |
| [ ] | 6.1 | Gửi yêu cầu, giữ tạm, hạn trả lời, "Nhận ngay", đề nghị sửa, "Báo tôi nếu trống lại" | be-nestjs | 8/3–15/3 | 6.0 | BR-07 tới 10, 26 tới 29; TC-01, 02, 04, 05, 33 tới 38 |
| [ ] | 6.2 | Web khách K6 phần gửi yêu cầu, đếm ngược | web-khach | 8/3–16/3 | 6.0 | BR-28, 29 |
| [ ] | 6.3 | App đối tác X6, L6, X9 | app-di-dong | 9/3–17/3 | 6.0 | BR-07, 26, 27, 30 |
| [ ] | 6.4 | Web văn phòng V1: việc gấp, gọi nhắc | web-van-phong | 10/3–17/3 | 6.0 | BR-20, 27 |
| [ ] | 6.5 | Hai người giành một xế, một phòng cùng lúc; tua giờ hết hạn | kiem-thu | 17/3–19/3 | 6.1–6.4 | TC-01, 02, 04, 05, 17, 33 tới 38 |
| [ ] | 6.soát | Soát giai đoạn 6 | soat-loi | 19/3 | 6.5 | – |

## Giai đoạn 7. Cọc, đi chuyến, cầu cứu. CỔNG B phải mở

UC-06, 07, 08, 09, 10, 13. Phần khó nhất: tiền và tính mạng.

| | Mã | Việc | Subagent | Ngày | Sau | BR, TC |
|---|---|---|---|---|---|---|
| [ ] | 7.0 | Hợp đồng API của giai đoạn | be-nestjs | 22/3 | 6.soát, cổng B | – |
| [ ] | 7.1 | Cọc ba cách, ảnh giao dịch, đối chiếu, trả phần còn lại | be-nestjs | 22/3–30/3 | 7.0 | BR-11, 12, 13, 25; TC-06 tới 09, 25, 26, 29 |
| [ ] | 7.2 | Hủy, bỏ hẹn, báo ốm, vi phạm, ứng trả, "Tôi vẫn đi" | be-nestjs | 26/3–5/4 | 7.1 | BR-14, 15, 23, 24, 31, 32; TC-10, 27, 28, 39, 40, 41 |
| [ ] | 7.3 | Bắt đầu, kết thúc, định vị, SOS và người trực, cảnh báo đường | be-nestjs | 31/3–9/4 | 7.2 | BR-17, 18, 33; TC-13, 15, 18, 23, 30, 42 |
| [ ] | 7.4 | App khách K1 tới K9, gồm thẻ lộ trình từng ngày, cẩm nang và bộ ảnh điểm dừng; chạy được khi mất sóng | app-di-dong | 22/3–9/4 | 7.0 | TC-12, 14 |
| [ ] | 7.5 | App đối tác X7, X8, L7; định vị chạy nền | app-di-dong | 26/3–9/4 | 7.0 | BR-17, 18, 33 |
| [ ] | 7.6 | Web khách K6, K7, K9, bản PDF, chia sẻ cho người nhà | web-khach | 26/3–9/4 | 7.0 | BR-13 |
| [ ] | 7.7 | Web văn phòng V4, V6, V7, phần bỏ hẹn của V5 | web-van-phong | 29/3–9/4 | 7.0 | BR-20; TC-18 |
| [ ] | 7.8 | Tiền, tua giờ, mất sóng, SOS lúc 2 giờ sáng | kiem-thu | 8/4–13/4 | 7.1–7.7 | TC-06 tới 10, 12 tới 15, 18, 23, 25 tới 30, 39 tới 42 |
| [ ] | 7.soát | Soát giai đoạn 7, tập trung tiền, quyền, vị trí | soat-loi | 13/4 | 7.8 | – |
| [ ] | 7.9 | Mời 5 xế, 5 chủ nhà thật đăng ký thử. Chưa có khách, chưa thu tiền | Chủ dự án | 14/4–20/4 | 7.soát, 8.5 | Họ tự đăng ký được, không cần chỉ |
| [ ] | 7.10 | Chạy một vòng Hà Giang thật | Chủ dự án | 14/4–16/4 | 7.soát, 8.5 | Dùng được khi mất sóng, pin yếu, trời mưa |

7.4 và 7.5 cùng một subagent nên làm xen kẽ, không chạy cùng lúc. Lỗi người thật báo ở 7.9, 7.10 ghi thành việc `7.9-1`, `7.9-2`… rồi giao đúng subagent.

Trước 14/4 phải xóa dữ liệu giả, bật mã hóa giấy tờ bằng khóa thật và có màn đồng ý xử lý dữ liệu, vì từ lúc đó có thông tin người thật.

## Giai đoạn 8. Hoàn thiện, kiểm tra lần cuối

UC-11, 12, 16, 17.

| | Mã | Việc | Subagent | Ngày | Sau | BR, TC |
|---|---|---|---|---|---|---|
| [ ] | 8.0 | Hợp đồng API của giai đoạn | be-nestjs | 19/4 | 7.soát | – |
| [ ] | 8.1 | Đánh giá, khiếu nại, duyệt chi, số liệu, xem và xóa dữ liệu, dọn dữ liệu hết hạn | be-nestjs | 19/4–23/4 | 8.0 | BR-14, 15, 19; TC-16, 22, 24, 31 |
| [ ] | 8.2 | App khách K10, K11 | app-di-dong | 20/4–26/4 | 8.0 | BR-19 |
| [ ] | 8.2b | Web khách K10, K11 | web-khach | 20/4–26/4 | 8.0 | BR-19 |
| [ ] | 8.3 | App đối tác L8, L9, X10 | app-di-dong | 20/4–26/4 | 8.0 | BR-19 |
| [ ] | 8.4 | Web văn phòng V5, Q4, Q5, Q6 | web-van-phong | 20/4–26/4 | 8.0 | BR-15; TC-24 |
| [ ] | 8.5 | Máy chủ thật, sao lưu mỗi giờ, khôi phục thử, giám sát, kịch bản triển khai. Phải xong trước 7.9 | ha-tang | 8/4–13/4 | 7.0 | BA mục 13.3 |
| [ ] | 8.6 | Soát bảo mật toàn hệ thống, rồi thuê ngoài kiểm tra | soat-loi, chủ dự án | 19/4–29/4 | 8.5 | Không còn lỗ hổng nặng |
| [ ] | 8.7 | Đưa hai ứng dụng lên cửa hàng: nộp bản thử từ 14/4, khai quyền vị trí khi tắt màn hình, nộp bản chính | app-di-dong, chủ dự án | 14/4–29/4 | 7.soát | Tải được từ cửa hàng |
| [ ] | 8.8 | Chạy lại TC-01 tới TC-46, thử tải 300 người, thử dễ dùng | kiem-thu | 26/4–29/4 | 8.1–8.5 | Tất cả |

## Để giai đoạn thu phí, chưa code

Thu phí đối tác (BR-16), ô tô, đi liền nhiều tỉnh.

## Không được cắt dù gấp

SOS, sao lưu, chặn trùng lịch, mã hóa giấy tờ, nhật ký thao tác.
