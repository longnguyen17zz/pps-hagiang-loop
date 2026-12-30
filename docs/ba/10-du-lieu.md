# 10. Thiết kế cơ sở dữ liệu

Thiết kế gồm **110 bảng, 827 trường**, chia 6 nhóm. Mục này trả lời bốn câu hỏi: lưu gì, ai được xem, nối với nhau ra sao, giữ bao lâu. Từng trường của từng bảng nằm ở mục 19.

## 10.1. Tổng quan

| **Nhóm**                   | **Số bảng** | **Lưu gì**                                            |
|----------------------------|-------------|-------------------------------------------------------|
| Tài khoản và phân quyền    | 16          | Đăng nhập, vai trò, quyền, ca trực, nhật ký           |
| Khách và quyền riêng tư    | 8           | Hồ sơ khách, lần đồng ý, yêu cầu xem hoặc xóa dữ liệu |
| Đối tác và dịch vụ         | 29          | Giấy tờ, xe, phòng, quán, giá, lịch, ảnh              |
| Chuyến đi và tiền          | 15          | Lộ trình, thẻ, phiếu, cọc, trả tiền, vị trí           |
| Trao đổi và xử lý          | 19          | Chat, đánh giá, khiếu nại, sự cố, thông báo           |
| Tỉnh, địa điểm và cấu hình | 23          | Giá trần, quy tắc, điểm dừng, cảnh báo, số liệu       |
| **Tổng**                   | **110**     |                                                       |

- **Đề xuất dùng PostgreSQL kèm PostGIS.** PostgreSQL chặn được trùng lịch, sai tiền ngay ở nơi lưu. PostGIS tính khoảng cách trên bản đồ.
- **Một tài khoản có nhiều vai trò.** Một người vừa chạy xe vừa có homestay chỉ cần một tài khoản, quản lý hai hồ sơ đối tác. Hai người trong nhà cũng quản lý chung một homestay được.
- **Ảnh không nằm trong cơ sở dữ liệu.** Bảng chỉ giữ đường dẫn; ảnh giấy tờ, ảnh giao dịch nằm ở kho mã hóa riêng.
- **Ô tô chưa làm ở lần ra mắt.** Cơ sở dữ liệu đã chừa sẵn chỗ, khi mở thêm thì không phải làm lại.

| **Mức dữ liệu** | **Nghĩa là**                                      | **Ví dụ**                                            |
|-----------------|---------------------------------------------------|------------------------------------------------------|
| Công khai       | Ai cũng xem được                                  | Tên hiển thị, giá, tiện nghi, đánh giá               |
| Riêng tư        | Người trong cuộc và người có nhiệm vụ             | Tên, liên lạc của khách, chat, thẻ, phiếu            |
| Nhạy cảm        | Mã hóa thêm một lớp; văn phòng mở phải chọn lý do | Căn cước, tài khoản ngân hàng, ảnh giao dịch, vị trí |
| Nội bộ          | Chỉ hệ thống và người vận hành                    | Kết quả duyệt, vi phạm, nhật ký                      |

## 10.2. Vai trò

| **Vai trò**    | **Là ai**                                                       | **Phạm vi**                                                          |
|----------------|-----------------------------------------------------------------|----------------------------------------------------------------------|
| Khách          | Người đi                                                        | Dữ liệu của mình                                                     |
| Đối tác        | Xế, đơn vị ô tô, chủ nhà, chủ quán, người phụ giúp              | Hồ sơ mình quản lý, chuyến của mình                                  |
| Văn phòng      | Nhân viên duyệt, trực, xử lý                                    | Tỉnh được gán                                                        |
| Quản trị       | Người cấu hình, làm nội dung, kiểm duyệt, cấp quyền             | Toàn hệ thống, không mở dữ liệu nhạy cảm                             |
| Chủ dự án      | Người duyệt tiền, giá trần, ngừng hợp tác                       | Toàn hệ thống; dữ liệu nhạy cảm chỉ khi xét vụ hoặc kiểm tra định kỳ |
| Bảo vệ dữ liệu | Người phụ trách yêu cầu xem, sửa, xóa; người của mình hoặc thuê | Hồ sơ của người gửi yêu cầu                                          |
| Kỹ thuật       | Đội vận hành phần mềm                                           | Không xem nội dung dữ liệu thật; thử bằng dữ liệu giả                |

Vai trò bảo vệ dữ liệu là đề xuất thêm: luật yêu cầu cử người hoặc thuê dịch vụ phụ trách, trường hợp được miễn thì luật sư xác nhận.

## 10.3. Ma trận quyền

Dấu \* nghĩa là phải chọn lý do trước khi mở, và lần mở được ghi vào nhật ký. “Khi xét vụ” là đang có khiếu nại được chuyển tới. **Không vai trò nào xóa tay được dữ liệu**; hệ thống xóa khi hết hạn hoặc khi yêu cầu xóa được duyệt.

