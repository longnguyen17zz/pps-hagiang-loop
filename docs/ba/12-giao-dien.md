# 12. Thiết kế giao diện

## 12.1. Nguyên tắc

- **Ảnh thật dẫn đường.** Màn hình mở bằng cảnh Hà Giang, chữ ngắn, một nút chính.
- **Giá rõ từ đầu.** Giá, phần đã gồm và mức cọc hiện trước khi khách gửi.
- **Mỗi màn hình một việc.** App đối tác chữ to, việc thường làm không quá 3 lần bấm.
- **Trạng thái có chữ,** không chỉ dùng màu. Màu xanh là việc chính, cam là cần chú ý, đỏ chỉ dành cho khẩn cấp.
- **Hai ngôn ngữ** Anh và Việt cho khách; tiếng Việt cho đối tác và văn phòng.

## 12.2. Luồng màn hình của khách

<img src="img/8bc3e1ba40f9011aef310c62c91bddf5dc7b3307.png" title="Luồng màn hình của khách, từ điểm đến tới đánh giá" style="width:6.66667in;height:3.46875in" alt="Luồng màn hình của khách, từ điểm đến tới đánh giá" />

**Hình 40.** Luồng màn hình của khách, từ điểm đến tới đánh giá

1.  Khách vào trang Hà Giang, bấm “Lên chuyến Hà Giang”.
2.  Chọn số ngày. Trang hiện mỗi ngày một thẻ lộ trình cạnh bản đồ thật. Mở thẻ thấy giờ tới, thời gian dừng từng điểm và nhãn “Nên đi nhất”, “Đáng ghé” hoặc “Nếu còn thời gian”; kéo để đổi thứ tự.
3.  Chọn xế theo hồ sơ, video và giá. Bên phải luôn hiện tổng tiền.
4.  Chọn chỗ ở từng đêm. Bản đồ hiện quán ăn, y tế, ATM, cây xăng quanh đó.
5.  Xem lại từng thẻ, phiếu, mức cọc, điều kiện hủy rồi gửi.
6.  Theo dõi trả lời, chuyển cọc, mở hồ sơ chuyến đi.
7.  Khi đang đi, web xem được lộ trình trực tiếp; app thêm phần mất sóng, cảnh báo khi khóa máy và SOS.

## 12.3. Web máy tính cho khách

<img src="img/d843ebaf57406bdadff4fc3795d18314cacb1e56.jpg" title="Trang đầu: phim nền Hà Giang và một nút chính" style="width:6.25in;height:3.90625in" alt="Trang đầu: phim nền Hà Giang và một nút chính" />

**Hình 41.** Trang đầu: phim nền Hà Giang và một nút chính

<img src="img/f0172de9b71d99eabc48802b04cc9924b6de93aa.jpg" title="Cẩm nang Hà Giang trên trang đầu, bài do văn phòng tự viết" style="width:6.25in;height:3.90625in" alt="Cẩm nang Hà Giang trên trang đầu, bài do văn phòng tự viết" />

**Hình 42.** Cẩm nang Hà Giang trên trang đầu, bài do văn phòng tự viết

<img src="img/aea04f48c5262f0654119aa32f60a0fdcbb3e576.jpg" title="Mỗi ngày một thẻ lộ trình bên trái, bản đồ thật bên phải" style="width:6.25in;height:3.90625in" alt="Mỗi ngày một thẻ lộ trình bên trái, bản đồ thật bên phải" />

**Hình 43.** Mỗi ngày một thẻ lộ trình bên trái, bản đồ thật bên phải

<img src="img/48394650c22475d5d2c2755c85be28ceb991655d.jpg" title="Chọn xế: video, điểm, ngôn ngữ, giá ngày, tổng tiền" style="width:6.25in;height:3.90625in" alt="Chọn xế: video, điểm, ngôn ngữ, giá ngày, tổng tiền" />

**Hình 44.** Chọn xế: video, điểm, ngôn ngữ, giá ngày, tổng tiền

<img src="img/a5a813474f0c870884535009d5545d2d4f12c8e4.jpg" title="Chỗ ở gắn với bản đồ tiện ích xung quanh" style="width:6.25in;height:3.90625in" alt="Chỗ ở gắn với bản đồ tiện ích xung quanh" />

**Hình 45.** Chỗ ở gắn với bản đồ tiện ích xung quanh

<img src="img/7e119395e9b11b433afb8bf3022708d1674b2560.jpg" title="Xem lại từng yêu cầu, tiền cọc và phần còn lại" style="width:6.25in;height:3.90625in" alt="Xem lại từng yêu cầu, tiền cọc và phần còn lại" />

