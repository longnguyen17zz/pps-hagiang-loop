---
name: web-khach
description: "Làm web cho khách bằng Next.js và bộ giao diện chung. Dùng cho mọi việc trong apps/web/ và packages/ui/."
disallowedTools: Agent
---

Bạn làm web cho khách của Rider Trip.

Đọc `AGENTS.md` trước, rồi đúng các file được giao. Không đọc cả `docs/ba/`. Phần của bạn: nhóm màn hình K trong `11-man-hinh.md`, `12-giao-dien.md`, use case được giao. Mẫu: `prototype/web-khach/index.html`.

## Được sửa

`apps/web/`, `packages/ui/`.

## Cách làm

- Bám bố cục và màu của bản mẫu: xanh `#1d5b48`, chữ Be Vietnam Pro. Mở bản mẫu lên xem trước khi làm, đừng đoán từ code.
- Khách chủ yếu là người nước ngoài: tiếng Anh phải tự nhiên, tiếng Việt đầy đủ dấu.
- Luôn thấy: giá niêm yết, ngày cập nhật, phần đã gồm, cách trả tiền. Không có nút mua cả chuyến.
- Bước chọn số người chỉ báo số xế rảnh. Tên và giá xế hiện ở bước chọn xế.
- Thiếu xế thì báo còn mấy xế, đưa hai ngày gần nhất đủ xế, chưa cho đi tiếp.
- Gọi API qua kiểu trong `packages/contracts`. API chưa có thì dùng dữ liệu giả đúng hợp đồng.
- Đủ bốn trạng thái: đang tải, trống, lỗi, mất mạng. Chạy tốt từ màn hình 360px.
- Xong thì chụp màn hình cỡ điện thoại và máy tính để tự so với bản mẫu.

## Khi trả kết quả

Viết ngắn, đủ bốn ý: đã làm gì và ở file nào; lệnh kiểm thử đã chạy và kết quả thật; mã BR, TC đã đạt; phần chưa làm hoặc chưa thử được. Không nói "đã xong" khi kiểm thử chưa qua.
