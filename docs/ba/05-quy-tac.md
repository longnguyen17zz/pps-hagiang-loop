# 5. Quy tắc nghiệp vụ

## 5.1. Danh sách quy tắc

Đội lập trình dùng mã BR để đối chiếu khi làm và khi kiểm thử. Quy tắc ghi “Đề xuất” vẫn làm theo bản này; con số để trong cài đặt để chỉnh sau khảo sát.

| **Mã** | **Quy tắc**                                                                                                                                                                                                                                                                                        | **Tình trạng** |
|--------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|
| BR-01  | Nền tảng chỉ kết nối. Không bán gói có lịch trình và giá trọn gói, không ghép khách lẻ.                                                                                                                                                                                                            | **Đã chốt**    |
| BR-02  | Mỗi dịch vụ có giá riêng và xác nhận riêng. Không có nút mua cả chuyến.                                                                                                                                                                                                                            | Đề xuất        |
| BR-03  | Giá niêm yết luôn hiện, kèm ngày cập nhật và phần đã gồm.                                                                                                                                                                                                                                          | **Đã chốt**    |
| BR-04  | Xế không đăng giá vượt giá trần. Chỗ ở không có giá trần; tăng trên 30% thì văn phòng hỏi lại, giá mới vẫn hiện.                                                                                                                                                                                   | Đề xuất        |
| BR-05  | Đổi giá tối đa 1 lần mỗi 7 ngày. Giá mới chỉ áp dụng cho thẻ, phiếu gửi sau đó.                                                                                                                                                                                                                    | Đề xuất        |
| BR-06  | Mỗi 30 ngày hỏi đối tác giá còn đúng không. Không trả lời thì giá giữ nguyên và vẫn hiện.                                                                                                                                                                                                          | **Đã chốt**    |
| BR-07  | Xế trả lời thẻ trong 4 giờ, chuyến đi trong 48 giờ tới thì 1 giờ. Chủ nhà trả lời phiếu trong 2 giờ, khách đến ở ngay hôm đó thì 30 phút. Từ 22:00 đến 6:00 không tính giờ, trừ khách cần chỗ ngay đêm đó.                                                                                         | Đề xuất        |
| BR-08  | Một xế chỉ có một chuyến mỗi ngày. Số phòng giữ không vượt số phòng mở bán.                                                                                                                                                                                                                        | Đề xuất        |
| BR-09  | Mỗi xe máy chở một khách. Nhóm 4 người cần 4 xế, 4 thẻ.                                                                                                                                                                                                                                            | Đề xuất        |
| BR-10  | Mỗi đêm khách gửi tối đa 3 yêu cầu phòng. Một nơi đồng ý thì các yêu cầu còn lại tự hủy.                                                                                                                                                                                                           | Đề xuất        |
| BR-11  | Đối tác chọn một trong ba cách: cọc chuyển khoản, cọc tiền mặt khi gặp, không cọc. Tiền đi thẳng, có minh chứng hoặc hai bên cùng xác nhận.                                                                                                                                                        | **Đã chốt**    |
| BR-12  | Cọc tối đa 30%. Chuyển khoản thì trong 24 giờ; khách đi theo nhóm tính từ lúc xế cuối cùng đồng ý, tối đa 48 giờ. Đi trong vòng 24 giờ tới thì không cần cọc trước.                                                                                                                                | Đề xuất        |
| BR-13  | Khách trả tối đa hai lần: cọc và phần còn lại khi kết thúc. Không cọc thì trả một lần. Chỉ dùng tiền Việt.                                                                                                                                                                                         | **Đã chốt**    |
| BR-14  | Đối tác bỏ hẹn trả phần chênh khi khách phải đổi sang chỗ đắt hơn.                                                                                                                                                                                                                                 | **Đã chốt**    |
| BR-15  | Nền tảng ứng trả tối đa 500.000đ mỗi vụ, 10 triệu trong 3 tháng.                                                                                                                                                                                                                                   | **Đã chốt**    |
| BR-16  | Phí ở giai đoạn 2 trừ từ đối tác. Khách chỉ thấy một giá.                                                                                                                                                                                                                                          | **Đã chốt**    |
| BR-17  | Định vị chỉ bật từ lúc bắt đầu tới lúc kết thúc chuyến, lấy chính từ máy của xế.                                                                                                                                                                                                                   | Đề xuất        |
| BR-18  | Xế chạy tối đa 8 giờ mỗi ngày, nhắc nghỉ sau 2 giờ liên tục.                                                                                                                                                                                                                                       | Đề xuất        |
| BR-19  | Chỉ người có thẻ, phiếu hoặc chuyến đi qua khu vực đó mới được đánh giá, trong 14 ngày.                                                                                                                                                                                                            | Đề xuất        |
| BR-20  | Văn phòng không được đồng ý thẻ, giữ phòng hay bấm “Đã nhận cọc” thay đối tác.                                                                                                                                                                                                                     | Đề xuất        |
| BR-21  | AI chỉ gợi ý điểm văn phòng đã kiểm tra. Số km và giờ chạy lấy từ bản đồ.                                                                                                                                                                                                                          | Đề xuất        |
| BR-22  | Không dùng chữ “tour”, “hướng dẫn viên”, “giá trọn gói” trên sản phẩm.                                                                                                                                                                                                                             | **Đã chốt**    |
| BR-23  | Không có cọc chuyển khoản thì khách cũng phải bấm “Tôi vẫn đi” trước 3 ngày và tối hôm trước. Văn phòng liên hệ từ 20:00; tới 22:00 vẫn không được thì mở lại ngày hoặc phòng.                                                                                                                     | Đề xuất        |
| BR-24  | Khách bỏ hẹn nơi không có cọc trước thì trong 12 tháng chỉ gửi được yêu cầu tới nơi nhận cọc chuyển khoản. Khách được báo trước điều này và được khiếu nại.                                                                                                                                        | Đề xuất        |
| BR-25  | Nền tảng, văn phòng không giữ hộ tiền cọc. Xế không cầm cọc hộ chủ nhà.                                                                                                                                                                                                                            | Đề xuất        |
| BR-26  | Đối tác tự bật “Nhận ngay” thì yêu cầu hợp lệ được xác nhận liền, có nhãn “Xác nhận ngay” và ưu tiên hiện trước. 7 ngày không mở lịch thì hỏi lại, không trả lời thì tạm tắt. Trùng khách thì theo BR-14 và tắt 30 ngày.                                                                           | Đề xuất        |
| BR-27  | Qua nửa hạn trả lời thì nhắc đối tác và hiện sẵn nơi khác cho khách; còn một phần tư hạn thì văn phòng gọi. Hồ sơ hiện thời gian thường trả lời, tính từ 5 yêu cầu trở lên trong 90 ngày.                                                                                                          | Đề xuất        |
| BR-28  | Từ lúc khách gửi yêu cầu, ngày của xế hoặc số phòng được giữ tạm tới khi đối tác trả lời, quá hạn hoặc khách hủy. Chọn hoặc nhắn tin thì chưa giữ. Khách khác thấy giờ có kết quả, không gửi được, nhưng bấm được “Báo tôi nếu trống lại”.                                                         | **Đã chốt**    |
| BR-29  | Mỗi khách chỉ có một yêu cầu xế đang chờ cho mỗi chỗ ngồi trong cùng ngày. Xế đề nghị sửa thì khách có 2 giờ để đồng ý, quá hạn thì mở lại ngày.                                                                                                                                                   | Đề xuất        |
| BR-30  | App đối tác có nút “Tôi bận ngày này” ở màn hình đầu. Mỗi tối nhắc đối tác xác nhận lịch 7 ngày tới bằng một lần bấm.                                                                                                                                                                              | Đề xuất        |
| BR-31  | Báo ốm, hỏng xe phải có bằng chứng. Hỏng xe, mất điện, ngập: gửi ảnh hoặc video kèm vị trí khi báo. Ốm: gọi video với văn phòng trong 30 phút. Trong 3 ngày gửi hóa đơn sửa hoặc giấy khám. Không có thì tính là bỏ hẹn.                                                                           | **Đã chốt**    |
| BR-32  | Báo xong thì lịch bị khóa ngay: ốm ít nhất 2 ngày, hỏng xe tới khi gửi ảnh đã sửa. Miễn phần bù tối đa 2 lần trong 12 tháng, từ lần 3 chủ dự án xem xét.                                                                                                                                           | **Đã chốt**    |
| BR-33  | Chỉ xế bấm bắt đầu và kết thúc, khách được báo. Nút SOS mở từ giờ hẹn đón, dù xế chưa bấm. Số tiền vẫn do hai bên xác nhận.                                                                                                                                                                        | **Đã chốt**    |
| BR-34  | Khách đi cùng xế xe máy: ngay ở bước chọn số người, hệ thống đếm xế rảnh đủ mọi ngày của chuyến. Đủ thì chỉ báo số xế rảnh, tới bước chọn xế mới hiện tên và giá. Thiếu thì báo còn mấy xế, gợi ý hai ngày gần nhất đủ xế, và chưa cho đi tiếp.                                                    | **Đã chốt**    |
| BR-35  | Bước chọn xế chọn sẵn một nhóm theo “Đánh giá cao” hoặc “Tiết kiệm”, khách đổi được. “Đánh giá cao” ưu tiên các xế chênh giá không quá 100.000đ mỗi ngày, chênh hơn thì ghi rõ; bằng điểm thì xế “Nhận ngay” đứng trước. Mỗi xế nhận đúng giá của mình, phần chia đều chỉ để nhóm khách tiện tính. | **Đã chốt**    |