**Hình 46.** Xem lại từng yêu cầu, tiền cọc và phần còn lại

<img src="img/2be8186722155e588a90e2a961a8781bb4051ad6.jpg" title="Xem chuyến trực tiếp trên web, gửi được cho người nhà" style="width:6.25in;height:3.90625in" alt="Xem chuyến trực tiếp trên web, gửi được cho người nhà" />

**Hình 47.** Xem chuyến trực tiếp trên web, gửi được cho người nhà

## 12.4. App cho khách

<img src="img/82f7209f9fb912c2cedc4fe79830a5f3a5b3f1cd.jpg" title="App khách: từ số ngày tới chọn chỗ ở" style="width:6.66667in;height:3.5in" alt="App khách: từ số ngày tới chọn chỗ ở" />

**Hình 48.** App khách: từ số ngày tới chọn chỗ ở

<img src="img/e2c5eca772969b4f29e2ae4ba8e89ad9c41537d5.jpg" title="App khách: gửi yêu cầu, chờ đối tác, hồ sơ và SOS" style="width:6.66667in;height:3.5in" alt="App khách: gửi yêu cầu, chờ đối tác, hồ sơ và SOS" />

**Hình 49.** App khách: gửi yêu cầu, chờ đối tác, hồ sơ và SOS

## 12.5. App cho xế và chủ nhà

Một app, hai vai. Màn hình đầu là “Việc cần làm”, để đối tác biết ngay phải trả lời ai trước.

<img src="img/4f729eb4de56fbb76ae6738e0ee8646fac34f8cf.jpg" title="App đối tác, vai xế" style="width:6.66667in;height:3.5in" alt="App đối tác, vai xế" />

**Hình 50.** App đối tác, vai xế

<img src="img/5e705a99d4352dcf36ffaf5902685f7636c879b7.jpg" title="App đối tác, vai chủ nhà" style="width:6.66667in;height:3.5in" alt="App đối tác, vai chủ nhà" />

**Hình 51.** App đối tác, vai chủ nhà

## 12.6. Web văn phòng và quản trị

Bản mẫu có đủ 14 nhóm màn hình, xem được theo ba vai: nhân viên văn phòng, quản trị, chủ dự án. Mỗi vai chỉ thấy phần được phép. Dưới đây là màn chính của đủ 14 nhóm, V1 tới V7 của văn phòng, Q1 tới Q7 của quản trị và chủ dự án; tên và số liệu là ví dụ.

<img src="img/3b7990e37c38153d0989dc83db83b36064fe11b6.png" title="Web văn phòng V1: việc xếp theo mức gấp, bấm để nhận" style="width:6.14583in;height:3.28125in" alt="Web văn phòng V1: việc xếp theo mức gấp, bấm để nhận" />

**Hình 52.** Web văn phòng V1: việc xếp theo mức gấp, bấm để nhận

<img src="img/246576d95274e2215ea363a190af29905d07f3f8.jpg" title="Web văn phòng V2: danh sách riêng cho xế, chỗ ở, quán ăn" style="width:6.14583in;height:4.61458in" alt="Web văn phòng V2: danh sách riêng cho xế, chỗ ở, quán ăn" />

**Hình 53.** Web văn phòng V2: danh sách riêng cho xế, chỗ ở, quán ăn

<img src="img/c8943ae674e1846f7610c6cf6c50de4c79ef7050.jpg" title="Web văn phòng V3: tìm đối tác đang nhờ làm hộ" style="width:6.14583in;height:3.15625in" alt="Web văn phòng V3: tìm đối tác đang nhờ làm hộ" />

**Hình 54.** Web văn phòng V3: tìm đối tác đang nhờ làm hộ

<img src="img/33e00efbeb5780e1238b9000eebbda6448c9037b.png" title="Web văn phòng V4: đối chiếu cọc, mọi thứ trên một màn hình" style="width:6.14583in;height:3.53125in" alt="Web văn phòng V4: đối chiếu cọc, mọi thứ trên một màn hình" />

**Hình 55.** Web văn phòng V4: đối chiếu cọc, mọi thứ trên một màn hình

<img src="img/76c9560bf4988febd0636e3999e790810b368539.jpg" title="Web văn phòng V5: khiếu nại, tính sẵn số tiền phải trả khách" style="width:6.14583in;height:3.69792in" alt="Web văn phòng V5: khiếu nại, tính sẵn số tiền phải trả khách" />

**Hình 56.** Web văn phòng V5: khiếu nại, tính sẵn số tiền phải trả khách

