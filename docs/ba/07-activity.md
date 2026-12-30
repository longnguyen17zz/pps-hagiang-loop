# 7. Activity: luồng nghiệp vụ

Mỗi cột là một bên. Chấm đen là bắt đầu, chấm có viền là kết thúc, hình thoi là chỗ rẽ nhánh, chữ cam trong ngoặc là điều kiện. Ô cam, đỏ là nhánh ngoại lệ hoặc khẩn cấp.

## 7.1. Toàn bộ một chuyến

Luồng chung, nối UC-03 đến UC-11; từng use case được vẽ kỹ ở các mục sau. Bước nào khách không cần thì bỏ qua được.

<img src="img/d438d2e653d616ca812eac4dfc2ccbeaafdcaf77.png" title="Activity: toàn bộ một chuyến" style="width:6.66667in;height:7.04167in" alt="Activity: toàn bộ một chuyến" />

**Hình 6.** Activity: toàn bộ một chuyến

Hệ thống hỏi lại đối tác trước 3 ngày và lúc 18:00 hôm trước. Khách không có cọc chuyển khoản cũng được hỏi. Đến 20:00 chưa trả lời thì văn phòng gọi. Nếu đối tác báo không đi được thì chuyển sang UC-07.

## 7.2. UC-01. Đăng ký, duyệt đối tác

<img src="img/49ebfaaf399f48362058840ef48dc3679a836c33.png" title="Activity: đăng ký và duyệt đối tác" style="width:6.66667in;height:6.46875in" alt="Activity: đăng ký và duyệt đối tác" />

**Hình 7.** Activity: đăng ký và duyệt đối tác

## 7.3. UC-02. Đăng giá, lịch, phòng

<img src="img/b6183e7f552491f4ca168a55fa753694330c3ed4.png" title="Activity: đăng giá, lịch và phòng" style="width:6.66667in;height:5.03125in" alt="Activity: đăng giá, lịch và phòng" />

**Hình 8.** Activity: đăng giá, lịch và phòng

## 7.4. UC-03. Lên lộ trình

<img src="img/322b7f30b22b7429593708c73654e5884a44ad0b.png" title="Activity: lên lộ trình" style="width:6.66667in;height:6.78125in" alt="Activity: lên lộ trình" />

**Hình 9.** Activity: lên lộ trình

AI chỉ sắp thứ tự từ các điểm đã kiểm tra. Số km và giờ chạy luôn lấy từ bản đồ.

## 7.5. UC-04. Chọn, nhắn đối tác

<img src="img/240dd7a75f3408076f9623b5870c95fd1a961743.png" title="Activity: chọn và nhắn đối tác" style="width:6.66667in;height:6.05208in" alt="Activity: chọn và nhắn đối tác" />

**Hình 10.** Activity: chọn và nhắn đối tác

## 7.6. UC-05 và UC-06. Gửi yêu cầu, đặt cọc

<img src="img/8e45a0be8539204ebb6a545d68564b6cba777551.png" title="Activity: gửi yêu cầu và đặt cọc" style="width:6.66667in;height:7.04167in" alt="Activity: gửi yêu cầu và đặt cọc" />

**Hình 11.** Activity: gửi yêu cầu và đặt cọc

“Cách khác” là cọc tiền mặt khi gặp hoặc không cọc: hồ sơ mở ngay, tiền trả sau. Quá hạn trả lời được xử lý như bị từ chối. Đối tác bật “Nhận ngay” thì bỏ qua bước “Trả lời”. Bị từ chối, quá hạn hoặc khách hủy thì ngày giữ tạm được mở lại. Nhánh “chưa thấy tiền” gồm cả trường hợp đối tác im lặng quá 12 giờ.

## 7.7. UC-07. Hủy, bỏ hẹn

<img src="img/c7eab94d2d13eecd34fa6d3cb9030f6a4e6c7c4b.png" title="Activity: hủy và bỏ hẹn" style="width:6.66667in;height:5.46875in" alt="Activity: hủy và bỏ hẹn" />

**Hình 12.** Activity: hủy và bỏ hẹn

“Sớm” là trước 48 giờ với xế, trước 3 ngày với chỗ ở. Đối tác ốm, hỏng xe, báo ngay và có bằng chứng thì hoàn cọc, không trả phần chênh và không ghi vi phạm. Báo xong, lịch bị khóa ngay nên không nhận được khách khác.

