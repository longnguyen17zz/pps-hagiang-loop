# 2. Bài toán và phạm vi

## 2.1. Vấn đề cần giải quyết

| **Bên**        | **Đang vướng gì**                                  | **Nền tảng giúp gì**                                      |
|----------------|----------------------------------------------------|-----------------------------------------------------------|
| Khách          | Khó biết xế nào an toàn, khác ngôn ngữ, khó so giá | Hồ sơ đã duyệt, giá niêm yết, chat có dịch, đánh giá thật |
| Xế             | Phụ thuộc công ty tour và mối quen                 | Có khách trực tiếp, có hồ sơ uy tín riêng                 |
| Chỗ ở, quán ăn | Khách chỉ ghé khi có người giới thiệu              | Hiện đúng lúc khách lên lộ trình qua khu vực đó           |

> Cột “Đang vướng gì” là giả định. Đợt 1 phải phỏng vấn ít nhất 10 xế, 10 chủ nhà và 15 khách để kiểm chứng.

## 2.2. Mục tiêu

- **Tầm nhìn:** nền tảng du lịch tự túc cho cả nước.
- **Giai đoạn 1:** chứng minh khách nước ngoài tìm được đối tác địa phương và đi chuyến thật qua nền tảng.
- **Khách chính:** người nước ngoài đi tự túc. Khách Việt vẫn dùng được.

<img src="img/f463ade7b2a553c21bc99859c07c0d0a72685b4d.png" title="Rider Trip đứng ở giữa để kết nối, tiền đi thẳng từ khách tới đối tác" style="width:6.66667in;height:3.26042in" alt="Rider Trip đứng ở giữa để kết nối, tiền đi thẳng từ khách tới đối tác" />

**Hình 1.** Rider Trip đứng ở giữa để kết nối, tiền đi thẳng từ khách tới đối tác

## 2.3. Phạm vi từng giai đoạn

| **Hạng mục** | **Giai đoạn 1: kết nối miễn phí**          | **Giai đoạn 2: đặt chỗ**               |
|--------------|--------------------------------------------|----------------------------------------|
| Điểm đến     | Hà Giang; nơi khác hiện “Sắp ra mắt”       | Mở thêm khi đủ đối tác                 |
| Lộ trình     | AI gợi ý, khách tự sửa và lưu              | Đi liền nhiều tỉnh                     |
| Xế xe máy    | Hồ sơ, giá ngày, chat, Thẻ chuyến đi       | Thêm ô tô; hợp đồng vận chuyển điện tử |
| Chỗ ở        | Ảnh, giá, phòng trống, Phiếu giữ phòng     | Đặt phòng, biên lai riêng              |
| Ăn uống      | Thông tin, giá, vị trí                     | Đặt bàn nếu quán hỗ trợ                |
| Thanh toán   | Trả thẳng đối tác, nền tảng lưu minh chứng | Qua nền tảng, phí trừ từ đối tác       |
| An toàn      | Định vị trong chuyến, SOS, cảnh báo đường  | Giữ nguyên                             |

**Không làm:** bán gói trọn chuyến, ghép khách lẻ thành đoàn, dịch vụ hướng dẫn viên, gọi xe đi ngay theo cuốc.

## 2.4. Thế nào là thành công sau 3 tháng

| **Chỉ số**                         | **Ngưỡng đề xuất** | **Đo bằng**                    |
|------------------------------------|--------------------|--------------------------------|
| Xế đã duyệt và còn hoạt động       | ≥ 30               | Có trả lời khách trong 30 ngày |
| Chỗ ở đã duyệt                     | ≥ 40               | Hồ sơ đang hiển thị            |
| Chuyến trong tháng thứ 3           | ≥ 30               | Thẻ hai bên đã xác nhận        |
| Tỷ lệ chuyến của khách nước ngoài  | ≥ 50%              | Quốc tịch khách khai           |
| Điểm đánh giá trung bình           | ≥ 4,5/5            | Đánh giá sau chuyến            |
| Sự cố nghiêm trọng chưa xử lý xong | 0                  | Sổ sự cố của văn phòng         |

Đạt đủ thì sang giai đoạn 2. Thiếu một chỉ số thì sửa và chạy thêm.