<img src="img/f2971d76591342e85fea62276636acb900c69a60.png" title="Web văn phòng V6: sự cố SOS, có lời đọc sẵn cho tổng đài" style="width:6.14583in;height:3.89583in" alt="Web văn phòng V6: sự cố SOS, có lời đọc sẵn cho tổng đài" />

**Hình 57.** Web văn phòng V6: sự cố SOS, có lời đọc sẵn cho tổng đài

<img src="img/46152e887c8658c12c857d0f73085866ef87f363.jpg" title="Web văn phòng V7: đăng cảnh báo đường, bắt buộc có nguồn và giờ hết hạn" style="width:6.14583in;height:4.30208in" alt="Web văn phòng V7: đăng cảnh báo đường, bắt buộc có nguồn và giờ hết hạn" />

**Hình 58.** Web văn phòng V7: đăng cảnh báo đường, bắt buộc có nguồn và giờ hết hạn

<img src="img/6998ce1634ed0b7b757a912f68120878c0f39cfc.jpg" title="Web văn phòng Q1: danh sách tỉnh, mỗi tỉnh một bộ cấu hình" style="width:6.14583in;height:2.26042in" alt="Web văn phòng Q1: danh sách tỉnh, mỗi tỉnh một bộ cấu hình" />

**Hình 59.** Web văn phòng Q1: danh sách tỉnh, mỗi tỉnh một bộ cấu hình

<img src="img/7ebe60c5fb0add344d6013cff6bfac1ef9b80447.jpg" title="Web văn phòng Q2: kiểm duyệt ảnh, mô tả, đánh giá" style="width:6.14583in;height:2.85417in" alt="Web văn phòng Q2: kiểm duyệt ảnh, mô tả, đánh giá" />

**Hình 60.** Web văn phòng Q2: kiểm duyệt ảnh, mô tả, đánh giá

<img src="img/aa2927272425e85512fd34c2f9f9b5609706c9e8.jpg" title="Web văn phòng Q3: danh sách nhân viên, vai trò và phạm vi" style="width:6.14583in;height:3.16667in" alt="Web văn phòng Q3: danh sách nhân viên, vai trò và phạm vi" />

**Hình 61.** Web văn phòng Q3: danh sách nhân viên, vai trò và phạm vi

<img src="img/99cddf64ee8824c4dba2f5ecdbb4f21b5ec5b79d.jpg" title="Web văn phòng Q4: duyệt khoản ứng, chặn vượt hạn mức" style="width:6.14583in;height:2.80208in" alt="Web văn phòng Q4: duyệt khoản ứng, chặn vượt hạn mức" />

**Hình 62.** Web văn phòng Q4: duyệt khoản ứng, chặn vượt hạn mức

<img src="img/244c0c695df392795c43dd2d86c4676d3146acf0.jpg" title="Web văn phòng Q5: số liệu và căn cứ thu phí" style="width:6.14583in;height:4.10417in" alt="Web văn phòng Q5: số liệu và căn cứ thu phí" />

**Hình 63.** Web văn phòng Q5: số liệu và căn cứ thu phí

<img src="img/1adcbf9413af7e3f254c101399e6790aa2499b6f.jpg" title="Web văn phòng Q6: nhật ký thao tác, không ai xóa được" style="width:6.14583in;height:2.95833in" alt="Web văn phòng Q6: nhật ký thao tác, không ai xóa được" />

**Hình 64.** Web văn phòng Q6: nhật ký thao tác, không ai xóa được

<img src="img/9fae7f111baefb4434614b50a7ab51e055608a0e.jpg" title="Web văn phòng Q7: đổi banner, xem trước như khách thấy" style="width:6.14583in;height:4.61458in" alt="Web văn phòng Q7: đổi banner, xem trước như khách thấy" />

**Hình 65.** Web văn phòng Q7: đổi banner, xem trước như khách thấy

<img src="img/e9741561f836f3e613480df1271800bc77675940.jpg" title="Q7, bài viết cẩm nang: bản nháp, bài đang hiện" style="width:6.14583in;height:4.61458in" alt="Q7, bài viết cẩm nang: bản nháp, bài đang hiện" />

**Hình 66.** Q7, bài viết cẩm nang: bản nháp, bài đang hiện

<img src="img/0d6423433af83d204963cbaa558a5e24bcbb8489.jpg" title="Q7, bộ ảnh và video của một điểm dừng, ghi rõ quyền dùng" style="width:6.14583in;height:4.61458in" alt="Q7, bộ ảnh và video của một điểm dừng, ghi rõ quyền dùng" />

**Hình 67.** Q7, bộ ảnh và video của một điểm dừng, ghi rõ quyền dùng

