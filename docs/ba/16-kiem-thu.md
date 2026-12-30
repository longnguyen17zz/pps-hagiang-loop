# 16. Kiểm thử và nghiệm thu

Dưới đây là các tình huống quan trọng nhất. Bộ đầy đủ nằm trong bốn tài liệu đặc tả chi tiết.

| **Mã** | **Tình huống**                                                               | **Kết quả đúng**                                                                                | **Quy tắc**  |
|--------|------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------|--------------|
| TC-01  | Emma đã gửi thẻ ngày 10/1, John chọn cùng xế, cùng ngày                      | John không gửi được, thấy giờ có kết quả và xế khác còn trống                                   | BR-08        |
| TC-02  | Còn 1 phòng, hai người giữ cùng lúc                                          | Chỉ một người giữ được                                                                          | BR-08        |
| TC-03  | Xế nhập giá cao hơn giá trần                                                 | Không lưu, hiện giá trần                                                                        | BR-04        |
| TC-04  | Xế đổi giá khi có thẻ đã xác nhận                                            | Thẻ giữ giá cũ, hồ sơ hiện giá mới                                                              | BR-05        |
| TC-05  | Xế không trả lời trong 4 giờ, chuyến còn xa                                  | Thẻ hết hiệu lực, lịch không bị khóa                                                            | BR-07        |
| TC-06  | Khách không chuyển khoản cọc trong 24 giờ                                    | Thẻ hủy, ngày mở lại                                                                            | BR-12        |
| TC-07  | Khách gửi ảnh giao dịch, đối tác báo chưa nhận                               | Vẫn giữ chỗ, văn phòng nhận việc đối chiếu                                                      | BR-11        |
| TC-08  | Chuyến 2.100.000đ, đã cọc 630.000đ, đi đủ                                    | Hiện còn phải trả 1.470.000đ                                                                    | BR-13        |
| TC-09  | Cũng chuyến đó, dừng sau 2 ngày                                              | Hiện còn phải trả 770.000đ và hỏi lý do                                                         | BR-13        |
| TC-10  | Chủ nhà không hoàn cọc 300.000đ và phần chênh 400.000đ                       | Ứng tối đa 500.000đ, đối tác nợ đủ 700.000đ                                                     | BR-15        |
| TC-11  | Nhóm 4 người chọn xe máy                                                     | Báo cần 4 xế, tạo 4 thẻ riêng                                                                   | BR-09        |
| TC-12  | Tắt máy chủ rồi bấm SOS                                                      | Vẫn gọi được 115, 113 và văn phòng                                                              | UC-09        |
| TC-13  | SOS lúc 2 giờ sáng, không ai nhận                                            | 2 phút báo người dự phòng, 5 phút báo chủ dự án                                                 | UC-09        |
| TC-14  | Bật chế độ máy bay giữa chuyến                                               | Vẫn mở được hồ sơ và điểm y tế                                                                  | Mục 13.3     |
| TC-15  | Chuyến kết thúc                                                              | Định vị tắt ngay                                                                                | BR-17        |
| TC-16  | Người không có thẻ, phiếu gửi đánh giá                                       | Không gửi được                                                                                  | BR-19        |
| TC-17  | Văn phòng thử đồng ý thẻ thay xế                                             | Không có quyền                                                                                  | BR-20        |
| TC-18  | Đăng cảnh báo không có nguồn                                                 | Không đăng được                                                                                 | Mục 5.4      |
| TC-19  | Nhân viên Hà Giang tìm hồ sơ tỉnh khác                                       | Không thấy                                                                                      | Mục 10.3     |
| TC-20  | Văn phòng mở căn cước mà không chọn lý do                                    | Không mở được; chọn rồi thì có dòng trong nhật ký                                               | Mục 10.3     |
| TC-21  | Một người vừa là xế vừa là chủ nhà                                           | Một tài khoản, chuyển qua lại hai hồ sơ                                                         | Mục 10.1     |
| TC-22  | Khách xóa tài khoản khi đang có khiếu nại                                    | Xóa phần được phép, phần còn lại ghi rõ lý do giữ                                               | Mục 10.8     |
| TC-23  | Khách rút đồng ý chia sẻ vị trí giữa chuyến                                  | Máy khách ngừng gửi ngay, máy xế vẫn định vị                                                    | UC-17        |
| TC-24  | Quản trị thử xóa nhật ký                                                     | Không có nút, cơ sở dữ liệu cũng chặn                                                           | Mục 10.6     |
| TC-25  | Cọc tiền mặt: xế bấm 500.000đ, khách bấm 630.000đ                            | Chưa ghi nhận cọc, văn phòng nhận việc gọi ngay                                                 | BR-11        |
| TC-26  | Xế không nhận cọc, chuyến 2.100.000đ, đi đủ                                  | Kết thúc hiện phải trả 2.100.000đ                                                               | BR-13        |
| TC-27  | Khách không bấm “Tôi vẫn đi”, văn phòng không liên hệ được                   | 22:00 mở lại ngày cho xế, khách được báo                                                        | BR-23        |
| TC-28  | Khách từng bỏ hẹn gửi yêu cầu tới nơi không cọc                              | Không gửi được, được gợi ý nơi nhận chuyển khoản                                                | BR-24        |
| TC-29  | Xế đổi từ chuyển khoản sang tiền mặt khi có thẻ đã xác nhận                  | Thẻ cũ giữ cách cũ                                                                              | Mục 5.2      |
| TC-30  | Quản trị vô hiệu hóa xế đang chở khách                                       | Bị đăng xuất mọi máy; máy đang trong chuyến vẫn xem hồ sơ và bấm SOS được                       | Mục 10.8     |
| TC-31  | Khách xin xóa tài khoản, 5 ngày sau đăng nhập lại                            | Tài khoản và dữ liệu khôi phục đủ                                                               | Mục 10.8     |
| TC-32  | Khách nhập tên hiển thị dài 81 ký tự                                         | Báo ngay tại ô nhập, không lưu, không tự cắt chữ                                                | Mục 19       |
| TC-33  | Chủ nhà bật “Nhận ngay”, còn phòng, khách gửi phiếu                          | Đã giữ phòng liền, không qua bước chờ                                                           | BR-26        |
| TC-34  | Khách gửi thẻ lúc 2:00 sáng cho chuyến tuần sau                              | Hạn trả lời là 10:00 sáng, khách thấy giờ này                                                   | BR-07        |
| TC-35  | Khách gửi phiếu lúc 23:00 để ở ngay đêm đó                                   | Hạn trả lời là 23:30, không tạm dừng ban đêm                                                    | BR-07        |
| TC-36  | Xế có 4 giờ để trả lời, đã qua 3 giờ                                         | Văn phòng có việc gọi nhắc, nhưng không bấm đồng ý thay được                                    | BR-20, BR-27 |
| TC-37  | John đã bấm “Báo tôi nếu trống lại”, xế từ chối Emma                         | Ngày mở lại, John được báo ngay                                                                 | BR-28        |
| TC-38  | Emma đang chờ xế Tuấn, gửi thêm yêu cầu cho xế khác cùng ngày, cùng chỗ ngồi | Không gửi được, hỏi có hủy yêu cầu cũ không                                                     | BR-29        |
| TC-39  | Xế trùng khách, lần trước cách đây 13 tháng                                  | Tính là lần 1                                                                                   | Mục 5.3      |
| TC-40  | Xế báo ốm, qua 3 ngày không gửi giấy khám                                    | Tính là bỏ hẹn: hoàn cọc và trả phần chênh                                                      | BR-31        |
| TC-41  | Xế vừa báo ốm, thử mở lại lịch để nhận khách khác                            | Không mở được trong thời gian khóa                                                              | BR-32        |
| TC-42  | Quá giờ đón, xế chưa bấm bắt đầu, khách bấm SOS                              | Văn phòng nhận được vị trí và thẻ như bình thường                                               | BR-33        |
| TC-43  | Nhóm 5 người đi 3 ngày, ngày đó chỉ còn 3 xế rảnh                            | Báo còn 3 xế, hiện hai ngày gần nhất đủ 5 xế, chưa cho đi tiếp                                  | BR-34        |
| TC-44  | Xế rảnh ngày 1 và 3 nhưng bận ngày 2 của chuyến 3 ngày                       | Xế đó không hiện trong danh sách                                                                | BR-34        |
| TC-45  | Nhóm 3 người đi 3 ngày, chọn xế 600.000đ, 700.000đ và 700.000đ               | Ba thẻ 1.800.000đ, 2.100.000đ, 2.100.000đ; hiện chia đều 2.000.000đ mỗi người                   | BR-35        |
| TC-46  | Ngày 2 đi 8:00, khách kéo Dinh Vương ra sau Lũng Cú                          | Quãng đường từ 110 lên 127 km, giờ tới tính lại thành 18:30; báo trời tối và đi vòng thêm 17 km | UC-03        |

Trước khi mở cho khách còn phải chạy một vòng Hà Giang thật, khôi phục thử từ bản sao lưu và diễn tập một vụ tai nạn.
