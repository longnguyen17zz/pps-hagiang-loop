---
name: lam-viec
description: "Làm một hoặc nhiều việc trong docs/PLAN.md theo mã, ví dụ /lam-viec 4.1 hoặc /lam-viec 4.1 4.4 4.5"
disable-model-invocation: true
---

Làm các việc có mã: $ARGUMENTS

1. Đọc `docs/PLAN.md` và `docs/QUYET-DINH.md`. Tìm đúng dòng của từng mã.
2. Dừng lại và báo chủ dự án nếu việc phải làm trước chưa xong, hoặc cổng của giai đoạn đó đang "Đóng".
3. Có nhiều mã thì chỉ chạy song song các việc khác subagent và khác thư mục. Tối đa 3.
4. Đánh dấu `[~]`, rồi giao cho đúng subagent. Lời giao gồm: mã việc, mục tiêu, file trong `docs/ba/` cần đọc, thư mục được sửa, mã BR và TC, lệnh kiểm thử phải chạy.
5. Khi subagent trả về, tự chạy `pnpm lint`, `pnpm typecheck`, `pnpm test`. Không chỉ tin lời báo.
6. Giao `soat-loi` đọc phần vừa đổi. Lỗi nặng thì trả lại subagent cũ sửa, tối đa 3 vòng, sau đó hỏi chủ dự án.
7. Đạt thì đánh dấu `[x]` và commit trên nhánh riêng, tên commit có mã việc. Đẩy nhánh đó, mở PR vào `develop` theo mẫu, chờ kiểm tra tự động xanh. Không tự gộp, không đẩy thẳng vào `develop`, `main`, `production`.
8. Báo chủ dự án bằng tiếng Việt: xong gì, mở xem ở đâu, còn vướng gì, mã việc nên làm tiếp.