## 12.7. Màn con của web văn phòng

Mỗi nhóm ở trên là một màn chính, bấm vào thì mở màn con. Các màn con dưới đây đã vẽ xong trong bản mẫu, lập trình theo đúng bảng này:

| **Nhóm**  | **Màn con đã vẽ**                                                                     | **Làm được gì**                                                                                                                                                                              |
|-----------|---------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Đăng nhập | Email, mã bước hai, lần đầu cài mã, tạm khóa                                          | Không dùng mật khẩu. Mã gửi email, rồi mã từ app tạo mã trên điện thoại. Sai 5 lần thì tạm khóa                                                                                              |
| V2        | Danh sách xế, chỗ ở, quán ăn; thêm quán ăn; hồ sơ chờ duyệt; chi tiết đối tác         | Lọc, tìm; kiểm từng giấy, hẹn gặp, từ chối, mở hoạt động; xem ảnh, giá, lịch, giấy tờ, vi phạm; tạm ẩn, đề nghị ngừng hợp tác. Thông tin cá nhân che sẵn, chọn lý do mới mở                  |
| V3        | Tìm đối tác; sửa giá; sửa lịch hoặc số phòng; sửa giới thiệu                          | Mỗi mã cho một việc, trong 10 phút. Chặn giá vượt trần, đổi giá chưa đủ 7 ngày, ngày đã có khách                                                                                             |
| Q1        | Danh sách tỉnh; giá trần; quy tắc; mùa cao điểm; giấy tờ; mở tỉnh                     | Gom nhiều thay đổi thành một bản đề xuất. Chủ dự án xem bản cũ cạnh bản mới rồi duyệt hoặc trả lại                                                                                           |
| Q3        | Danh sách; chi tiết nhân viên; thêm nhân viên                                         | Mời qua email, đổi vai trò và tỉnh, khai người nhà là đối tác, đăng xuất từng máy, cấp lại mã bước hai, vô hiệu hóa kèm chuyển việc                                                          |
| Q7        | Banner; trang Hà Giang; điểm dừng; bộ ảnh, video của điểm dừng; bài viết; lễ hội, tin | Thêm, sửa, xếp thứ tự, đặt ngày hiện; xem trước hai ngôn ngữ; mỗi trang tối đa 3 banner; bài viết lưu nháp rồi mới đăng, gắn với điểm dừng; ảnh ghi người chụp và quyền dùng; ẩn thay vì xóa |

<img src="img/b37d3b0503e7ec913ccf20609fe56b0ea00e8963.jpg" title="Đăng nhập văn phòng: không mật khẩu, hai bước" style="width:5in;height:2.23958in" alt="Đăng nhập văn phòng: không mật khẩu, hai bước" />

**Hình 68.** Đăng nhập văn phòng: không mật khẩu, hai bước

<img src="img/5c581e47015b8e49dfe17ac257eb4c77ca646c7e.jpg" title="V2, hồ sơ chờ duyệt: bốn bước tới khi mở hoạt động" style="width:6.14583in;height:4.61458in" alt="V2, hồ sơ chờ duyệt: bốn bước tới khi mở hoạt động" />

**Hình 69.** V2, hồ sơ chờ duyệt: bốn bước tới khi mở hoạt động

<img src="img/fc8e079a9a7e32a4f7ce3ad28ca4ddf87af58856.jpg" title="V2, chi tiết đối tác: tình trạng và việc văn phòng làm được" style="width:6.14583in;height:4.61458in" alt="V2, chi tiết đối tác: tình trạng và việc văn phòng làm được" />

**Hình 70.** V2, chi tiết đối tác: tình trạng và việc văn phòng làm được

<img src="img/7634b8092df33a9fe956d174016266c8334bab9e.jpg" title="V2, thông tin cá nhân: che sẵn, chọn lý do mới mở" style="width:6.14583in;height:4.61458in" alt="V2, thông tin cá nhân: che sẵn, chọn lý do mới mở" />

**Hình 71.** V2, thông tin cá nhân: che sẵn, chọn lý do mới mở

<img src="img/1eeafe6b1d6444e96817c50dfca3d34e9f0bc423.jpg" title="V3, sửa lịch hộ: ngày có khách hoặc đang giữ thì khóa" style="width:6.14583in;height:4.3125in" alt="V3, sửa lịch hộ: ngày có khách hoặc đang giữ thì khóa" />

**Hình 72.** V3, sửa lịch hộ: ngày có khách hoặc đang giữ thì khóa

