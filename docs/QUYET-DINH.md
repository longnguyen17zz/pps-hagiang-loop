# Sổ quyết định

Mốc: BA bản 3.4, ngày 30/12/2026. Mỗi thay đổi sau mốc này ghi một dòng. Dòng mới thắng BA.

## Đã quyết

| Ngày | Quyết định | Vì sao |
|---|---|---|
| 29/12/2026 | BE dùng NestJS, chia module để sau này tách được phần nặng (định vị, ghép xế, thanh toán) | Chủ dự án chốt; chung TypeScript với web và app |
| 29/12/2026 | Thêm Redis | Chủ dự án chọn |
| 29/12/2026 | Chưa làm ô tô | Chủ dự án chọn; bảng dữ liệu để sẵn |
| 29/12/2026 | Đi theo hướng xế chở khách lẻ, không liên kết lữ hành | Chủ dự án chọn; Sở chưa xác nhận bằng văn bản |
| 29/12/2026 | Quy tắc ghi "Đề xuất" trong BA vẫn code theo BA, con số để trong cài đặt | Dễ chỉnh sau khảo sát |
| 30/12/2026 | Dựng và tự kiểm tra bằng dữ liệu giả xong mới mời người thật dùng thử, từ 14/4/2027 | Chủ dự án chọn |
| 30/12/2026 | Thêm bài viết cẩm nang, bộ ảnh và video điểm dừng do quản trị tự đăng | Thông tin chung về Hà Giang không có từ đối tác |
| 30/12/2026 | Lộ trình hiện mỗi ngày một thẻ, mở ra là lịch theo giờ, kéo đổi thứ tự. Không ghi bữa ăn sáng, trưa, tối như phần đã gồm, chỉ gợi ý chỗ ăn trưa | Chủ dự án duyệt bản mẫu; BR-01, không bán gói |
| 30/12/2026 | Mã việc trong `PLAN.md` theo số trong sheet tiến độ | Chủ dự án theo dõi một lịch duy nhất |
| 30/12/2026 | Code việc 3.1 đẩy lên nhánh riêng trong kho GitHub `pps-hagiang-loop`, chủ dự án xem rồi mới gộp. Không đẩy thẳng lên `main` | Chủ dự án chốt |
| 30/12/2026 | Bắt đầu giai đoạn 3 từ 30/12/2026, không chờ 4/1. Ngày trong sheet và `PLAN.md` giữ nguyên, coi là hạn chót. Vẫn làm lần lượt từng việc, vẫn dừng ở cổng A, B, C | Chủ dự án chốt |
| 30/12/2026 | Tên app tạm dùng "Rider Trip", khai báo một chỗ duy nhất | Chủ dự án chốt; chưa có tên chính thức, để dễ đổi |
| 30/12/2026 | Câu hỏi chưa gấp để trong mục "Câu hỏi", tới việc nào hỏi chủ dự án việc đó | Chủ dự án chốt |
| 31/12/2026 | Từ việc 3.2, code mỗi việc đẩy lên một nhánh riêng trong kho GitHub `pps-hagiang-loop`, chủ dự án xem rồi mới gộp. Không đẩy thẳng lên `main` | Chủ dự án chốt |

## Cổng do chủ dự án mở

Agent không tự mở cổng. Chủ dự án đổi "Đóng" thành "Mở" và ghi ngày.

| Cổng | Khóa việc nào | Nên có trước khi mở | Trạng thái |
|---|---|---|---|
| A. Gửi yêu cầu | Giai đoạn 6, từ 8/3 | Sở hoặc luật sư trả lời về chở khách lẻ | Đóng |
| B. Cọc và chạy chuyến | Giai đoạn 7, từ 22/3 | Luật sư trả lời về cọc; duyệt BR-07, BR-12, BR-23 tới BR-30 | Đóng |
| C. Mở cho khách thật | Sau giai đoạn 8, từ 4/5 | Mốc "Quyết định 2" trong BA mục 15.1, thuê ngoài kiểm tra bảo mật | Đóng |

## Câu hỏi

Agent ghi ở đây: ngày, mã việc, câu hỏi, cách đang tạm làm.

| Ngày | Việc | Câu hỏi | Tạm làm | Trả lời |
|---|---|---|---|---|
| 29/12/2026 | 3.4 | Tên chính thức của app là gì? | Dùng "Rider Trip", để một chỗ duy nhất trong cấu hình | 30/12/2026: tạm dùng "Rider Trip", tên chính thức chốt sau |
| 30/12/2026 | 5.2 | Có hỗ trợ khách tự lái, tự lo phương tiện không? | Chưa làm | |
| 29/12/2026 | 4.1 | Dùng dịch vụ nào để gửi email và SMS? | Viết lớp chung, bản dev in mã ra màn hình | |
| 29/12/2026 | 5.3 | Dùng dịch vụ nào để dịch chat và gợi ý lộ trình? | Viết lớp chung, có bản giả để kiểm thử | |
| 30/12/2026 | 4.5 | Chủ dự án có được mở thông tin cá nhân đối tác để kiểm tra định kỳ không? | Để là có, phải chọn lý do, ghi `access_log` | |