| **Dữ liệu**                           | **Khách**                 | **Đối tác**              | **Văn phòng**      | **Quản trị**                   | **Chủ dự án**                  | **Bảo vệ dữ liệu**  |
|---------------------------------------|---------------------------|--------------------------|--------------------|--------------------------------|--------------------------------|---------------------|
| Tài khoản                             | Xem, sửa của mình         | Xem, sửa của mình        | Không              | Vô hiệu hóa, mở lại, kèm lý do | Không                          | Khi có yêu cầu\*    |
| Hồ sơ khách                           | Xem, sửa của mình         | Phần được phép, xem 10.4 | Khi có việc\*      | Không                          | Khi xét vụ\*                   | Khi có yêu cầu\*    |
| Liên hệ khẩn cấp                      | Của mình                  | Của mình                 | Khi có sự cố\*     | Không                          | Khi được báo SOS\*             | Khi có yêu cầu\*    |
| Giấy tờ, thông tin cá nhân đối tác    | Không                     | Nộp, xem của mình        | Xem, duyệt\*       | Không                          | Khi xét vụ, kiểm tra định kỳ\* | Khi có yêu cầu\*    |
| Tài khoản nhận cọc                    | Xem khi đối tác đã đồng ý | Thêm, đổi                | Xem, duyệt\*       | Không                          | Khi xét vụ\*                   | Khi có yêu cầu\*    |
| Hồ sơ, giá, lịch, phòng               | Xem                       | Thêm, sửa của mình       | Sửa hộ khi có mã   | Duyệt ảnh, mô tả               | Xem                            | Không               |
| Lộ trình                              | Thêm, sửa của mình        | Xem chuyến của mình      | Khi có việc        | Không                          | Khi xét vụ\*                   | Khi có yêu cầu\*    |
| Thẻ, phiếu                            | Gửi, sửa, hủy             | Trả lời, hủy             | Xem                | Không                          | Khi xét vụ\*                   | Khi có yêu cầu\*    |
| Cọc, ảnh giao dịch                    | Gửi, xem của mình         | Xác nhận, xem của mình   | Đối chiếu\*        | Không                          | Khi xét vụ\*                   | Khi có yêu cầu\*    |
| Vị trí                                | Chuyến của mình           | Chuyến của mình          | Khi có sự cố\*     | Không                          | Khi được báo SOS\*             | Khi có yêu cầu\*    |
| Chat                                  | Của mình                  | Của mình                 | Khiếu nại, sự cố\* | Chỉ tin bị báo cáo             | Khi xét vụ\*                   | Khi có yêu cầu\*    |
| Đánh giá                              | Viết                      | Trả lời một lần          | Xem                | Gỡ kèm lý do                   | Xem                            | Khi có yêu cầu\*    |
| Khiếu nại, vi phạm                    | Gửi, xem vụ của mình      | Trình bày, khiếu nại lại | Xử lý              | Không                          | Duyệt ngừng hợp tác            | Không               |
| Khoản ứng trả                         | Xem vụ của mình           | Xem số mình nợ           | Đề xuất            | Không                          | Duyệt                          | Không               |
| Sự cố, SOS                            | Mở, xem của mình          | Mở, xem của mình         | Xử lý              | Không                          | Khi quá 5 phút chưa ai nhận\*  | Không               |
| Cảnh báo, điểm hỗ trợ                 | Xem, báo tin              | Xem, báo tin             | Đăng, sửa, gỡ      | Xem                            | Xem                            | Không               |
| Banner, bài viết, điểm dừng, ảnh, tin | Xem                       | Xem                      | Xem                | Thêm, sửa, ẩn                  | Xem                            | Không               |
| Cấu hình tỉnh                         | Không                     | Xem giá trần             | Xem                | Soạn                           | Duyệt                          | Không               |
| Nhân viên, vai trò                    | Không                     | Không                    | Không              | Thêm, khóa, gán                | Duyệt quyền quản trị           | Không               |
| Nhật ký                               | Không                     | Không                    | Không              | Xem                            | Xem                            | Xem lượt mở dữ liệu |
| Yêu cầu về dữ liệu riêng              | Gửi, theo dõi             | Gửi, theo dõi            | Không              | Không                          | Xem                            | Xử lý               |
| Số liệu tổng hợp                      | Không                     | Của mình                 | Tỉnh mình          | Xem                            | Xem                            | Không               |

**Bốn việc văn phòng không bao giờ làm thay đối tác:** đồng ý thẻ, giữ phòng, bấm đã nhận cọc, đổi tài khoản nhận cọc. Nhân viên có người nhà là đối tác thì không xử lý được hồ sơ đó.

## 10.4. Ai thấy thông tin nào, từ lúc nào

| **Thông tin**                          | **Trước khi xác nhận**                                                      | **Sau khi xác nhận**                                                      |
|----------------------------------------|-----------------------------------------------------------------------------|---------------------------------------------------------------------------|
| **Khách** → đối tác thấy               | Tên gọi, quốc tịch, ngôn ngữ, số người, ngày đi, lộ trình                   | Thêm cách liên lạc                                                        |
| **Khách** → đối tác không bao giờ thấy | Email đăng nhập, số bảo hiểm, liên hệ khẩn cấp                              | Như bên                                                                   |
| **Xế xe máy** → khách thấy             | Tên gọi, ảnh, loại xe, ngôn ngữ, giá, điểm, cách nhận tiền, dấu đã kiểm tra | Thêm số điện thoại, biển số, tài khoản nếu nhận chuyển khoản              |
| **Chủ nhà** → khách thấy               | Ảnh, địa chỉ, tiện nghi, giá, còn phòng hay không, điểm, cách nhận tiền     | Thêm số điện thoại, người nhận khách đêm, tài khoản nếu nhận chuyển khoản |
| **Đối tác** → khách không bao giờ thấy | Căn cước, ảnh giấy tờ, ngày sinh, địa chỉ nhà riêng, vi phạm cũ             | Như bên                                                                   |
| **Người thân** mở link chia sẻ         | Không có link                                                               | Lộ trình; vị trí nếu khách bật. Không có số điện thoại đối tác, tiền cọc  |