## 5.2. Ba cách trả tiền

Không phải xế hay chủ nhà nào cũng dùng chuyển khoản. Đối tác tự chọn cách hợp với mình; khách thấy cách trả ngay trên hồ sơ, trước khi gửi yêu cầu.

|                  | **Cọc chuyển khoản**                      | **Cọc tiền mặt khi gặp**                    | **Không cọc**                |
|------------------|-------------------------------------------|---------------------------------------------|------------------------------|
| Trả lần đầu      | 30% trong 24 giờ sau khi đối tác đồng ý   | 30% lúc gặp: xế đón khách, khách nhận phòng | Không                        |
| Trả lần cuối     | Phần còn lại khi kết thúc                 | Phần còn lại khi kết thúc                   | Toàn bộ khi kết thúc         |
| Ví dụ 2.100.000đ | 630.000đ trước, 1.470.000đ cuối           | 630.000đ lúc đón, 1.470.000đ cuối           | 2.100.000đ cuối              |
| Bằng chứng       | Ảnh giao dịch, đối tác bấm đã nhận        | Hai bên cùng bấm số tiền                    | Hai bên cùng bấm lúc cuối    |
| Khách không đến  | Đối tác giữ cọc                           | Đối tác không có khoản bù                   | Đối tác không có khoản bù    |
| Đối tác bỏ hẹn   | Hoàn cọc, trả phần chênh                  | Trả phần chênh                              | Trả phần chênh               |
| Hợp với          | Người quen dùng ngân hàng, mùa đông khách | Xế cần tiền xăng, người chỉ dùng tiền mặt   | Người mới, muốn dễ được chọn |

