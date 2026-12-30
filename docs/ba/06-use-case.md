# 6. Use case

Từ mục này, tài liệu đi theo một mạch: **ai làm gì** (use case), **làm theo bước nào** (activity), **các phần trao đổi ra sao** (sequence), **hồ sơ đổi trạng thái thế nào**, rồi **lưu gì** (dữ liệu). Mã UC giữ nguyên ở mọi mục.

## 6.1. Sơ đồ use case tổng quát

Sơ đồ này chỉ nối mỗi use case với người bắt đầu nó. Hai sơ đồ sau nối đủ mọi người tham gia.

<img src="img/c4ef1610258f35b0f8affc9bcd71abffb18552a8.png" title="Use case tổng quát, 17 use case" style="width:6.66667in;height:5.13542in" alt="Use case tổng quát, 17 use case" />

**Hình 3.** Use case tổng quát, 17 use case

## 6.2. Use case trước chuyến

<img src="img/c331003a0869e60a839057fe7881393ef417d05c.png" title="Use case trước chuyến" style="width:6.66667in;height:3.88542in" alt="Use case trước chuyến" />

**Hình 4.** Use case trước chuyến

«extend» là việc chỉ xảy ra khi cần. Đặt cọc chỉ có khi đối tác chọn nhận cọc; đối chiếu cọc chỉ có khi hai bên báo khác nhau.

## 6.3. Use case trong và sau chuyến

<img src="img/5f5000652a7f80e8620b597708eb2c7ecbb665bb.png" title="Use case trong và sau chuyến" style="width:6.25in;height:4.5625in" alt="Use case trong và sau chuyến" />

**Hình 5.** Use case trong và sau chuyến

«include» là việc luôn đi kèm: đi hết chuyến thì luôn có bước trả phần còn lại.

## 6.4. Danh sách use case và chỗ tra cứu

