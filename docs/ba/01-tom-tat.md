# 1. Tóm tắt

Rider Trip là nền tảng để khách nước ngoài **tự lên chuyến đi** và kết nối trực tiếp với xế, chỗ ở, quán ăn địa phương. Hà Giang chạy thử trước, miễn phí 3 tháng (tháng 5–7/2027). Đạt ngưỡng đề ra thì mới bật đặt chỗ, thu phí và mở thêm tỉnh.

| **Câu hỏi**         | **Trả lời ngắn**                                                                                                           |
|---------------------|----------------------------------------------------------------------------------------------------------------------------|
| Học gì từ Agoda?    | Khách tự chọn theo hồ sơ có ảnh, giá, bản đồ, đánh giá thật. Chủ nhà tự quản lý giá và ngày trống.                         |
| Học gì từ Grab?     | Duyệt giấy tờ và đào tạo trước khi nhận khách. Định vị, SOS, nhắc nghỉ trong chuyến.                                       |
| Khác hai bên ở đâu? | Chuyến đèo nhiều ngày, hẹn trước. Khách tự lên lộ trình. Văn phòng Hà Giang gặp trực tiếp từng đối tác.                    |
| Tiền đi thế nào?    | Khách trả thẳng cho đối tác. Đối tác chọn cọc chuyển khoản, cọc tiền mặt khi gặp, hoặc không cọc. Nền tảng không giữ tiền. |
| Phần mềm gồm gì?    | Web và app cho khách, một app Android cho xế và chủ nhà, web cho văn phòng và quản trị. Tổng cộng 44 nhóm màn hình.        |
| Giao diện tới đâu?  | Đã có đủ bốn bản mẫu bấm thử: app khách, web khách, app đối tác, web văn phòng.                                            |
| Chi phí, thời gian? | Khoảng 600 triệu cho 3 đợt, tháng 1–8/2027, ước tính, chưa gồm lương.                                                      |
| Còn vướng gì?       | Sở và luật sư chưa trả lời về mô hình khách tự thuê xế. Nhu cầu của khách và xế chưa được phỏng vấn.                       |

> **Cần duyệt trước:** đợt 1, khoảng 94 triệu trong tháng 1/2027, để hỏi luật, lập công ty, khảo sát Hà Giang và cho người thật dùng thử bản mẫu.

### Cách đọc tài liệu

Bố cục dựa trên khung đặc tả yêu cầu của chuẩn [<u>ISO/IEC/IEEE 29148:2018</u>](https://www.iso.org/standard/72089.html), có lược bớt cho hợp dự án. Biểu đồ dùng ký hiệu UML. Phần thiết kế đi theo thứ tự use case, activity, sequence, trạng thái, dữ liệu.

- **Người duyệt:** đọc mục 1, 2, 3, 15, 17.
- **Đội lập trình, thiết kế:** đọc mục 4 đến 13, 16 và 19.
- Quy tắc ghi **Đã chốt** là chủ dự án đã quyết. Ghi **Đề xuất** thì còn chỉnh được sau phỏng vấn.

| **Từ dùng**     | **Nghĩa**                                                                    |
|-----------------|------------------------------------------------------------------------------|
| Xế              | Người địa phương chở khách bằng xe máy, thường đi nhiều ngày.                |
| Đối tác         | Gọi chung xế, đơn vị ô tô, chỗ ở, quán ăn.                                   |
| Thẻ chuyến đi   | Bản xác nhận giữa một khách và một xế: ngày, lộ trình, giá, điều kiện hủy.   |
| Phiếu giữ phòng | Bản xác nhận giữa khách và chủ nhà cho một nơi ở.                            |
| Giá trần        | Mức cao nhất xế được niêm yết, theo loại xe và mùa.                          |
| Phần chênh      | Số tiền khách phải trả thêm khi đối tác bỏ hẹn và phải đổi sang chỗ đắt hơn. |
| Mức “Dừng”      | Cảnh báo cao nhất: đường bị chặn hoặc cơ quan chức năng yêu cầu không đi.    |