Che số điện thoại trước khi xác nhận vẫn là đề xuất, chờ hỏi ý kiến xế và chủ nhà.

## 10.5. Sơ đồ quan hệ giữa các bảng

**Cách đọc:** vạch ngang là “một”, chân chim là “nhiều”, vòng tròn là “có thể trống”. PK là khóa chính, FK là khóa nối. Bảng xám thuộc sơ đồ khác. Mỗi bảng chỉ hiện vài trường chính; các đường chỉ ghi “ai làm, ai duyệt” được bỏ cho dễ nhìn.

<img src="img/ac6e6c34a00d0d61f6634c1ef97264e3e695336f.png" title="Sơ đồ dữ liệu: tài khoản, vai trò, quyền và nhật ký" style="width:6.66667in;height:5.3125in" alt="Sơ đồ dữ liệu: tài khoản, vai trò, quyền và nhật ký" />

**Hình 32.** Sơ đồ dữ liệu: tài khoản, vai trò, quyền và nhật ký

<img src="img/191ac34e4994c919e162b2741dd5f29b3f0e2592.png" title="Sơ đồ dữ liệu: khách và quyền riêng tư" style="width:6.66667in;height:1.88542in" alt="Sơ đồ dữ liệu: khách và quyền riêng tư" />

**Hình 33.** Sơ đồ dữ liệu: khách và quyền riêng tư

<img src="img/109fd0ddc75b6f9c5fa35cf0dcac4b2a3cdf8a51.png" title="Sơ đồ dữ liệu: hồ sơ đối tác, giấy tờ và lịch" style="width:6.66667in;height:4.55208in" alt="Sơ đồ dữ liệu: hồ sơ đối tác, giấy tờ và lịch" />

**Hình 34.** Sơ đồ dữ liệu: hồ sơ đối tác, giấy tờ và lịch

<img src="img/86bc6668cd90b4fa0f129ab39f1df8a2a92e51a9.png" title="Sơ đồ dữ liệu: dịch vụ và giá" style="width:6.66667in;height:4.45833in" alt="Sơ đồ dữ liệu: dịch vụ và giá" />

**Hình 35.** Sơ đồ dữ liệu: dịch vụ và giá

<img src="img/797fa4dc8aeb326ed06de6279396eb934958ec19.png" title="Sơ đồ dữ liệu: chuyến đi, thẻ và phiếu" style="width:6.66667in;height:4.41667in" alt="Sơ đồ dữ liệu: chuyến đi, thẻ và phiếu" />

**Hình 36.** Sơ đồ dữ liệu: chuyến đi, thẻ và phiếu

<img src="img/677dd18f9f273b72220505e6d2106d088980dae4.png" title="Sơ đồ dữ liệu: tiền cọc, trả tiền và khiếu nại" style="width:6.66667in;height:2.45833in" alt="Sơ đồ dữ liệu: tiền cọc, trả tiền và khiếu nại" />

**Hình 37.** Sơ đồ dữ liệu: tiền cọc, trả tiền và khiếu nại

<img src="img/bbd7258b1533e5faa6fc15ea00049f239f867724.png" title="Sơ đồ dữ liệu: chat, đánh giá và sự cố" style="width:6.66667in;height:3.70833in" alt="Sơ đồ dữ liệu: chat, đánh giá và sự cố" />

**Hình 38.** Sơ đồ dữ liệu: chat, đánh giá và sự cố

<img src="img/8b657463c220fd69175fd98f58fd0211a6bab570.png" title="Sơ đồ dữ liệu: tỉnh, địa điểm và cảnh báo" style="width:6.66667in;height:7.6875in" alt="Sơ đồ dữ liệu: tỉnh, địa điểm và cảnh báo" />

**Hình 39.** Sơ đồ dữ liệu: tỉnh, địa điểm và cảnh báo

## 10.6. Quy tắc giữ dữ liệu đúng

Các quy tắc dưới đây được chặn ngay ở cơ sở dữ liệu, kể cả khi phần mềm có lỗi. Đã dựng thử trên PostgreSQL 16 và cố tình nhập sai 56 trường hợp, cả 56 đều bị chặn. Bản thử chưa gồm phần tọa độ bản đồ.

