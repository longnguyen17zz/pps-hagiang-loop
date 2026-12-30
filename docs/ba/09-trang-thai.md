# 9. Trạng thái của hồ sơ

Activity cho biết các bước, còn sơ đồ này cho biết **một hồ sơ đang ở đâu** và được phép chuyển sang đâu. Khung nét đứt là nhánh ngoài luồng chính. Tên trạng thái trong cơ sở dữ liệu nằm ở mục 9.6.

## 9.1. Hồ sơ đối tác

<img src="img/6fbf517135122003e183f9d4db14d1ffaa3e2a7a.png" title="Trạng thái hồ sơ đối tác" style="width:6.66667in;height:1.63542in" alt="Trạng thái hồ sơ đối tác" />

**Hình 28.** Trạng thái hồ sơ đối tác

## 9.2. Thẻ chuyến đi

<img src="img/86a5159893c43508dda38ea710fdbbeaeba6ead8.png" title="Trạng thái thẻ chuyến đi" style="width:6.66667in;height:1.63542in" alt="Trạng thái thẻ chuyến đi" />

**Hình 29.** Trạng thái thẻ chuyến đi

## 9.3. Phiếu giữ phòng

<img src="img/de883385d04ac3c307c46700602792b284de6018.png" title="Trạng thái phiếu giữ phòng" style="width:6.66667in;height:1.63542in" alt="Trạng thái phiếu giữ phòng" />

**Hình 30.** Trạng thái phiếu giữ phòng

## 9.4. Tiền cọc

<img src="img/5a444034265d35c35599f5ec82a269b2170ca69a.png" title="Trạng thái tiền cọc, theo dõi riêng với thẻ và phiếu" style="width:6.66667in;height:1.63542in" alt="Trạng thái tiền cọc, theo dõi riêng với thẻ và phiếu" />

**Hình 31.** Trạng thái tiền cọc, theo dõi riêng với thẻ và phiếu

Cọc tiền mặt đi thẳng từ “Chờ cọc” sang “Đã nhận cọc” khi hai bên bấm khớp số. Không cọc thì không có hồ sơ này.

## 9.5. Sự kiện làm đổi trạng thái

| **Hồ sơ**  | **Từ**         | **Sự kiện**                                           | **Sang**                             |
|------------|----------------|-------------------------------------------------------|--------------------------------------|
| Đối tác    | Đang hoạt động | Vi phạm lần 2 hoặc giấy tờ hết hạn                    | Tạm ẩn                               |
| Đối tác    | Tạm ẩn         | Hết hạn ẩn, đã nộp giấy mới hoặc đã hoàn tiền         | Đang hoạt động                       |
| Thẻ        | Chờ trả lời    | Xế đồng ý                                             | Đã xác nhận                          |
| Thẻ        | Chờ trả lời    | Từ chối hoặc quá hạn trả lời                          | Không thành                          |
| Thẻ, phiếu | Vừa gửi        | Đối tác bật “Nhận ngay”, lịch còn trống               | Đã xác nhận, đã giữ phòng            |
| Thẻ, phiếu | Vừa gửi        | Đối tác chưa bật “Nhận ngay”, lịch còn trống          | Chờ trả lời, giữ tạm ngày hoặc phòng |
| Thẻ, phiếu | Chờ trả lời    | Từ chối, quá hạn hoặc khách hủy yêu cầu               | Mở lại ngày, báo khách đã đăng ký    |
| Thẻ        | Đã xác nhận    | Xế bấm bắt đầu                                        | Đang đi                              |
| Thẻ        | Đã xác nhận    | Một bên hủy, không đến, hoặc quá hạn cọc chuyển khoản | Hủy, không đến                       |
| Thẻ        | Đang đi        | Xế bấm kết thúc                                       | Hoàn thành                           |
| Phiếu      | Đã giữ phòng   | Chủ nhà bấm “Khách đã tới”                            | Đang ở                               |
| Phiếu      | Đã giữ phòng   | Chủ nhà báo hết phòng                                 | Không ở được                         |
| Cọc        | Chờ cọc        | Khách gửi ảnh giao dịch                               | Chờ kiểm tra                         |
| Cọc        | Chờ kiểm tra   | Đối tác bấm “Đã nhận cọc”                             | Đã nhận cọc                          |
| Cọc        | Chờ cọc        | Tiền mặt: hai bên bấm khớp số lúc gặp                 | Đã nhận cọc                          |
| Cọc        | Chờ cọc        | Tiền mặt: hai số khác nhau                            | Đang đối chiếu                       |
| Cọc        | Chờ kiểm tra   | Đối tác báo chưa nhận, hoặc im lặng 12 giờ            | Đang đối chiếu                       |
| Cọc        | Đã nhận cọc    | Đối tác bỏ hẹn, hoặc khách hủy sớm                    | Phải hoàn                            |

## 9.6. Tên trạng thái trong cơ sở dữ liệu

| **Hồ sơ**     | **Tên trong bảng dữ liệu**                                                                                                                                                                                                                            |
|---------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Đối tác       | draft đang soạn, checking chờ kiểm tra, need_more cần bổ sung, meeting hẹn gặp, rejected từ chối, active đang hoạt động, hidden tạm ẩn, ended ngừng hợp tác                                                                                           |
| Thẻ           | pending chờ trả lời, change_proposed xế đề nghị sửa, confirmed đã xác nhận, running đang đi, done hoàn thành, declined từ chối, expired hết hạn, cancelled đã hủy, no_show_rider xế không đến, no_show_guest khách không đến, stopped dừng giữa chừng |
| Phiếu         | pending chờ trả lời, held đã giữ, staying đang ở, checked_out đã trả phòng, declined từ chối, expired hết hạn, cancelled đã hủy, no_room hết phòng, no_show khách không đến                                                                           |
| Cọc           | waiting chờ cọc, proof_sent chờ kiểm tra, checking đang đối chiếu, received đã nhận, applied đã trừ vào tiền, expired hết hạn, refund_due phải hoàn, refunded đã hoàn, kept đối tác giữ cọc                                                           |
| Khiếu nại     | new tiếp nhận, hearing nghe hai bên, concluded kết luận, re_reviewing đang xem lại, closed đóng                                                                                                                                                       |
| Khoản ứng trả | proposed đề xuất, approved đã duyệt, refused không duyệt, transferred đã chuyển, recovered đã đòi lại, lost không đòi được                                                                                                                            |
| Sự cố         | new mới, taken đã nhận, handling đang xử lý, closed đóng, false_alarm bấm nhầm, đã gọi xác nhận                                                                                                                                                       |
| Tài khoản     | active đang dùng, disabled bị vô hiệu hóa, soft_deleted xóa mềm, deleted đã xóa thật. Khóa tạm không phải trạng thái, xem locked_until                                                                                                                |