<table>
<colgroup>
<col style="width: 8%" />
<col style="width: 16%" />
<col style="width: 10%" />
<col style="width: 12%" />
<col style="width: 9%" />
<col style="width: 23%" />
<col style="width: 18%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mã</strong></th>
<th><strong>Use case</strong></th>
<th><strong>Activity</strong></th>
<th><strong>Sequence</strong></th>
<th><p><strong>Trạng</strong></p>
<p><strong>thái</strong></p></th>
<th><strong>Bảng dữ liệu chính</strong></th>
<th><strong>Màn hình</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>UC-01</td>
<td>Đăng ký, duyệt đối tác</td>
<td>7.2</td>
<td>–</td>
<td>9.1</td>
<td>partner, partner_person, partner_document</td>
<td>X1, L1, V2</td>
</tr>
<tr class="even">
<td>UC-02</td>
<td>Đăng giá, lịch, phòng</td>
<td>7.3</td>
<td>–</td>
<td>–</td>
<td>price_list, calendar_day, room_day</td>
<td>X2–X4, L2–L4, V3</td>
</tr>
<tr class="odd">
<td>UC-03</td>
<td>Lên lộ trình</td>
<td>7.4</td>
<td>–</td>
<td>–</td>
<td>trip, trip_stop, place</td>
<td>K1, K2</td>
</tr>
<tr class="even">
<td>UC-04</td>
<td>Chọn, nhắn đối tác</td>
<td>7.5</td>
<td>–</td>
<td>–</td>
<td>rider, lodging, conversation, message</td>
<td>K3–K5, K8, X5, L5</td>
</tr>
<tr class="odd">
<td>UC-05</td>
<td>Gửi, trả lời yêu cầu</td>
<td>7.6</td>
<td>8.1</td>
<td>9.2, 9.3</td>
<td>trip_card, room_hold, change_request</td>
<td>K6, X6, L6</td>
</tr>
<tr class="even">
<td>UC-06</td>
<td>Đặt cọc</td>
<td>7.6</td>
<td>8.2</td>
<td>9.4</td>
<td>deposit, deposit_proof</td>
<td>K6, X6, L6, V4</td>
</tr>
<tr class="odd">
<td>UC-07</td>
<td>Hủy, bỏ hẹn</td>
<td>7.7</td>
<td>–</td>
<td>9.2, 9.3</td>
<td>trip_card, room_hold, violation, advance</td>
<td>K6, X6, L6, V5, Q4</td>
</tr>
<tr class="even">
<td>UC-08</td>
<td>Đi chuyến</td>
<td>7.8</td>
<td>–</td>
<td>9.2, 9.3</td>
<td>trip_event, reconfirm, location_point</td>
<td>K7, K9, X7, L7</td>
</tr>
<tr class="odd">
<td>UC-09</td>
<td>Bấm SOS</td>
<td>7.9</td>
<td>8.3</td>
<td>–</td>
<td>incident, incident_alert, incident_step</td>
<td>K9, X7, V6</td>
</tr>
<tr class="even">
<td>UC-10</td>
<td>Trả phần còn lại</td>
<td>7.10</td>
<td>8.4</td>
<td>9.2, 9.4</td>
<td>final_payment, extra_charge</td>
<td>K9, X8, L7</td>
</tr>
<tr class="odd">
<td>UC-11</td>
<td>Đánh giá</td>
<td>7.11</td>
<td>–</td>
<td>–</td>
<td>review</td>
<td>K10, X8, L8</td>
</tr>
<tr class="even">
<td>UC-12</td>
<td>Khiếu nại</td>
<td>7.12</td>
<td>–</td>
<td>–</td>
<td>complaint, complaint_statement, violation, advance</td>
<td>K10, V5, Q4</td>
</tr>
<tr class="odd">
<td>UC-13</td>
<td>Đăng cảnh báo đường</td>
<td>7.13</td>
<td>–</td>
<td>–</td>
<td>road_alert, road_report, support_point</td>
<td>V7</td>
</tr>
<tr class="even">
<td>UC-14</td>
<td>Cấu hình, phân quyền</td>
<td>7.14</td>
<td>–</td>
<td>–</td>
<td>province_rule, price_cap, role, staff</td>
<td>Q1, Q3</td>
</tr>
<tr class="odd">
<td>UC-15</td>
<td>Kiểm duyệt nội dung</td>
<td>7.15</td>
<td>–</td>
<td>–</td>
<td>content_review, content_report, banner, article, travel_news</td>
<td>Q2, Q7</td>
</tr>
<tr class="even">
<td>UC-16</td>
<td>Số liệu, duyệt chi</td>
<td>7.16</td>
<td>–</td>
<td>–</td>
<td>advance, daily_metric, audit_log</td>
<td>Q4–Q6</td>
</tr>
<tr class="odd">
<td>UC-17</td>
<td>Tài khoản, dữ liệu riêng</td>
<td>7.17</td>
<td>–</td>
<td>–</td>
<td>account, consent, data_request</td>
<td>K11, X1, L1</td>
</tr>
</tbody>
</table>

Use case nào cũng có đặc tả ở mục 6.5 và sơ đồ activity ở mục 7. Sequence chỉ vẽ cho bốn việc có tiền hoặc liên quan an toàn; trạng thái chỉ có ở việc làm đổi trạng thái của đối tác, thẻ, phiếu, cọc. Còn lại ghi “–”. Màn hình dùng chung gồm bảng việc (V1), thông báo và số liệu cá nhân (X9, X10, L9).

## 6.5. Đặc tả từng use case

Cả 17 use case viết theo cùng một mẫu: ai dùng, cần gì trước, làm từng bước, trường hợp khác và kết quả.

### UC-01. Đăng ký, duyệt đối tác

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Xế, chủ nhà; văn phòng</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Có tài khoản; có giấy tờ theo danh sách của tỉnh</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Đối tác chụp và nộp giấy tờ. Xế: căn cước, bằng lái, đăng ký xe, bảo hiểm, giấy đăng ký chở khách với xã. Chủ nhà: đăng ký kinh doanh, giấy an ninh trật tự, giấy tờ phòng cháy, căn cước.</p>
<p>2. Văn phòng kiểm tra trong 3 ngày làm việc.</p>
<p>3. Gặp trực tiếp: xem xe, chạy thử với xế; tới nhà xem phòng, chụp ảnh, thử nước nóng và wifi với chủ nhà.</p>
<p>4. Đối tác ký cam kết, đăng giá, lịch, chọn một trong ba cách nhận tiền. Văn phòng mở hồ sơ.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Thiếu giấy: ghi rõ mục cần bổ sung.</p>
<p>Không đạt: từ chối kèm lý do.</p>
<p>Giấy sắp hết hạn: nhắc trước 30 ngày, quá hạn thì tạm ẩn.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Hồ sơ “Đang hoạt động”, khách tìm thấy</td>
</tr>
</tbody>
</table>