| **Quy tắc**                                                                                                                       | **Bảng**                                           |
|-----------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------|
| Một xế, một ô tô, một tài xế chỉ có một chuyến mỗi ngày, tính cả ngày đang giữ tạm                                                | calendar_day                                       |
| Số phòng giữ không vượt số phòng mở                                                                                               | room_day                                           |
| Mỗi khoản cọc, lần trả cuối thuộc đúng một thẻ hoặc một phiếu, không trùng                                                        | deposit, final_payment                             |
| Tổng tiền không lưu mà luôn tính từ dòng giá, số ngày hoặc số đêm và phụ phí, nên không thể lệch                                  | trip_card, room_hold                               |
| Bấm gửi hai lần không tạo hai yêu cầu                                                                                             | trip_card, room_hold                               |
| Thẻ, phiếu “Nhận ngay” không bao giờ ở trạng thái chờ trả lời                                                                     | trip_card, room_hold                               |
| Dòng giá đã lưu thì khóa. Đổi giá là thêm dòng mới, thẻ và phiếu cũ vẫn nối tới dòng giá cũ                                       | price_list, price_include                          |
| Ứng trả không quá 500.000đ mỗi vụ, 10 triệu trong 3 tháng                                                                         | advance                                            |
| Người đề xuất không tự duyệt; người đã kết luận không xem lại vụ của mình                                                         | advance, complaint                                 |
| Ngừng hợp tác phải có chủ dự án duyệt                                                                                             | violation                                          |
| Không nhận bằng chứng ốm, hỏng xe thì phải ghi lý do; đã kết luận phải có người và giờ                                            | absence_report                                     |
| Chưa ký cam kết thì không mở hoạt động; tạm ẩn phải có lý do                                                                      | partner                                            |
| Mỗi đối tác chỉ có một tài khoản nhận cọc đang dùng; tài khoản người nhà phải có giấy ủy quyền; đổi số tài khoản là thêm dòng mới | payout_account                                     |
| Cọc chuyển khoản phải có tài khoản nhận; cọc tiền mặt chỉ ghi nhận khi hai bên khớp số hoặc văn phòng đã kết luận                 | deposit                                            |
| Cảnh báo phải có nguồn, giờ hết hạn; mức “Dừng” phải có người đọc lại bản dịch                                                    | road_alert                                         |
| Banner không được kết thúc trước ngày bắt đầu; mỗi ngôn ngữ một câu, tối đa 60 ký tự                                              | banner, banner_text                                |
| Bài viết đã đăng phải có lúc đăng; mỗi ngôn ngữ một bản, tiêu đề tối đa 120 ký tự                                                 | article, article_text                              |
| Mỗi ngày của chuyến chỉ có một giờ xuất phát, ghi ở điểm đầu ngày; mỗi điểm dừng tối đa 12 giờ                                    | trip_stop, place                                   |
| Ảnh, video nền tảng tự đăng chỉ được dùng khi có người xác nhận quyền                                                             | media_credit                                       |
| Mỗi người đứng tên chỉ có một bản thông tin cá nhân, dù có nhiều hồ sơ đối tác                                                    | partner_person                                     |
| Nhật ký chỉ thêm được, không sửa, không xóa                                                                                       | audit_log, access_log, status_history              |
| Nhân viên luôn gắn với tỉnh, chỉ thấy dữ liệu tỉnh đó                                                                             | account_role                                       |
| Vô hiệu hóa tài khoản phải có người làm, giờ và lý do; xóa mềm phải có giờ yêu cầu                                                | account                                            |
| Loại phòng, món ăn, điểm dừng ngừng dùng thì ẩn; còn hồ sơ cũ nối tới thì không xóa được                                          | room_type, dish, extra_price, place, support_point |

Những quy tắc phải tính nhiều bảng thì **phần mềm kiểm tra**: giá trần, cọc tối đa 30%, đổi giá 1 lần mỗi 7 ngày, tối đa 3 yêu cầu mỗi đêm, một yêu cầu xế cho mỗi chỗ ngồi, hạn trả lời, đánh giá trong 14 ngày, quyền theo vụ đang mở.

## 10.7. Bảo vệ và thời gian giữ

| **Dữ liệu**                              | **Bảo vệ thế nào**                                                                                                                                         | **Giữ bao lâu (đề xuất)**                                    |
|------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|
| Mật khẩu, mã xác nhận, link mời          | Chỉ lưu dạng băm. Mật khẩu dùng Argon2id. Mã xác nhận dùng HMAC-SHA256 kèm khóa bí mật cất ngoài cơ sở dữ liệu, vì mã 6 số dễ bị dò. Link mời dùng SHA-256 | Mã xác nhận: 1 ngày. Link: hết hạn sau chuyến                |
| Giấy tờ, địa chỉ nhà, tài khoản nhận cọc | Mã hóa thêm một lớp; ảnh mở bằng link tạm, có dấu chìm tên người xem                                                                                       | Trong thời gian hợp tác, phần thêm do luật sư xác nhận       |
| Giấy khám khi đối tác báo ốm             | Kho mã hóa, chỉ văn phòng xem, có ghi lượt mở                                                                                                              | 30 ngày sau khi kết luận                                     |
| Ảnh giao dịch                            | Mã hóa thêm một lớp                                                                                                                                        | 12 tháng sau chuyến                                          |
| Vị trí                                   | Mã hóa ổ lưu, tách riêng theo tháng                                                                                                                        | 30 ngày sau chuyến                                           |
| Chat                                     | Che số điện thoại, số tài khoản trước khi gửi AI dịch                                                                                                      | 12 tháng                                                     |
| Thẻ, phiếu, số tiền                      | Sửa phải để lại bản trước và sau                                                                                                                           | Kế toán, luật sư xác nhận; sau đó bỏ thông tin nhận ra người |
| Khiếu nại, tai nạn                       | Khóa, không tự xóa khi chưa xong                                                                                                                           | Tới khi xong vụ, rồi theo luật sư                            |
| Nhật ký thao tác, lượt mở dữ liệu        | Chỉ thêm, không sửa                                                                                                                                        | Luật sư xác nhận                                             |
| Hồ sơ vụ lộ dữ liệu                      | Chỉ quản trị, chủ dự án, người bảo vệ dữ liệu xem                                                                                                          | Ít nhất 5 năm                                                |
| Email chờ tin mở tỉnh                    | Riêng tư                                                                                                                                                   | Tới khi bỏ nhận tin                                          |
| Bản sao lưu                              | Mã hóa, đặt nơi khác                                                                                                                                       | 30 ngày                                                      |

