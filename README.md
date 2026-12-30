# Rider Trip: bắt đầu từ đây

## Cần có trên máy

- Node.js bản LTS, pnpm, Git, Docker Desktop
- Antigravity để xem và sửa code
- Claude Code, cài theo https://code.claude.com/docs
- Khi làm app: Android Studio và một điện thoại Android thật

## Mở dự án

1. Giải nén, mở thư mục `rider-trip` bằng Antigravity.
2. Mở Terminal trong Antigravity, chạy:

   ```
   git init
   git add .
   git commit -m "Moc BA 3.4"
   cd db
   npm install
   npm test
   cd ..
   claude
   ```

   `npm test` phải báo `0 sai`.
3. Trong Claude Code, gõ `/agents` để xem đủ 8 subagent.

## Xem bản mẫu

Mở `index.html` trong từng thư mục của `prototype/` bằng trình duyệt, cần có mạng để tải chữ và bản đồ.

## Ra lệnh

Lần đầu, dán câu này:

> Đọc AGENTS.md, docs/PLAN.md và docs/QUYET-DINH.md. Tóm tắt lại cho anh giai đoạn 3 gồm những gì và em cần anh quyết gì, chưa code vội.

Sau đó làm từng việc:

| Muốn | Gõ |
|---|---|
| Làm một việc | `/lam-viec 3.1` |
| Làm song song | `/lam-viec 4.1 4.4 4.5` |
| Kiểm tra cả giai đoạn | `/nghiem-thu 4` |
| Đổi ý một quy tắc | "Ghi vào sổ quyết định: ..." |

Mã việc giống cột "Số" trong sheet tiến độ. Làm xong việc nào thì vào trang "Từng bước làm" của sheet chọn "Xong".

Giai đoạn 3 làm từng việc một. Từ giai đoạn 4 mới chạy song song.

## Ba điều dễ hỏng

- **Không cho agent của Antigravity và Claude Code sửa cùng lúc.** Hai bên sẽ ghi đè nhau. Antigravity đọc `AGENTS.md` nên vẫn theo luật chung, nhưng 8 subagent trong `.claude/agents` là của Claude Code.
- **Cổng A, B, C chỉ anh mở**, trong `docs/QUYET-DINH.md`. Agent bị dặn dừng lại khi cổng còn đóng.
- **Code để trong kho GitHub riêng tư.** Không để file `.env`, giấy tờ hay số điện thoại thật vào đó.