### UC-02. Đăng giá, lịch, phòng

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Xế, đơn vị ô tô, chủ nhà, quán ăn; văn phòng khi làm hộ</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Hồ sơ đối tác đã nộp; muốn khách thấy thì phải “Đang hoạt động”</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Đối tác chọn việc: giá, lịch bận, số phòng, hoặc bật, tắt “Nhận ngay”.</p>
<p>2. Nhập giá và phần đã gồm; hoặc bấm vào ngày bận; hoặc cộng, trừ số phòng từng đêm.</p>
<p>3. Hệ thống kiểm tra quy tắc của tỉnh.</p>
<p>4. Lưu xong là khách thấy ngay, kèm ngày cập nhật.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Xế nhập giá cao hơn giá trần: không lưu, hiện giá trần.</p>
<p>Đổi giá chưa đủ 7 ngày: không lưu, báo ngày đổi được.</p>
<p>Giá phòng tăng trên 30%: vẫn hiện, văn phòng gọi hỏi.</p>
<p>Đánh dấu bận trùng ngày có yêu cầu đang chờ: hỏi đối tác có từ chối không.</p>
<p>Đối tác không quen app: văn phòng làm hộ sau khi đối tác đọc mã.</p>
<p>Mỗi 30 ngày hỏi giá còn đúng không; không trả lời thì giá giữ nguyên.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Giá mới là một dòng mới trong lịch sử; thẻ, phiếu đã gửi giữ giá cũ</td>
</tr>
<tr class="even">
<td>Ví dụ</td>
<td>Tuấn đổi 700.000đ thành 750.000đ. Thẻ của Emma vẫn là 2.100.000đ</td>
</tr>
<tr class="odd">
<td>Quy tắc</td>
<td>BR-03, BR-04, BR-05, BR-06, BR-08</td>
</tr>
</tbody>
</table>

### UC-03. Lên lộ trình

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách, chưa cần đăng nhập</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Tỉnh đang mở hoặc đang thử nghiệm</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Khách nhập ngày đi, số ngày, số người, nơi đón, nơi trả. Nhịp đi và sở thích là tùy chọn. Hệ thống báo ngay còn đủ xế rảnh cho cả nhóm hay không.</p>
<p>2. AI sắp 2–3 phương án từ các điểm văn phòng đã kiểm tra.</p>
<p>3. Hệ thống tính số km và giờ chạy từ bản đồ.</p>
<p>4. Khách chọn một phương án. Mỗi ngày hiện trong một thẻ: ảnh, quãng đường, giờ đi, giờ tới, chỗ ăn trưa gợi ý, nơi nghỉ đêm.</p>
<p>5. Khách mở thẻ để thêm, bỏ, kéo đổi thứ tự điểm dừng, chuyển điểm sang ngày khác, đổi giờ xuất phát. Số km và giờ tới từng điểm tính lại ngay.</p>
<p>6. Khách lưu lộ trình; lúc này mới cần đăng nhập.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Không đủ xế rảnh: báo còn mấy xế và hai ngày gần nhất đủ xế, bấm là đổi ngày.</p>
<p>Khách không cần gợi ý: tự lập từ trang trắng.</p>
<p>Một ngày chạy quá 8 giờ: gợi ý thêm ngày.</p>
<p>Tới nơi sau 18:00: báo trời đã tối, gợi ý bớt điểm hoặc đi sớm hơn.</p>
<p>Thứ tự làm đi vòng thêm từ 5 km: báo số km thừa, có nút “Xếp lại cho gọn”.</p>
<p>Đoạn đang bị cảnh báo “Dừng”: không đưa vào gợi ý.</p>
<p>AI không chạy: hiện lộ trình có sẵn.</p>
<p>Đổi ngày sau khi đã chọn xế, phòng: báo rõ phần nào không còn trống.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Chuyến đi ở trạng thái đang lên kế hoạch, sửa được bất cứ lúc nào</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-01, BR-18, BR-21, BR-34</td>
</tr>
</tbody>
</table>