Nền tảng **không lưu**: ảnh hộ chiếu của khách, số thẻ ngân hàng, mật khẩu hay mã OTP của ngân hàng.

## 10.8. Khi có người yêu cầu xem hoặc xóa dữ liệu

1.  Khách hoặc đối tác gửi yêu cầu trong mục Tài khoản. Hệ thống xác nhận đúng người bằng mã.
2.  Phản hồi trong 2 ngày làm việc, làm xong trong 10 đến 20 ngày tùy việc.
3.  Người phụ trách kiểm tra có chuyến đang chạy, tiền chưa xong, khiếu nại hay sự cố không.
4.  Xóa mềm trước, sau 7 ngày xóa thật phần xóa được. Phần đang cần thì giữ và ghi rõ lý do cho người gửi.
5.  Ghi vào nhật ký. Bản sao lưu hết dữ liệu đó trong 30 ngày tiếp theo.

| **Dữ liệu**                                           | **Xử lý khi xóa tài khoản**                             |
|-------------------------------------------------------|---------------------------------------------------------|
| Tên, email, số điện thoại, liên hệ khẩn cấp, thiết bị | Xóa                                                     |
| Chat, vị trí, ảnh giao dịch                           | Xóa khi không còn cần cho tiền cọc hoặc vụ đang mở      |
| Đánh giá                                              | Giữ điểm và lời, đổi tên thành “Khách đã xóa tài khoản” |
| Thẻ, phiếu                                            | Giữ số liệu, bỏ thông tin nhận ra người                 |
| Hồ sơ khiếu nại, sự cố                                | Giữ tới khi xong, báo lý do cho người gửi               |
| Hồ sơ đối tác                                         | Ẩn ngay; giấy tờ xóa theo thời hạn luật sư xác nhận     |

### Khóa tạm, vô hiệu hóa, xóa mềm

- **Khóa tạm:** nhập sai 5 lần thì hệ thống tự khóa, hết giờ tự mở. Dữ liệu giữ nguyên.
- **Vô hiệu hóa:** quản trị làm khi có vi phạm, nhân viên nghỉ việc hoặc nghi bị chiếm tài khoản, phải ghi lý do. Chỉ quản trị mở lại được.
- **Xóa mềm:** chính chủ xin xóa thì tài khoản ẩn ngay. Đăng nhập lại trong 7 ngày là khôi phục, quá 7 ngày thì xóa thật. Còn vướng chuyến, tiền hoặc khiếu nại thì xong mới xóa phần đó.
- **Khi vô hiệu hóa hoặc xóa mềm:** đăng xuất mọi thiết bị ngay. Máy đang trong chuyến vẫn xem được hồ sơ chuyến và bấm SOS.
- **Tài khoản khác hồ sơ đối tác:** chỉ homestay vi phạm thì tạm ẩn homestay, người đó vẫn chạy xe được.
- **Loại phòng, món ăn, phụ phí, điểm dừng, điểm hỗ trợ:** ngừng dùng thì ẩn đi, không xóa, để thẻ và phiếu cũ còn chỗ nối.

## 10.9. Danh mục bảng và màn hình sử dụng

Bảng này dùng để kiểm tra không sót: cả 44 nhóm màn hình đều có nơi lưu. Cột “Lượt” là thứ tự lập trình ở mục 15.2.

### Tài khoản và phân quyền

| **Bảng**          | **Lưu gì**                            | **Màn hình**       | **Lượt** |
|-------------------|---------------------------------------|--------------------|----------|
| account           | Tài khoản, dùng chung cho mọi vai trò | K11, X1, L1, Q3    | 1        |
| login_identity    | Cách đăng nhập của tài khoản          | K11, X1, L1        | 1        |
| device            | Thiết bị và phiên đăng nhập           | K11, X9            | 1        |
| verification_code | Mã xác nhận gửi về máy                | X1, L1, V3, Q3     | 1        |
| role              | Vai trò                               | Q3                 | 1        |
| data_resource     | Nhóm dữ liệu và mức bảo vệ            | Q3                 | 1        |
| permission        | Từng quyền nhỏ                        | Q3                 | 1        |
| role_permission   | Vai trò nào có quyền nào              | Q3                 | 1        |
| account_role      | Gán vai trò cho tài khoản             | Q3                 | 1        |
| staff             | Hồ sơ nhân viên                       | Q3                 | 1        |
| staff_conflict    | Người nhà của nhân viên là đối tác    | Q3, V2, V5         | 1        |
| duty_shift        | Lịch trực                             | V6, Q1             | 3        |
| assist_grant      | Đối tác cho văn phòng làm hộ          | V3                 | 1        |
| access_log        | Ai đã mở dữ liệu nhạy cảm             | V2, V4, V5, V6, Q6 | 1        |
| audit_log         | Nhật ký thao tác                      | Q6                 | 1        |
| status_history    | Lịch sử đổi trạng thái của mọi hồ sơ  | Q6, V5             | 1        |

### Khách và quyền riêng tư