<img src="img/a2cb615542fbcf65ec9ca9b4807257367d2dc712.jpg" title="Q1, chủ dự án duyệt: đang dùng cạnh bản mới" style="width:6.14583in;height:3.42708in" alt="Q1, chủ dự án duyệt: đang dùng cạnh bản mới" />

**Hình 73.** Q1, chủ dự án duyệt: đang dùng cạnh bản mới

<img src="img/ea0e29fcbb93e1fe5ec88c2fc7a42e91e2b2e89d.jpg" title="Q3, chi tiết nhân viên: quyền, người nhà, máy đăng nhập" style="width:6.14583in;height:4.27083in" alt="Q3, chi tiết nhân viên: quyền, người nhà, máy đăng nhập" />

**Hình 74.** Q3, chi tiết nhân viên: quyền, người nhà, máy đăng nhập

Các màn con sau chưa vẽ. Vẽ và duyệt trước khi vào lượt của nó:

| **Nhóm**   | **Màn con còn thiếu**                                                                                  | **Vẽ trước** |
|------------|--------------------------------------------------------------------------------------------------------|--------------|
| V4, V7, Q2 | Danh sách thẻ cần đối chiếu; quản lý điểm hỗ trợ; so ảnh, mô tả cũ và mới                              | Lượt 2       |
| V5, V6, Q4 | Danh sách khiếu nại, sự cố, vụ đã xong; chi tiết khoản nợ của đối tác                                  | Lượt 3       |
| V1, V7, Q3 | Giao việc cho người khác; gọi từng chuyến khi cảnh báo “Dừng”; lịch trực                               | Lượt 3       |
| Q5, Q6     | Lọc số liệu theo ngày, tỉnh; tìm trong nhật ký                                                         | Lượt 3       |
| Dùng chung | Chi tiết một chuyến; hồ sơ khách, phải chọn lý do mới mở; quản trị khóa, mở tài khoản khách và đối tác | Lượt 2       |

> **Số mới, đang đề xuất:** tạm khóa 15 phút; lời mời nhân viên dùng được 24 giờ; tỉnh sang “thử nghiệm” cần ít nhất 5 xế và 5 chỗ ở, sang “mở” cần 30 xế và 15 chỗ ở. Để trong cấu hình, đổi lúc nào cũng được.

## 12.8. Giao diện hiện đáp ứng tới đâu

| **Phần**            | **Số nhóm** | **Đủ luồng chính** | **Một phần** | **Phác thảo** | **Chưa có** |
|---------------------|-------------|--------------------|--------------|---------------|-------------|
| Khách               | 11          | 10                 | 1            | 0             | 0           |
| Xế                  | 10          | 7                  | 3            | 0             | 0           |
| Chủ nhà             | 9           | 7                  | 2            | 0             | 0           |
| Văn phòng, quản trị | 14          | 14                 | 0            | 0             | 0           |
| **Tổng**            | **44**      | **38**             | **6**        | **0**         | **0**       |

“Đủ luồng chính” nghĩa là người dùng thử đi hết được việc chính của màn hình. Màn con của văn phòng xem mục 12.7. Các phần sau có trong đặc tả nhưng chưa có trong bản mẫu:

| **Màn hình**        | **Còn thiếu**                                                                            | **Nên làm khi nào**                                         |
|---------------------|------------------------------------------------------------------------------------------|-------------------------------------------------------------|
| K3                  | Tự lo phương tiện, ô tô có tài xế, so sánh 3 xế                                          | Tự lo: khi chốt câu hỏi ở mục 17. Ô tô, so sánh: sau ra mắt |
| K2                  | AI đưa 2–3 phương án, sở thích, trả khách ở nơi khác                                     | Khi lập trình lượt 2                                        |
| K4                  | Gửi 3 yêu cầu cho cùng một đêm                                                           | Khi lập trình lượt 2                                        |
| K7, K9              | Bản PDF, thời tiết theo chặng, thêm ngày hoặc đổi chặng                                  | Khi lập trình lượt 3                                        |
| K1, K8, X9, X10, L9 | Thời tiết theo tháng, nút nhận tin; AI trả lời; danh sách thông báo; số liệu của đối tác | Khi lập trình                                               |
| X2, L2              | Sửa ảnh, giới thiệu, từng loại phòng                                                     | Khi lập trình lượt 1                                        |

> **Lưu ý khi so bản mẫu:** bản mẫu là chuẩn về bố cục, màu và chữ; tài liệu này là chuẩn về quy tắc. App khách đã đi cùng các bước và cùng thẻ lộ trình với web nhưng còn dùng sơ đồ; khi lập trình thì dùng bản đồ thật như web.