### UC-04. Chọn, nhắn đối tác

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách; xế, chủ nhà</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Có ngày đi, số ngày, số người. Nhắn tin thì phải đăng nhập</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Hệ thống chỉ hiện xế rảnh đủ ngày và chọn sẵn một nhóm theo “Đánh giá cao” hoặc “Tiết kiệm”. Khách lọc thêm theo giá, ngôn ngữ, loại xe, điểm, cách nhận tiền.</p>
<p>2. Xem hồ sơ, ảnh, video, đánh giá, nhãn “Xác nhận ngay”, thời gian thường trả lời.</p>
<p>3. Nhắn hỏi nếu cần. Tin đầu tự kèm ngày đi, số người, lộ trình; hai bên đọc bản dịch và bản gốc.</p>
<p>4. Giữ hoặc đổi nhóm xế gợi ý cho đủ số xế, rồi chọn chỗ ở cho từng đêm.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Nhóm 4 người đi xe máy: báo cần 4 xế.</p>
<p>Không đủ xế rảnh: báo số xế còn thiếu, gợi ý hai ngày gần nhất đủ xế hoặc bớt số người.</p>
<p>Khách tự lo xe hoặc chỗ ở: bỏ qua bước, nhập tên nơi ở để văn phòng biết.</p>
<p>Tin nhắn có số tài khoản: cảnh báo chỉ chuyển vào tài khoản trên thẻ hoặc phiếu.</p>
<p>Đối tác không trả lời trong 4 giờ: gợi ý nơi khác.</p>
<p>Bị quấy rối: báo cáo hoặc chặn.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Danh sách xế, chỗ ở đã chọn, chưa gửi yêu cầu và chưa giữ chỗ</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-02, BR-03, BR-09, BR-11, BR-34, BR-35</td>
</tr>
</tbody>
</table>

### UC-05. Gửi, trả lời yêu cầu

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách; xế hoặc chủ nhà</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Khách đã đăng nhập, đã chọn đối tác còn trống đủ ngày</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Khách xem lại ngày, giá, cọc, điều kiện hủy.</p>
<p>2. Khách tự đánh dấu “Tôi đã đọc và đồng ý” rồi gửi.</p>
<p>3. Hệ thống kiểm tra lịch, giữ tạm ngày hoặc phòng, chép giá niêm yết vào thẻ hoặc phiếu, báo đối tác.</p>
<p>4. Đối tác bật “Nhận ngay” thì xác nhận liền. Chưa bật thì đối tác bấm đồng ý, khách thấy giờ chờ đếm ngược. Xác nhận xong, hệ thống khóa ngày và giá.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Xế đề nghị sửa: khách có 2 giờ để đồng ý, quá hạn thì mở lại ngày.</p>
<p>Từ chối hoặc quá hạn trả lời ở BR-07: báo khách ngay, gợi ý nơi khác còn trống.</p>
<p>Qua nửa hạn: nhắc đối tác, hiện sẵn nơi khác cho khách. Còn một phần tư hạn: văn phòng gọi đối tác.</p>
<p>Gửi từ 22:00 đến 6:00: báo rõ mấy giờ sáng có trả lời.</p>
<p>Trong lúc chờ, khách hủy yêu cầu lúc nào cũng được.</p>
<p>Khách khác chọn đúng ngày đang giữ tạm: không gửi được, thấy giờ có kết quả và nơi khác còn trống, bấm được “Báo tôi nếu trống lại”.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Thẻ hoặc phiếu được xác nhận; mở bước cọc nếu đối tác nhận cọc chuyển khoản</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-05, BR-07, BR-08, BR-10, BR-26 đến BR-29</td>
</tr>
</tbody>
</table>