| **Bảng**           | **Lưu gì**                                  | **Màn hình**    | **Lượt** |
|--------------------|---------------------------------------------|-----------------|----------|
| customer           | Hồ sơ khách                                 | K11, K6         | 2        |
| emergency_contact  | Người liên hệ khẩn cấp của khách và xế      | K11, X1, V6     | 1        |
| policy_version     | Các bản điều khoản, chính sách              | K6, K11, X1, L1 | 1        |
| consent            | Lần đồng ý xử lý dữ liệu                    | K11, X1, L1     | 1        |
| data_request       | Yêu cầu về dữ liệu cá nhân                  | K11, V1         | 2        |
| data_breach        | Vụ lộ dữ liệu                               | Q6              | 4        |
| province_signup    | Email chờ tin mở tỉnh                       | K1, Q1          | 2        |
| availability_alert | Khách chờ báo khi ngày hoặc phòng trống lại | K3, K4, K11     | 1        |

### Đối tác và dịch vụ

| **Bảng**         | **Lưu gì**                           | **Màn hình**            | **Lượt** |
|------------------|--------------------------------------|-------------------------|----------|
| partner          | Hồ sơ đối tác                        | X1, X2, L1, L2, V2      | 1        |
| partner_language | Ngôn ngữ xế, chủ nhà nói được        | X2, L2, K3, K4          | 1        |
| partner_member   | Ai được quản lý hồ sơ đối tác        | X1, L1                  | 1        |
| partner_person   | Thông tin cá nhân của người đứng tên | X1, L1, V2              | 1        |
| partner_document | Giấy tờ                              | X1, L1, V2              | 1        |
| partner_visit    | Lần gặp trực tiếp                    | V2                      | 1        |
| visit_check      | Từng mục kiểm tra khi gặp            | V2                      | 1        |
| payout_account   | Tài khoản nhận cọc                   | X1, L1, V2              | 1        |
| rider            | Hồ sơ xế xe máy                      | X2, K3                  | 1        |
| rider_route      | Cung đường xế quen                   | X2, K3                  | 1        |
| driver           | Tài xế của đơn vị ô tô               | X2                      | 1        |
| driver_language  | Ngôn ngữ tài xế nói được             | X2, K3                  | 1        |
| vehicle          | Xe máy, ô tô                         | X2, K3                  | 1        |
| calendar_day     | Lịch của xế, ô tô, tài xế            | X4, X6                  | 1        |
| lodging          | Chỗ ở                                | L2, K4                  | 1        |
| lodging_amenity  | Tiện nghi của chỗ ở                  | L2, K4                  | 1        |
| room_type        | Loại phòng                           | L2, K4                  | 1        |
| room_day         | Phòng trống theo ngày                | L4, K4                  | 1        |
| eatery           | Quán ăn                              | K5, V2, V3              | 1        |
| eatery_hour      | Giờ mở cửa của quán                  | K5, V2                  | 1        |
| dish             | Món ăn                               | K5                      | 1        |
| dish_tag         | Nhãn của món                         | K5                      | 1        |
| dish_allergen    | Thành phần dễ dị ứng trong món       | K5                      | 1        |
| price_list       | Giá niêm yết, giữ mọi lần đổi        | X3, L3, K3, K4          | 1        |
| price_include    | Giá đã gồm những gì                  | X3, L3, K3, K4, K6      | 1        |
| extra_price      | Phụ phí và dịch vụ thêm              | X3, L2, L3              | 1        |
| content_review   | Bản sửa ảnh, mô tả chờ duyệt         | Q2, X2, L2              | 4        |
| media            | Ảnh, video, ghi âm, tài liệu         | X2, L2, K3, K4, K10, V2 | 1        |
| media_link       | Ảnh thuộc hồ sơ nào                  | X2, L2, K3, K4, K5, K10 | 1        |

### Chuyến đi và tiền

| **Bảng**       | **Lưu gì**                      | **Màn hình**   | **Lượt** |
|----------------|---------------------------------|----------------|----------|
| trip           | Chuyến đi                       | K2, K7         | 2        |
| trip_member    | Thành viên nhóm                 | K3, K7         | 2        |
| trip_stop      | Điểm dừng theo ngày             | K2, K5, K7     | 2        |
| own_stay       | Chỗ ở khách tự lo               | K4, K7         | 2        |
| trip_share     | Link chỉ xem cho người thân     | K7, K9         | 3        |
| trip_card      | Thẻ chuyến đi                   | K6, X6, X7     | 2        |
| room_hold      | Phiếu giữ phòng                 | K6, L6, L7     | 2        |
| change_request | Đề nghị sửa thẻ, phiếu          | K6, X6, L6     | 2        |
| reconfirm      | Hỏi lại trước ngày đi           | X6, L6, V1     | 3        |
| trip_event     | Mốc trong chuyến                | X7, K9         | 3        |
| extra_charge   | Khoản phát sinh khách đã đồng ý | K9, X7, L7     | 3        |
| deposit        | Tiền cọc                        | K6, X6, L6, V4 | 3        |
| deposit_proof  | Ảnh giao dịch                   | K6, X6, L6, V4 | 3        |
| final_payment  | Trả phần còn lại                | K9, X8, L7     | 3        |
| location_point | Vị trí trong chuyến             | X7, K9, V6     | 3        |

### Trao đổi và xử lý

