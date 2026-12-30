# 13. Kiến trúc và yêu cầu kỹ thuật

## 13.1. Sơ đồ hệ thống

<img src="img/eabd8b49c8c3e16cc05919dcbaea55fc4100b861.png" title="Kiến trúc hệ thống; khung nét đứt là dịch vụ bên ngoài" style="width:6.45833in;height:3.77083in" alt="Kiến trúc hệ thống; khung nét đứt là dịch vụ bên ngoài" />

**Hình 75.** Kiến trúc hệ thống; khung nét đứt là dịch vụ bên ngoài

- **Một hệ thống NestJS duy nhất,** chia thành nhiều phần rõ ràng. Đội nhỏ dễ làm, sau này tách riêng được phần nặng như định vị, ghép xế, thanh toán. Redis lo hẹn giờ, bộ nhớ đệm và chia tin chat; dữ liệu thật luôn nằm ở PostgreSQL.
- **Mỗi tỉnh là một bộ cấu hình:** giá trần, mùa, giấy tờ, số khẩn cấp. Mở tỉnh mới không phải viết lại phần mềm.
- **Bản đồ dùng OpenStreetMap,** lưu về máy được khi mất sóng. Bản mẫu chạy trên máy đang dùng OpenFreeMap, miễn phí, dùng kinh doanh được.
- **Dịch vụ ngoài hỏng thì chỉ phần đó tạm ngừng.** Chat vẫn gửi được bản gốc, thẻ và phiếu vẫn xác nhận được.

## 13.2. Vì sao có cả web và app

| **Lúc**                                  | **Web**                         | **App**                     |
|------------------------------------------|---------------------------------|-----------------------------|
| Tìm hiểu, lên lộ trình, gửi yêu cầu, cọc | Có, không cần cài               | Có                          |
| Xem lộ trình và vị trí trực tiếp         | Có, vị trí lấy từ máy của xế    | Có                          |
| Khi mất sóng                             | Có thể mất bản lưu, nên kèm PDF | Chắc chắn hơn               |
| Cảnh báo khi khóa máy                    | Qua email                       | Thông báo ngay              |
| SOS                                      | Gửi vị trí lúc bấm              | Thêm tự gửi lại khi có sóng |

## 13.3. Chạy tốt tới mức nào

| **Yêu cầu**        | **Mục tiêu đề xuất**                                                                     |
|--------------------|------------------------------------------------------------------------------------------|
| Quy mô bản đầu     | 300 người dùng cùng lúc, 200 chuyến đang chạy, vào mùa cao điểm                          |
| Tốc độ             | Trang đầu dưới 3 giây bằng 4G; tìm kiếm dưới 2 giây; bản dịch chat dưới 5 giây           |
| SOS tới người trực | Dưới 10 giây khi có mạng                                                                 |
| Độ ổn định         | Chạy 99,5% thời gian, ngừng tối đa khoảng 3,6 giờ mỗi tháng                              |
| Mất sóng           | Mở được lộ trình, thẻ, phiếu, số khẩn cấp; tự gửi bù khi có sóng                         |
| Sao lưu            | Mất tối đa 1 giờ dữ liệu, chạy lại trong 4 giờ, giữ bản sao 30 ngày                      |
| Bảo mật            | Mã hóa khi truyền và lưu; nhân viên đăng nhập hai bước; thuê ngoài kiểm tra trước khi mở |
| Dễ dùng            | 4 trong 5 đối tác dùng thử tự làm xong việc chính, không cần chỉ                         |

## 13.4. Máy chủ

Đề xuất **thuê máy chủ trong nước để chạy chính, máy công ty giữ bản sao lưu**. Máy công ty hiện có một ổ cứng, chưa có bộ lưu điện, nên chưa đủ để chạy SOS và lưu tiền cọc. Phương án này chờ chủ dự án xác nhận.