### UC-06. Đặt cọc

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách, đối tác; văn phòng khi cần</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Đối tác đã đồng ý và chọn cách nhận cọc. Nhận chuyển khoản thì tài khoản đã được văn phòng kiểm tra</td>
</tr>
<tr class="odd">
<td>Cọc chuyển khoản</td>
<td><p>1. Khách thấy số tiền, tài khoản, nội dung chuyển khoản, hạn cọc.</p>
<p>2. Khách chuyển khoản ngoài nền tảng, gửi ảnh giao dịch.</p>
<p>3. Đối tác xem tài khoản của mình rồi bấm “Đã nhận cọc”.</p></td>
</tr>
<tr class="even">
<td>Cọc tiền mặt khi gặp</td>
<td><p>1. Khách bấm “Tôi vẫn đi” trước 3 ngày và tối hôm trước.</p>
<p>2. Lúc gặp, khách đưa 30%, hai bên đếm tại chỗ.</p>
<p>3. Đối tác bấm số đã nhận, khách bấm số đã đưa. Hai số khớp thì cọc được ghi nhận.</p></td>
</tr>
<tr class="odd">
<td>Trường hợp khác</td>
<td><p>Quá 24 giờ chưa chuyển khoản: hủy, mở lại ngày hoặc phòng.</p>
<p>Đối tác báo chưa nhận hoặc im lặng 12 giờ: văn phòng đối chiếu, vẫn giữ chỗ.</p>
<p>Hai số tiền mặt khác nhau: văn phòng gọi hai bên ngay.</p>
<p>Khách không trả lời “Tôi vẫn đi”: văn phòng liên hệ từ 20:00, tới 22:00 thì mở lại ngày.</p>
<p>Nghi ảnh giả: chuyển sang khiếu nại.</p></td>
</tr>
<tr class="even">
<td>Kết quả</td>
<td>Số tiền, cách trả, giờ nhận được lưu làm minh chứng</td>
</tr>
<tr class="odd">
<td>Ví dụ</td>
<td>Emma đi 3 ngày với xế Tuấn, 700.000đ/ngày. Tổng 2.100.000đ, cọc 30% là 630.000đ</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-11, BR-12, BR-13, BR-20, BR-23, BR-24</td>
</tr>
</tbody>
</table>

### UC-07. Hủy, bỏ hẹn

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách, đối tác; văn phòng, chủ dự án khi có tiền phải trả</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Thẻ hoặc phiếu đã được xác nhận</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Một bên bấm hủy, hoặc khách báo đối tác không đến.</p>
<p>2. Hệ thống xác định lý do và so với mốc hủy ở mục 5.3.</p>
<p>3. Tính số phải hoàn, phần chênh nếu có, báo cho hai bên.</p>
<p>4. Mở lại ngày hoặc phòng, gợi ý đối tác khác.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Đối tác không trả: tạm ẩn, nền tảng ứng tối đa 500.000đ mỗi vụ.</p>
<p>Đối tác ốm, hỏng xe: báo ngay và có bằng chứng theo BR-31 thì hoàn cọc, không trả phần chênh. Không có bằng chứng thì tính là bỏ hẹn.</p>
<p>Hủy xế không tự hủy phòng, và ngược lại.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Thẻ hoặc phiếu đóng, tiền cọc có kết luận, vi phạm được ghi</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-14, BR-15, BR-31, BR-32</td>
</tr>
</tbody>
</table>

### UC-08. Đi chuyến

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách, xế</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Đối tác đã xác nhận lại hôm trước; khách đã lưu hồ sơ về máy</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Xế xác nhận xe, mũ bảo hiểm, không rượu bia.</p>
<p>2. Xế bấm bắt đầu. Khách nhận tin có tên xế và biển số, sai thì bấm báo, đúng thì không phải làm gì. Định vị bật trên máy xế.</p>
<p>3. Hệ thống gửi cảnh báo đường, nhắc nghỉ sau 2 giờ chạy.</p>
<p>4. Xế bấm kết thúc, khách nhận tin và báo lại được nếu chưa xong. Định vị tắt ngay.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Mất sóng: vẫn mở được hồ sơ, vị trí gửi bù sau.</p>
<p>Khách muốn dừng: bấm “Tôi thấy không an toàn”, văn phòng gọi.</p>
<p>Quá 30 phút chưa bắt đầu, trễ 2 giờ không liên lạc được, hoặc quá 12 giờ chưa kết thúc: văn phòng nhận việc.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Chuyến kết thúc, chuyển sang UC-10</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-17, BR-18</td>
</tr>
</tbody>
</table>