| **Bảng**             | **Lưu gì**                     | **Màn hình**    | **Lượt** |
|----------------------|--------------------------------|-----------------|----------|
| conversation         | Cuộc trò chuyện                | K8, X5, L5      | 2        |
| message              | Tin nhắn                       | K8, X5, L5      | 2        |
| message_translation  | Bản dịch tin nhắn              | K8, X5, L5      | 2        |
| ai_usage             | Lượt dùng AI                   | K2, K8, Q2, Q5  | 2        |
| review               | Đánh giá                       | K10, X8, L8, Q2 | 4        |
| review_score         | Điểm từng mục của đánh giá     | K10, X8, L8     | 4        |
| guest_note           | Đối tác nhận xét khách, nội bộ | X8, L7          | 4        |
| content_report       | Báo cáo tin nhắn, đánh giá     | K8, X5, X8, Q2  | 4        |
| complaint            | Khiếu nại                      | K10, K6, V5     | 4        |
| complaint_statement  | Ý kiến từng bên                | V5, K10         | 4        |
| violation            | Vi phạm của đối tác            | V5              | 4        |
| absence_report       | Báo ốm, hỏng xe và bằng chứng  | X6, L6, V5      | 4        |
| advance              | Khoản ứng trả cho khách        | V5, Q4          | 4        |
| incident             | Sự cố, SOS                     | K9, X7, V6      | 3        |
| incident_alert       | Báo động tới từng người trực   | V6              | 3        |
| incident_step        | Việc đã làm trong sự cố        | V6              | 3        |
| task                 | Việc cần làm của văn phòng     | V1              | 1        |
| notification         | Thông báo đã gửi               | X9, K6, K9, L6  | 1        |
| notification_setting | Bật, tắt thông báo             | K11, X9         | 1        |

### Tỉnh, địa điểm và cấu hình

| **Bảng**          | **Lưu gì**                           | **Màn hình**   | **Lượt** |
|-------------------|--------------------------------------|----------------|----------|
| province          | Tỉnh                                 | K1, Q1, Q7     | 1        |
| province_text     | Giới thiệu tỉnh theo ngôn ngữ        | K1, Q7         | 2        |
| province_rule     | Bộ quy tắc của tỉnh, giữ mọi lần đổi | Q1             | 1        |
| price_cap         | Giá trần của xế                      | Q1, X3         | 1        |
| peak_season       | Mùa cao điểm                         | Q1, X3, L3     | 1        |
| required_document | Giấy tờ phải nộp theo tỉnh           | Q1, X1, L1, V2 | 1        |
| document_issuer   | Cơ quan cấp giấy tờ ở từng tỉnh      | Q1, X1, L1     | 1        |
| place             | Điểm dừng đã kiểm tra                | K2, K5, Q7     | 2        |
| place_text        | Tên và mô tả điểm dừng theo ngôn ngữ | K2, K5, Q7     | 2        |
| support_point     | Y tế, công an, sửa xe, xăng, ATM     | K5, K9, V6, V7 | 3        |
| signal_gap        | Đoạn đường mất sóng                  | Q1, V6         | 3        |
| road_alert        | Cảnh báo đường, thời tiết            | V7, K1, K9, X7 | 3        |
| road_report       | Tin đường do xế, khách báo           | X7, V7         | 3        |
| banner            | Banner trên trang chủ và trang tỉnh  | K1, Q7         | 2        |
| banner_text       | Câu trên banner theo ngôn ngữ        | K1, Q7         | 2        |
| article           | Bài viết cẩm nang                    | K1, K2, Q7     | 2        |
| article_text      | Nội dung bài viết theo ngôn ngữ      | K1, K2, Q7     | 2        |
| article_place     | Điểm dừng được nhắc trong bài        | K2, Q7         | 2        |
| media_credit      | Người chụp và quyền dùng ảnh, video  | K1, K2, Q7     | 2        |
| travel_news       | Tin lễ hội, chợ phiên                | K1, K7, Q7     | 2        |
| travel_news_text  | Nội dung tin theo ngôn ngữ           | K1, K7, Q7     | 2        |
| app_setting       | Hạn mức chung                        | Q1, Q4         | 1        |
| daily_metric      | Số liệu tổng hợp theo ngày           | Q5, X10, L9    | 4        |

## 10.10. Chuẩn hóa dữ liệu (3NF)

Chuẩn 3NF nghĩa là **mỗi thông tin chỉ ghi ở một nơi**, nên sửa một chỗ là đúng ở mọi chỗ. Toàn bộ các bảng đã được rà theo ba mức:

- **1NF:** mỗi ô chỉ chứa một giá trị, không nhồi cả danh sách.
- **2NF:** bảng có khóa ghép thì mỗi trường phải phụ thuộc cả khóa, không chỉ một phần khóa.
- **3NF:** không lưu thứ suy ra được từ một trường khác không phải khóa.

**Những chỗ đã chỉnh:**