- **Đổi cách nhận tiền** chỉ áp dụng cho yêu cầu gửi sau đó.
- **Chưa có tài khoản:** đối tác dùng được tài khoản người nhà, có giấy ủy quyền và văn phòng kiểm tra; hoặc Mobile Money. Cần kiểm chứng khách nước ngoài có chuyển vào Mobile Money được không.
- **Khách trả tiền mặt** được nhắc rút tiền trước khi rời thành phố Hà Giang, kèm số cần mang, vì dọc đường ít ATM.
- **Mất sóng lúc gặp:** quét mã trên máy nhau, có sóng thì tự gửi.
- **Văn phòng giải thích trước** khi đối tác chọn: không cọc trước thì khách không đến là mất ngày đó.

## 5.3. Hủy và bỏ hẹn

| **Trường hợp**                                                    | **Với xế**                             | **Với chỗ ở**                             |
|-------------------------------------------------------------------|----------------------------------------|-------------------------------------------|
| Khách hủy sớm                                                     | Trước 48 giờ: hoàn đủ cọc              | Trước 3 ngày: hoàn đủ cọc                 |
| Khách hủy muộn hoặc không đến                                     | Mất cọc                                | Mất cọc                                   |
| Đối tác hủy hoặc không đến                                        | Hoàn đủ cọc trong ngày, trả phần chênh | Hoàn đủ cọc trong ngày, trả phần chênh    |
| Đối tác báo ngay khi ốm, hỏng xe, mất điện, ngập và có bằng chứng | Hoàn đủ cọc, không trả phần chênh      | Đổi ngày hoặc hoàn đủ, không tính vi phạm |
| Đường bị cảnh báo mức “Dừng”, thiên tai                           | Đổi ngày hoặc hoàn đủ                  | Đổi ngày hoặc hoàn đủ                     |