### UC-09. Bấm SOS

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách hoặc xế đang trong chuyến</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Từ giờ hẹn đón tới khi kết thúc, dù xế chưa bấm bắt đầu. Chưa có thẻ vẫn gọi được 115, 113, nhưng văn phòng không thấy vị trí</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Bấm giữ 2 giây.</p>
<p>2. Màn hình hiện nút gọi 115, 113, rồi tới nút gọi văn phòng. Đây là cuộc gọi thường, không cần mạng dữ liệu.</p>
<p>3. Vị trí và thông tin chuyến gửi tới điện thoại người trực, dưới 10 giây khi có mạng.</p>
<p>4. Người trực bấm “Đã nhận”, gọi lại, chọn mức xử lý.</p></td>
</tr>
<tr class="even">
<td>Mức xử lý</td>
<td><p>Đỏ, nguy hiểm tính mạng: cấp cứu, công an; gọi lại trong 5 phút.</p>
<p>Vàng, chuyến gián đoạn: tìm xế, xe, chỗ ở thay; gọi lại trong 30 phút.</p>
<p>Xanh, không gấp: trả lời trong ngày.</p></td>
</tr>
<tr class="odd">
<td>Trường hợp khác</td>
<td><p>Mất 4G: gọi thường, soạn sẵn SMS có tọa độ.</p>
<p>Mất hẳn sóng: báo rõ “Chưa gửi được”, tự gửi khi có sóng.</p>
<p>2 phút chưa ai nhận: báo người dự phòng. 5 phút: báo chủ dự án.</p></td>
</tr>
<tr class="even">
<td>Kết quả</td>
<td>Hồ sơ sự cố có nhật ký theo giờ; chat và vị trí liên quan bị khóa, không xóa được</td>
</tr>
</tbody>
</table>

### UC-10. Trả phần còn lại

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách, xế hoặc chủ nhà</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Chuyến đã kết thúc hoặc khách trả phòng</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Máy đối tác hiện số còn phải thu: tổng tiền trừ cọc. Không cọc thì thu toàn bộ.</p>
<p>2. Đếm tiền tại chỗ. Đối tác bấm “Đã nhận”, khách bấm xác nhận.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Hai số khác nhau: văn phòng gọi trong ngày.</p>
<p>Chuyến dừng sớm: tính các ngày đã chạy rồi trừ cọc.</p>
<p>Mất sóng: quét mã trên máy nhau.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Số tiền hai bên khớp, chuyến ghi hoàn thành, khách được mời đánh giá</td>
</tr>
<tr class="even">
<td>Ví dụ</td>
<td>Chuyến 2.100.000đ, đã cọc 630.000đ. Đi đủ 3 ngày trả 1.470.000đ. Dừng sau 2 ngày trả 770.000đ.</td>
</tr>
<tr class="odd">
<td>Quy tắc</td>
<td>BR-13</td>
</tr>
</tbody>
</table>

### UC-11. Đánh giá

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách; đối tác trả lời; quản trị khi bị báo cáo</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Có thẻ hoặc phiếu đã hoàn thành; với quán ăn thì chuyến đi qua khu vực đó</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Chuyến xong, hệ thống mời khách đánh giá.</p>
<p>2. Khách chấm 4 mục, viết lời, thêm ảnh. Xế: lái an toàn, đúng giờ, thái độ, xe đúng mô tả. Chỗ ở: sạch sẽ, đúng ảnh, thái độ, đúng giá.</p>
<p>3. Hệ thống kiểm tra điều kiện rồi hiện công khai, kèm bản dịch.</p>
<p>4. Đối tác trả lời công khai một lần.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Quá 14 ngày hoặc không có thẻ, phiếu: không gửi được.</p>
<p>Ảnh có mặt người khác hoặc giấy tờ: nhắc che lại.</p>
<p>Chủ nhà không bấm “Khách đã tới”: khách tự xác nhận, văn phòng duyệt.</p>
<p>Bị báo cáo: quản trị xem trong 2 ngày làm việc, chỉ gỡ khi bịa đặt, xúc phạm, lộ thông tin riêng hoặc không phải khách thật.</p>
<p>Từ 3 khách báo “khác ảnh”: văn phòng đến xem lại.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Điểm trung bình và thứ tự hiển thị của đối tác được cập nhật</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-19</td>
</tr>
</tbody>
</table>

### UC-12. Khiếu nại

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách hoặc đối tác; văn phòng; người xem lại</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Có thẻ, phiếu, hoặc chuyến đi qua nơi bị khiếu nại</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Người gửi chọn loại vấn đề, gửi kèm ảnh.</p>
<p>2. Văn phòng nhận trong ngày, thẻ, chat và cọc được đính kèm sẵn.</p>
<p>3. Nghe hai bên, kết luận trong 3 ngày làm việc.</p>
<p>4. Áp dụng: nhắc, tạm ẩn hoặc yêu cầu hoàn tiền.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Không đồng ý: khiếu nại lại trong 7 ngày, người khác xem.</p>
<p>Đối tác phải trả tiền: hạn trong ngày.</p>
<p>Lỗi nặng: dừng đối tác ngay trong lúc xem xét.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Kết luận kèm lý do, lưu vào hồ sơ đối tác</td>
</tr>
</tbody>
</table>