| **Mức**             | **Trước khi chỉnh**                                                             | **Sau khi chỉnh**                                                                                   |
|---------------------|---------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| 1NF                 | Ngôn ngữ, cung đường, tiện nghi, nhãn món, chất dị ứng là danh sách trong một ô | Tách thành partner_language, driver_language, rider_route, lodging_amenity, dish_tag, dish_allergen |
| 1NF                 | Giờ mở cửa, điểm từng mục, mục kiểm tra, phần giá đã gồm nằm chung trong một ô  | Tách thành eatery_hour, review_score, visit_check, price_include                                    |
| 1NF                 | Bài giới thiệu nhiều ngôn ngữ nằm chung một ô                                   | Tách thành province_text, place_text, travel_news_text, banner_text, article_text                   |
| 2NF                 | Cơ quan cấp giấy lặp lại theo từng loại đối tác                                 | Tách thành document_issuer, mỗi tỉnh và loại giấy ghi một lần                                       |
| 3NF                 | Mức bảo mật lặp lại ở từng quyền                                                | Tách thành data_resource                                                                            |
| 3NF                 | Thẻ, phiếu chép tỉnh, giá, phần đã gồm và tổng tiền                             | Bỏ. Tỉnh lấy từ đối tác, tiền tính từ dòng giá đã khóa                                              |
| 3NF                 | Khiếu nại, báo ốm chép lại đối tác; khiếu nại chép thêm tỉnh                    | Bỏ. Lấy qua thẻ, phiếu hoặc quán                                                                    |
| 3NF                 | Vi phạm ghi cả đối tác lẫn vụ khiếu nại                                         | Chỉ ghi một trong hai                                                                               |
| 3NF                 | Giấy tờ ghi đối tác, kèm cả tài xế hoặc xe                                      | Chỉ ghi một nơi; tài xế, xe đã cho biết đối tác                                                     |
| 3NF                 | Đánh giá ghi cả chuyến lẫn khách                                                | Bỏ khách, lấy từ chuyến                                                                             |
| 3NF                 | Giờ đón chứa cả ngày, trùng với ngày đi                                         | Chỉ còn giờ đón                                                                                     |
| 3NF                 | Khoản cọc chép lại số tài khoản nhận                                            | Bỏ. Dòng tài khoản đã khóa, đổi số là thêm dòng mới                                                 |
| Trùng giữa hai bảng | Email, số điện thoại chép sang bảng cách đăng nhập                              | Chỉ giữ ở account                                                                                   |
| Số tính sẵn         | Thời gian thường trả lời nằm trong hồ sơ đối tác                                | Chuyển sang daily_metric                                                                            |

Tách bảng thì phải nối bảng nhiều hơn, nên phần nối đã được viết sẵn thành 8 khung xem và 1 phép tìm. Đội lập trình đọc thẳng từ đây như đọc một bảng, không phải tự nối. Tất cả tính lại mỗi lần đọc, không lưu thêm dữ liệu, đã chạy thử trên PostgreSQL 16.

| **Khung xem**          | **Màn hình dùng** | **Cho sẵn những gì**                                                                                   |
|------------------------|-------------------|--------------------------------------------------------------------------------------------------------|
| trip_card_view         | K6, K7, X6, X8    | Thẻ kèm đối tác, tỉnh, giá ngày, tổng tiền, phần đối tác nhận                                          |
| room_hold_view         | K6, K7, L6, L7    | Phiếu kèm đối tác, tỉnh, giá đêm, tổng tiền, phần đối tác nhận                                         |
| complaint_view         | K10, V5           | Khiếu nại kèm đối tác và tỉnh, tìm qua thẻ, phiếu hoặc quán                                            |
| violation_view         | V5                | Vi phạm kèm đối tác, để đếm số lần của từng đối tác                                                    |
| absence_view           | X6, L6, V5        | Lần báo ốm, hỏng xe kèm đối tác                                                                        |
| rider_profile_view     | K3, X2            | Hồ sơ xế: ngôn ngữ, cung đường quen, giá đang dùng, điểm trung bình, số đánh giá                       |
| lodging_profile_view   | K4, L2            | Hồ sơ chỗ ở: tiện nghi, ngôn ngữ, điểm trung bình, số đánh giá                                         |
| dish_view              | K5                | Món ăn kèm nhãn và chất dễ dị ứng                                                                      |
| free_riders (phép tìm) | K2, K3            | Nhập tỉnh, ngày đi, số ngày; trả về xế đang hoạt động, có giá, rảnh đủ mọi ngày. Dùng cho BR-34, BR-35 |

**Những chỗ cố ý giữ lại:**

| **Trường**                                              | **Vì sao giữ**                                                                                             |
|---------------------------------------------------------|------------------------------------------------------------------------------------------------------------|
| Lộ trình lúc gửi thẻ, bản trước và sau khi sửa, nhật ký | Là bản chụp để đối chiếu khi tranh chấp, chỉ đọc nguyên khối. Tách nhỏ không có lợi                        |
| Cách trả tiền, phụ phí trên thẻ, phiếu                  | Là điều hai bên đã đồng ý lúc đó. Đối tác đổi cách nhận tiền hay phụ phí sau này thì thẻ cũ không đổi theo |
| Các hạn trả lời, hạn xử lý                              | Tính theo quy tắc lúc tạo hồ sơ. Quy tắc có thể đổi, hạn đã hứa thì không                                  |
| Số tiền phải trả cuối, số nợ, lần vi phạm thứ mấy       | Là con số đã chốt làm căn cứ, phải giữ đúng như lúc chốt                                                   |
| Số phòng đã giữ (held_units)                            | Chặn hai khách giữ phòng cuối cùng một lúc. Cập nhật cùng lúc với phiếu                                    |
| Bốn số cuối tài khoản, mã băm số giấy tờ                | Để hiển thị và dò trùng mà không phải mở dữ liệu mã hóa                                                    |
| Cặp tiếng Việt, tiếng Anh của món ăn và cảnh báo        | Cố định đúng hai ngôn ngữ, mỗi ô vẫn chỉ một giá trị                                                       |
