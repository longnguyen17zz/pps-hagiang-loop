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
| 31/12/2026 | Giá trần xế xe máy ở Hà Giang tạm đặt 750.000đ một ngày, mùa cao điểm 900.000đ. Để trong `price_cap`, không viết cứng trong code | Chủ dự án chốt tạm; chỉnh lại sau khảo sát thực tế |
| 31/12/2026 | Ảnh và video trong bản mẫu được dùng để dựng và thử màn hình ở bản thử nội bộ, kể cả `hero.mp4` chưa rõ nguồn. Bản mở cho khách vẫn theo luật quyền ảnh trong `AGENTS.md` | Chủ dự án chốt; hiện chỉ chạy thử trên máy, chưa có khách xem |
| 31/12/2026 | Ba nhánh chính: `develop` để gộp các việc và chạy trên máy, `main` để lên staging, `production` để lên bản thật. Mọi thay đổi đi qua pull request, theo mục "Nhánh và pull request" trong `AGENTS.md`. Áp dụng từ việc 3.3 | Chủ dự án chốt, lấy theo quy tắc của dự án khác; gộp thẳng vào `main` rủi ro |
| 31/12/2026 | Chữ gợi ý mờ trong ô nhập dùng màu chữ phụ (`muted`) cho dễ đọc, khác bản mẫu ở nền tối | Chủ dự án đồng ý; màu mặc định của trình duyệt trên nền tối khó đọc |
| 31/12/2026 | Ngày trên bản tiếng Anh ghi tháng bằng chữ: "Thu 14 Jan", thay "Thu 14/01" trong bản mẫu. Bản tiếng Việt giữ "Thứ 5, 14/1" | Chủ dự án chốt; khách Mỹ đọc ngược ngày và tháng, dễ đặt nhầm ngày |
| 31/12/2026 | Chuẩn bị cho nhiều ngôn ngữ, không dừng ở Việt và Anh. Lúc mở vẫn là hai ngôn ngữ. Món ăn và cảnh báo đường cũng để được nhiều ngôn ngữ, thay chỗ BA mục 10 ghi "cố định đúng hai ngôn ngữ" | Chủ dự án chốt |
| 31/12/2026 | Sau Việt và Anh, thêm năm ngôn ngữ theo thứ tự: Trung (giản thể), Hàn, Nga, Pháp, Đức. Dịch khi câu chữ web khách đã ổn định, khoảng giai đoạn 8. Mỗi ngôn ngữ phải có danh sách chữ cấm riêng (BR-22) trước khi mở | Chủ dự án chốt; theo số khách tới Việt Nam 9 tháng đầu năm 2026 và nhóm khách châu Âu ở Hà Giang |
| 31/12/2026 | Kho GitHub `pps-hagiang-loop` tạm để công khai. Ai cũng đọc được, nên tuyệt đối không đưa khóa, mật khẩu, dữ liệu người thật vào. Xem lại trước khi có người thật dùng thử (14/4/2027) | Chủ dự án chốt, đã biết tài liệu BA và sổ này ai cũng đọc được |
| 31/12/2026 | Chia chữ làm hai loại. **Chữ cố định** (nút, nhãn, thông báo, email, câu báo lỗi): nằm trong file ngôn ngữ, bên làm phần mềm lo đủ mọi ngôn ngữ. **Nội dung động** (bài viết, tin, banner, điểm đến, giới thiệu của xế, nội quy và đường vào chỗ ở, tên phòng, phụ phí, điểm hỗ trợ): mỗi ngôn ngữ một dòng, màn nhập có sẵn ô cho cả bảy ngôn ngữ, người đăng tự nhập và thêm dần lúc nào cũng được. Năm ngôn ngữ mới không bắt buộc; thiếu thì hiện tiếng Anh, rồi tới tiếng Việt | Chủ dự án chốt; nội dung động thay đổi theo thời gian, người đăng mới biết viết gì |
| 31/12/2026 | Nhân viên, quản trị và chủ dự án (`adminhg`) đăng nhập không dùng mật khẩu: mã gửi email, rồi mã từ app tạo mã trên điện thoại, theo BA mục 12.7. Thay chỗ trong bảng Câu hỏi nói về mật khẩu ban đầu | Chủ dự án chốt |
| 31/12/2026 | Bật trên GitHub luật nhánh phải cập nhật theo `develop` mới nhất rồi mới được gộp vào `develop`. Không bật cho `main`, `production` | Chủ dự án chốt; hai nhánh cùng thêm một số migration thì đều xanh, gộp xong mới hỏng. Bật ở `main` thì lần lên staging sau bị kẹt, vì `develop` không cho đẩy thẳng |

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
| 31/12/2026 | 3.2 | Mùa cao điểm ở Hà Giang từ ngày nào tới ngày nào? | Để trống `peak_season`, mọi ngày tính giá trần ngày thường 750.000đ | 31/12/2026: để trống, chủ dự án báo sau khi khảo sát |
| 31/12/2026 | 4.2 | Danh sách cơ quan cấp giấy tờ của xế, chủ nhà gồm những nơi nào? | Để trống `document_issuer` | |
| 31/12/2026 | 4.2 | Có lưu mức tiếng Anh của xế (tốt, cơ bản) như bản mẫu không? Có thì phải thêm cột | Chỉ lưu biết tiếng gì, không lưu mức | |
| 31/12/2026 | 5.1 | Ngân sách AI mỗi tháng là bao nhiêu? | Chưa đặt con số | |
| 31/12/2026 | 5.5 | Video `hero.mp4` trong bản mẫu do ai quay, có được dùng không? | Dùng để thử nội bộ, vẫn ghi `unknown` | 31/12/2026: dùng để thử được. Nguồn video chưa rõ, chốt trước khi mở cho khách |
| 31/12/2026 | 5.5 | Một số ảnh mẫu chụp ở Mai Châu, Ba Bể. Ai cung cấp ảnh Hà Giang thật? Phải có trước khi mở cho khách | Dùng ảnh mẫu trên máy dev, không mang sang bản thật | 31/12/2026: dùng ảnh mẫu để thử được. Người cung cấp ảnh thật chốt sau |
| 31/12/2026 | 5.5b | Ảnh giấy phép CC BY, CC BY-SA phải hiện người chụp, giấy phép, nguồn; BA lại xếp cột `note` của `media_credit` là "Nội bộ". Có cho hiện với khách không? | Chưa làm, dữ liệu đã lưu đủ | |
| 31/12/2026 | 8.5 | Máy chủ staging đặt ở đâu, có từ lúc nào? `PLAN.md` mới có việc dựng máy chủ thật | Chưa có tự động triển khai, `main` và `production` mới là nhánh code | |
| 31/12/2026 | 4.5b | Văn phòng, chủ dự án có được tạm ẩn hồ sơ đối tác không? BA mục 4.2 nói có, bảng quyền mục 10.3 không có | Cho quyền tạm ẩn | 31/12/2026: có, cả văn phòng và chủ dự án |
| 31/12/2026 | 4.5b | Quản trị tìm tài khoản khách để vô hiệu hóa bằng cách nào? Mục 10.3 cho vô hiệu hóa nhưng không cho xem tài khoản | Tìm theo tên, tên đăng nhập, email. Chỉ hiện đủ để nhận ra đúng người | 31/12/2026: tìm theo tên, tên đăng nhập, email |
| 31/12/2026 | 4.3 | Khách có được xem giá trần của tỉnh không? BA mục 19 ghi "Công khai", mục 10.3 ghi khách không xem | Khách không xem được | 31/12/2026: tạm thời không |
| 31/12/2026 | 7.2 | Ai được xem báo vắng, ghi chú về khách và việc của văn phòng (`absence_report`, `guest_note`, `task`)? Bảng quyền mục 10.3 không có dòng nào | Cho văn phòng và quản trị xem báo vắng, ghi chú về khách. `task` chưa cho ai | 31/12/2026: báo vắng, ghi chú về khách thì văn phòng và quản trị xem. Còn `task` chưa trả lời |
| 31/12/2026 | 8.5 | Tài khoản quản trị và chủ dự án đầu tiên trên máy chủ thật tạo bằng cách nào? | Tạo khi dựng máy chủ. Mật khẩu ban đầu lấy từ kho bí mật, phải đổi ở lần đăng nhập đầu, không ghi vào kho code | 31/12/2026: tạo sẵn một tài khoản quản trị tên `adminhg`. `adminhg` là tài khoản của chủ dự án, gán cả hai vai trò quản trị và chủ dự án |
| 31/12/2026 | 4.1 | `adminhg` đăng nhập bằng tên hay bằng email? Hệ thống chưa có chỗ lưu tên đăng nhập | `adminhg` là tên hiển thị. Địa chỉ email thật đặt trong cấu hình máy chủ, không ghi vào kho code | 31/12/2026: bằng email, chủ dự án đã cho địa chỉ |
| 31/12/2026 | 4.1 | Phiên đăng nhập trên web để trong cookie hay header? | Khung BE mới nhận header `Authorization` | |
| 31/12/2026 | 4.2 | Người phụ giúp của đối tác có được xem giấy tờ của hồ sơ không? | Không, chỉ chủ hồ sơ | 31/12/2026: không |
| 31/12/2026 | 7.2 | Báo vắng: ai kết luận? Quản trị có được mở giấy khám không (BA mục 10.7 ghi chỉ văn phòng)? Chủ dự án có được xem không (BR-32 cần xem từ lần 3)? | Văn phòng kết luận trong tỉnh mình. Chủ dự án xem được. Quản trị xem đơn nhưng không mở giấy khám | 31/12/2026: theo cách đang làm |
| 31/12/2026 | 7.2 | Khiếu nại được chuyển tới chủ dự án thì ghi ở đâu? Bảng `complaint` chưa có cột cho biết | Chủ dự án chưa mở được giấy tờ theo khiếu nại, chỉ mở khi kiểm tra định kỳ | |
| 31/12/2026 | 7.2 | Chủ dự án có được mở tệp giấy khám trong đơn báo vắng không? BA mục 10.7 ghi chỉ văn phòng | Chủ dự án mở được, phải chọn lý do và ghi `access_log`. Tài khoản chỉ có vai trò quản trị thì không | 31/12/2026: có |
| 31/12/2026 | 5.2 | Sau Việt và Anh thì mở ngôn ngữ nào trước, ai dịch và ai kiểm bản dịch? Có ngôn ngữ viết từ phải sang trái không (Do Thái, Ả Rập)? Loại này phải chỉnh bố cục | Chỉ mở Việt và Anh. Thiếu bản dịch thì hiện tiếng Anh, rồi tới tiếng Việt. Riêng tên điểm đến khi xem tiếng Việt thì hiện tên gốc. Nút đổi ngôn ngữ làm theo bản mẫu, có ngôn ngữ thứ ba thì đổi thành danh sách chọn | 31/12/2026: Trung (giản thể), Hàn, Nga, Pháp, Đức. Không có tiếng nào viết từ phải sang trái. Ai dịch, ai kiểm: chưa trả lời |
| 31/12/2026 | 7.2 | Người phụ giúp có được xem giấy khám của chủ hồ sơ trong đơn báo vắng không? | Không, giống giấy tờ hồ sơ | |
| 31/12/2026 | 3.soát | Kho GitHub đang công khai, README ghi riêng tư. Để công khai hay chuyển riêng tư? Quyền xem thư mục Drive của BA để thế nào | Để công khai | 31/12/2026: tạm để công khai. Thư mục Drive chưa trả lời |
| 31/12/2026 | 4.1 | Nhân viên và `adminhg` đăng nhập bằng mật khẩu, hay không dùng mật khẩu như BA mục 12.7 (mã gửi email, rồi mã trên điện thoại)? | Theo BA, không dùng mật khẩu | 31/12/2026: theo BA, không dùng mật khẩu |
| 31/12/2026 | 4.0b | Lời giới thiệu của xế, nội quy và đường vào chỗ ở, tên phòng, tên phụ phí, tên điểm hỗ trợ có dịch sang các ngôn ngữ khác và lưu bản dịch không? Hiện mỗi thứ một cột chữ | Có, mỗi ngôn ngữ một dòng như điểm đến | 31/12/2026: có, người đăng tự nhập bản dịch |
| 31/12/2026 | 5.5 | Bài viết phải đủ tiếng Việt và tiếng Anh mới đăng. Có đòi đủ cả năm ngôn ngữ mới không? | Không, chỉ cần Việt và Anh; thiếu thì hiện tiếng Anh | 31/12/2026: không bắt buộc, nhưng có sẵn ô nhập cho cả năm ngôn ngữ |
| 31/12/2026 | 4.0b | Hai nhánh cùng thêm một số migration thì đều xanh, gộp xong mới hỏng. Bật luật "nhánh phải cập nhật theo `develop` mới nhất rồi mới được gộp" không? | Chưa bật, làm lần lượt nên chưa gặp | 31/12/2026: bật |