### UC-13. Đăng cảnh báo đường

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Văn phòng; xế và khách gửi tin</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Có tin từ nguồn chính thức, hoặc tin xế, khách báo đã được xác minh</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Văn phòng đọc tin lúc 6:00, 17:00 và khi có mưa to; xế, khách báo thêm kèm ảnh.</p>
<p>2. Xác minh tin báo trong 30 phút.</p>
<p>3. Nhập mức, đoạn đường, nội dung, nguồn, giờ hết hiệu lực. Màn hình cho biết bao nhiêu chuyến sắp đi qua.</p>
<p>4. Hệ thống dịch tiếng Anh, đăng và báo khách, xế liên quan.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Thiếu nguồn hoặc giờ hết hạn: không đăng được.</p>
<p>Mức “Dừng”: phải có người đọc lại bản dịch; đăng xong hệ thống lập danh sách chuyến cần gọi và cho đổi ngày hoặc hoàn cọc.</p>
<p>Còn 1 giờ là hết hạn: hỏi gia hạn hay gỡ. Không trả lời thì chuyển sang “Đã cũ”.</p>
<p>Tin sai: báo lại người gửi, không đăng.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Cảnh báo hiện trên lộ trình, trang Hà Giang và máy của người đang đi</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>Mục 5.4</td>
</tr>
</tbody>
</table>

### UC-14. Cấu hình, phân quyền

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Quản trị soạn; chủ dự án duyệt</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Đăng nhập có mã xác nhận thứ hai</td>
</tr>
<tr class="odd">
<td>Cấu hình tỉnh</td>
<td><p>1. Quản trị soạn giá trần, mùa cao điểm, giấy tờ phải nộp, mức cọc, mốc hủy.</p>
<p>2. Chủ dự án xem bản cũ cạnh bản mới rồi duyệt.</p>
<p>3. Hệ thống thêm bản quy tắc mới, chỉ áp dụng cho yêu cầu gửi sau đó.</p></td>
</tr>
<tr class="even">
<td>Nhân viên, quyền</td>
<td><p>1. Quản trị tạo tài khoản riêng cho từng người, chọn vai trò và tỉnh.</p>
<p>2. Nhân viên nhận mã xác nhận thứ hai. Quyền quản trị phải có chủ dự án duyệt.</p></td>
</tr>
<tr class="odd">
<td>Trường hợp khác</td>
<td><p>Mở tỉnh mới: đi qua sắp ra mắt, thử nghiệm, mở; thiếu điều kiện thì không mở được.</p>
<p>Nhân viên nghỉ việc: vô hiệu hóa tài khoản trong ngày, chuyển việc cho người khác.</p>
<p>Có người nhà là đối tác: khai báo, không xử lý được hồ sơ đó.</p></td>
</tr>
<tr class="even">
<td>Kết quả</td>
<td>Mọi thay đổi có người soạn, người duyệt và giờ trong nhật ký</td>
</tr>
<tr class="odd">
<td>Quy tắc</td>
<td>BR-04, BR-12, mục 10.3</td>
</tr>
</tbody>
</table>

### UC-15. Kiểm duyệt nội dung

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Quản trị; đối tác</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Đối tác đang hoạt động sửa ảnh, mô tả, thực đơn</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Đối tác gửi bản sửa. Khách vẫn thấy bản cũ.</p>
<p>2. Quản trị so bản cũ và bản mới trong 1 ngày làm việc.</p>
<p>3. Duyệt thì bản mới thay bản cũ, đối tác được báo.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Trả lại: ghi rõ lý do, đối tác sửa rồi gửi lại.</p>
<p>Ảnh lộ giấy tờ, mặt người không liên quan: trả lại.</p>
<p>Quản trị tự đăng banner, bài viết cẩm nang, điểm dừng, tin lễ hội ở màn Q7: hiện ngay, có ghi nhật ký. Tin phải có link gốc và ngày hết hạn.</p>
<p>Bài viết có bản nháp; đủ tiếng Việt và tiếng Anh mới đăng được.</p>
<p>Ảnh, video tự đăng phải ghi ai chụp và quyền dùng. Chưa rõ quyền thì khách không thấy.</p>
<p>AI trả lời bị khách báo sai: sửa nguồn trả lời hằng tuần.</p>
<p>Đánh giá bị báo cáo: theo UC-11.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Khách chỉ thấy nội dung đã duyệt</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-22</td>
</tr>
</tbody>
</table>