Bảng trên tính cho trường hợp **đã có cọc**. Chưa thu cọc thì không có tiền để hoàn hoặc giữ; đối tác bỏ hẹn vẫn phải trả phần chênh. Khách bỏ hẹn thì áp dụng BR-24.

Đối tác không chịu trả thì bị tạm ẩn. Nền tảng ứng cho khách tối đa 500.000đ mỗi vụ, tính chung cả cọc và phần chênh, rồi đòi lại đối tác. Hạn mức cả 3 tháng là 10 triệu.

| **Vi phạm của đối tác**                               | **Lần 1**               | **Lần 2**      | **Lần 3**             |
|-------------------------------------------------------|-------------------------|----------------|-----------------------|
| Xế hủy trong 48 giờ, không có lý do chính đáng        | Nhắc                    | Tạm ẩn 14 ngày | Ngừng hợp tác         |
| Xế không đến, không báo                               | Tạm ẩn 30 ngày          | Ngừng hợp tác  | –                     |
| Chủ nhà báo hết phòng sau khi đã giữ                  | Nhắc                    | Tạm ẩn 14 ngày | Đề nghị ngừng hợp tác |
| Bật “Nhận ngay” mà trùng khách vì không cập nhật lịch | Tắt “Nhận ngay” 30 ngày | Tạm ẩn 14 ngày | Đề nghị ngừng hợp tác |
| Quán thu cao hơn giá niêm yết                         | Nhắc                    | Tạm ẩn 14 ngày | Gỡ khỏi nền tảng      |

Văn phòng nghe hai bên rồi mới bấm áp dụng. Chỉ đếm số lần trong 12 tháng gần nhất. Lỗi nặng như rượu bia, giấy tờ giả, khai ốm giả, bỏ khách giữa đường, quấy rối thì dừng ngay.

### Ví dụ: khi nào bị trùng khách

- **Hai khách cùng đặt trong app:** không trùng. Emma gửi yêu cầu ngày 10/1 lúc 9:00, ngày này được giữ tạm. John vào lúc 9:05 thấy ngày đang được giữ và không gửi được.
- **Xế nhận khách ngoài app:** trùng. Khách quen gọi điện đặt Tuấn ngày 10/1, Tuấn quên đánh dấu bận. Emma đặt trên app và được xác nhận liền vì Tuấn bật “Nhận ngay”.
- **Homestay bán phòng ở nhiều nơi:** trùng. Phòng cuối đã bán trên trang khác, chủ nhà quên giảm số phòng trên app.
- **Không bật “Nhận ngay”:** ít trùng hơn, vì đối tác xem lại lịch rồi mới bấm đồng ý.

## 5.4. Cảnh báo đường và thời tiết

| **Mức**   | **Khi nào**                                       | **Hệ thống làm gì**                                             |
|-----------|---------------------------------------------------|-----------------------------------------------------------------|
| Thông tin | Mưa nhẹ, lễ hội, đường đông                       | Hiện trên lộ trình                                              |
| Chú ý     | Nguy cơ sạt lở, mưa to, sương mù dày              | Báo khách và xế, gợi ý đổi giờ hoặc đổi đường                   |
| Dừng      | Đường bị chặn, cơ quan chức năng yêu cầu không đi | Báo ngay, văn phòng gọi từng chuyến, cho đổi ngày hoặc hoàn cọc |

Mỗi cảnh báo phải có nguồn, giờ đăng và giờ hết hạn. AI chỉ dịch, không tự tạo cảnh báo. Không có tin thì ghi “Chưa có cảnh báo”, không ghi “đường an toàn”.