## 7.8. UC-08. Đi chuyến

<img src="img/561719bf99bbba4071a90ca5f24a6e57ce999a71.png" title="Activity: đi chuyến" style="width:6.66667in;height:6.19792in" alt="Activity: đi chuyến" />

**Hình 13.** Activity: đi chuyến

Bấm SOS trong chuyến thì chuyển ngay sang UC-09. “Trễ” là trễ 2 giờ so với lịch và không liên lạc được.

## 7.9. UC-09. Bấm SOS

<img src="img/3334518939c7e8f35010a73201efa42bec3fe14e.png" title="Activity: bấm SOS" style="width:6.66667in;height:6.11458in" alt="Activity: bấm SOS" />

**Hình 14.** Activity: bấm SOS

Thanh đen nghĩa là hai việc chạy cùng lúc: khách gọi cấp cứu ngay, không phải chờ hệ thống gửi xong vị trí.

## 7.10. UC-10. Trả phần còn lại

<img src="img/055fbf72b90ce67cf5a85501285b12fd2703a414.png" title="Activity: trả phần còn lại" style="width:6.66667in;height:5.48958in" alt="Activity: trả phần còn lại" />

**Hình 15.** Activity: trả phần còn lại

“Khác” gồm cả trường hợp một bên không bấm. Chuyến dừng sớm thì số còn lại tính theo số ngày đã chạy.

## 7.11. UC-11. Đánh giá

<img src="img/e516022a3d7aa9a14c09886894d1b9ee6d1ac830.png" title="Activity: đánh giá" style="width:6.66667in;height:6.625in" alt="Activity: đánh giá" />

**Hình 16.** Activity: đánh giá

## 7.12. UC-12. Khiếu nại

<img src="img/095afd5e4e0cd2a43d1f2621dbf082951ece20f4.png" title="Activity: khiếu nại" style="width:6.66667in;height:5.61458in" alt="Activity: khiếu nại" />

**Hình 17.** Activity: khiếu nại

## 7.13. UC-13. Đăng cảnh báo đường

<img src="img/cf3dd993b5fe9211fea6df263f13cbcf4bee1b2c.png" title="Activity: đăng cảnh báo đường" style="width:6.66667in;height:6.46875in" alt="Activity: đăng cảnh báo đường" />

**Hình 18.** Activity: đăng cảnh báo đường

Đăng mức “Dừng” xong, hệ thống tạo danh sách chuyến để văn phòng gọi từng khách và xế.

## 7.14. UC-14. Cấu hình, phân quyền

<img src="img/25380a7f1e8f209fd6c87cc727959bea8d51d5c8.png" title="Activity: cấu hình tỉnh và phân quyền" style="width:6.66667in;height:5.57292in" alt="Activity: cấu hình tỉnh và phân quyền" />

**Hình 19.** Activity: cấu hình tỉnh và phân quyền

Hai luồng tách riêng: phần trên là đổi quy tắc của tỉnh, phần dưới là mở tài khoản nhân viên.

## 7.15. UC-15. Kiểm duyệt nội dung

<img src="img/38ebb9aff770423d7a4483ef129b0d8a75e6e65c.png" title="Activity: kiểm duyệt nội dung" style="width:6.66667in;height:3.86458in" alt="Activity: kiểm duyệt nội dung" />

**Hình 20.** Activity: kiểm duyệt nội dung

## 7.16. UC-16. Số liệu, duyệt chi

<img src="img/e6771d171e74bd149811fbf5e3e1c81e2bd02f40.png" title="Activity: duyệt khoản ứng trả" style="width:6.66667in;height:6.05208in" alt="Activity: duyệt khoản ứng trả" />

**Hình 21.** Activity: duyệt khoản ứng trả

Xem số liệu chỉ có một bước nên không vẽ.

## 7.17. UC-17. Tài khoản, dữ liệu riêng

<img src="img/daaacee9cc8416ba02749a5b050c76762c4f7664.png" title="Activity: tài khoản và dữ liệu riêng" style="width:6.66667in;height:5.61458in" alt="Activity: tài khoản và dữ liệu riêng" />

**Hình 22.** Activity: tài khoản và dữ liệu riêng