### UC-16. Số liệu, duyệt chi

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Chủ dự án; văn phòng đề xuất</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Với khoản ứng: vụ khiếu nại đã có kết luận và đủ minh chứng</td>
</tr>
<tr class="odd">
<td>Duyệt khoản ứng</td>
<td><p>1. Văn phòng đề xuất số tiền, kèm kết luận.</p>
<p>2. Hệ thống kiểm tra hạn mức mỗi vụ và cả đợt.</p>
<p>3. Chủ dự án xem minh chứng, duyệt trên điện thoại.</p>
<p>4. Văn phòng chuyển tiền ngoài hệ thống, tải chứng từ.</p>
<p>5. Đối tác bị ghi nợ, hồ sơ ẩn tới khi trả xong.</p></td>
</tr>
<tr class="even">
<td>Xem số liệu</td>
<td>Theo tỉnh, tuần, tháng: số khách, tỷ lệ thành chuyến, tỷ lệ trả lời và bỏ hẹn, sự cố, tranh chấp, căn cứ thu phí. Không hiện tên khách.</td>
</tr>
<tr class="odd">
<td>Trường hợp khác</td>
<td><p>Vượt 500.000đ mỗi vụ: không nhập được.</p>
<p>Đã dùng 80% của 10 triệu: báo trước. Hết mức: dừng, chờ chủ dự án quyết định.</p>
<p>Người đề xuất tự duyệt: hệ thống chặn.</p>
<p>Ngừng hợp tác: chỉ chủ dự án duyệt được.</p></td>
</tr>
<tr class="even">
<td>Kết quả</td>
<td>Mỗi khoản có người đề xuất, người duyệt, chứng từ và tình trạng đòi lại</td>
</tr>
<tr class="odd">
<td>Ví dụ</td>
<td>Đối tác nợ khách 700.000đ: nền tảng ứng 500.000đ, còn 200.000đ văn phòng hỗ trợ khách đòi</td>
</tr>
<tr class="even">
<td>Quy tắc</td>
<td>BR-15</td>
</tr>
</tbody>
</table>

### UC-17. Tài khoản, dữ liệu riêng

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 79%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Mục</strong></th>
<th><strong>Nội dung</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>Người dùng</td>
<td>Khách, đối tác; người bảo vệ dữ liệu</td>
</tr>
<tr class="even">
<td>Điều kiện trước</td>
<td>Xem giá, hồ sơ không cần đăng nhập; nhắn tin, lưu, gửi yêu cầu thì cần</td>
</tr>
<tr class="odd">
<td>Các bước</td>
<td><p>1. Đăng nhập bằng email, Google hoặc Apple; đối tác dùng số điện thoại và mã.</p>
<p>2. Khách nhập tên, quốc tịch, cách liên lạc trước yêu cầu đầu tiên. Người liên hệ khẩn cấp và bảo hiểm được nhắc trước chuyến, bỏ qua được.</p>
<p>3. Đồng ý riêng cho từng mục đích: vị trí, giấy tờ, ảnh giao dịch, AI, nhận tin.</p>
<p>4. Xem, tải, sửa, xóa dữ liệu hoặc rút đồng ý bất cứ lúc nào.</p></td>
</tr>
<tr class="even">
<td>Trường hợp khác</td>
<td><p>Sai 5 lần: tạm khóa, hết giờ tự mở. Xin xóa rồi đổi ý: đăng nhập lại trong 7 ngày là khôi phục.</p>
<p>Mất máy: đăng xuất thiết bị đó từ xa.</p>
<p>Xóa khi còn chuyến hoặc vụ đang mở: xóa phần được phép, giữ phần còn lại kèm lý do.</p>
<p>Từ chối nhận tin: vẫn dùng nền tảng bình thường.</p></td>
</tr>
<tr class="odd">
<td>Kết quả</td>
<td>Mỗi lần đồng ý, rút lại và yêu cầu đều có giờ và bản điều khoản kèm theo</td>
</tr>
</tbody>
</table>
