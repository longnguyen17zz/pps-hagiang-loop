# Rider Trip: luật chung cho mọi agent

Nền tảng kết nối khách du lịch với xế xe máy, chỗ ở, quán ăn bản địa. Thí điểm Hà Giang, sau mở cả nước. Trả lời chủ dự án bằng tiếng Việt, ngắn, dễ hiểu.

## Nguồn đúng

1. `docs/QUYET-DINH.md`: quyết định mới nhất, thắng mọi file khác.
2. `docs/ba/`: tài liệu BA bản 3.4. Mục lục ở `docs/ba/README.md`. Chỉ đọc phần liên quan. `19-tu-dien-du-lieu.md` rất dài: tìm theo tên bảng, đừng đọc hết.
3. `db/migrations/`: cấu trúc dữ liệu thật.
4. `prototype/<tên>/index.html`: bốn bản mẫu bấm thử (`web-khach`, `app-khach`, `app-doi-tac`, `web-van-phong`), mở bằng trình duyệt. Mẫu lệch BA thì theo BA.

Thiếu thông tin hoặc hai nguồn lệch nhau: ghi vào mục "Câu hỏi" của `docs/QUYET-DINH.md`, làm phần không phụ thuộc, không tự đoán quy tắc nghiệp vụ.

## Công nghệ

| Phần | Dùng |
|---|---|
| Ngôn ngữ | TypeScript, chế độ strict |
| Kho code | Một kho duy nhất, pnpm workspaces |
| BE | NestJS, một hệ thống chia module |
| Cơ sở dữ liệu | PostgreSQL 16 trở lên + PostGIS, truy vấn bằng Kysely, kiểu sinh từ cơ sở dữ liệu |
| Redis | Hàng đợi việc hẹn giờ (BullMQ), bộ nhớ đệm, giới hạn số lần gọi, chia tin WebSocket |
| Hợp đồng API | Zod trong `packages/contracts`, xuất OpenAPI |
| Thời gian thực | WebSocket qua NestJS gateway |
| Web khách, web văn phòng | Next.js |
| App khách, app đối tác | React Native + Expo, bản dev build |
| Bản đồ | MapLibre, dữ liệu OpenStreetMap; km và giờ chạy từ OSRM |
| Kiểm thử | Vitest, Playwright cho web, Maestro cho app |

Dùng bản ổn định mới nhất lúc cài và khóa bằng lockfile. Muốn đổi công nghệ thì hỏi chủ dự án.

## Thư mục và người giữ

| Thư mục | Subagent được sửa |
|---|---|
| `db/`, `packages/db/` | `co-so-du-lieu` |
| `apps/api/`, `packages/contracts/` | `be-nestjs` |
| `apps/web/`, `packages/ui/` | `web-khach` |
| `apps/office/` | `web-van-phong` |
| `apps/guest-app/`, `apps/partner-app/`, `packages/mobile-ui/` | `app-di-dong` |
| `tests/` | `kiem-thu` |
| File gốc, `infra/`, `.github/` | `ha-tang` |

Không sửa thư mục của người khác. Cần thay đổi ở đó thì báo phiên chính. Thêm thư viện: chỉ trong gói của mình, từng agent một, vì cả kho chung một lockfile.

## Luật nghiệp vụ không được phá

- Chỉ kết nối. Không bán gói, không ghép khách lẻ, không có nút mua cả chuyến (BR-01, BR-02).
- Chữ cấm trên sản phẩm: "tour", "hướng dẫn viên", "giá trọn gói", và bản tiếng Anh "tour", "guide", "package" (BR-22). Có kiểm tra tự động.
- Mỗi khách một xế, một thẻ, một giá riêng (BR-09, BR-35).
- Văn phòng không đồng ý thẻ, giữ phòng hay bấm "Đã nhận cọc" thay đối tác (BR-20).
- Nền tảng không giữ tiền cọc. Tiền đi thẳng giữa khách và đối tác (BR-25).
- Ảnh, video nền tảng tự đăng phải có người chụp và quyền dùng trong `media_credit`. Chưa rõ quyền thì không trả về cho khách.
- Chưa làm ô tô. Bảng dữ liệu cho ô tô đã có sẵn thì để yên.
- AI chỉ gợi ý điểm văn phòng đã kiểm tra. Km và giờ lấy từ bản đồ (BR-21).
- Định vị chỉ chạy từ lúc xế bấm bắt đầu tới lúc kết thúc (BR-17).

## Luật giao diện

- Giao diện phải theo `prototype/` và `docs/ba/12-giao-dien.md`: bố cục, thứ tự bước, màu, chữ, logo. Không tự thiết kế lại, không thay bằng giao diện mặc định của thư viện.
- BA có mà mẫu chưa có (danh sách ở mục 12.8): thêm theo đúng BA, dùng lại kiểu nút, thẻ, khoảng cách của mẫu.
- Màn con của web văn phòng: làm theo bảng ở mục 12.7. Màn con ghi "chưa vẽ" thì dừng, báo chủ dự án vẽ trước rồi mới code.
- Mẫu và BA lệch nhau: chức năng theo BA, hình thức theo mẫu.
- Khung "Mô phỏng máy của…", nút chuyển vai và ô "Hỏi người dùng thử" chỉ để bấm thử, không đưa vào sản phẩm.
- Màu, cỡ chữ, khoảng cách, bo góc, tên app, logo khai báo một chỗ trong `packages/ui/tokens`, web và app cùng đọc. Không viết thẳng mã màu trong màn hình, để sau chỉnh giao diện chỉ sửa một chỗ.
- Xong mỗi màn hình: chụp màn hình, đặt cạnh bản mẫu, liệt kê chỗ khác và lý do. `soat-loi` không cho qua nếu thiếu phần này.

## Luật kỹ thuật

- Tiền là số nguyên, đơn vị đồng. Không dùng số thực.
- Giờ lưu kiểu `timestamptz`, hiển thị theo `Asia/Ho_Chi_Minh`.
- Mã `id` do ứng dụng tạo, dùng UUIDv7.
- Con số quy tắc (30% cọc, 4 giờ trả lời, giá trần, giờ đêm) đọc từ `province_rule`, `price_cap`, `app_setting`. Không viết cứng trong code.
- PostgreSQL là nơi lưu thật. Redis mất hết dữ liệu thì hệ thống vẫn phải đúng: hạn trả lời, hạn cọc lưu trong PostgreSQL, có việc quét lại mỗi phút để bù việc hẹn giờ bị mất.
- Không dùng khóa Redis để chống trùng lịch, trùng phòng. Ràng buộc trong PostgreSQL lo việc đó.
- SOS không đi qua Redis trước khi ghi vào PostgreSQL. Redis hỏng thì SOS vẫn nhận và vẫn báo người trực.
- Không đưa giấy tờ, số tài khoản, vị trí của khách vào bộ nhớ đệm.
- Mọi thứ phụ thuộc thời gian phải dùng `Clock` tiêm vào được, để kiểm thử tua giờ.
- Tổng tiền, đối tác liên quan, xế rảnh: dùng khung xem và hàm `free_riders` có sẵn, không tính lại chỗ khác.
- Lệnh gửi thẻ, phiếu, cọc, SOS phải có `request_key` để bấm hai lần không tạo hai bản.
- Đổi trạng thái phải ghi `status_history`. Văn phòng, chủ dự án xem giấy tờ hay thông tin cá nhân phải có lý do và ghi `access_log`.
- Quyền kiểm ở BE, theo vai trò và theo tỉnh. Giao diện ẩn nút không tính là bảo vệ.
- Không sửa migration đã gộp. Thay đổi thì thêm file mới `000N_ten.sql`.
- Chữ trên giao diện nằm trong file ngôn ngữ, không viết thẳng trong màn hình. File đặt tên `messages.ts`, hoặc là file `.ts` trong thư mục `messages/`. Hiện có `vi` và `en`, sau sẽ thêm.
- Không cố định hai ngôn ngữ: danh sách khai ở `packages/contracts` (`languages`); chữ trong cơ sở dữ liệu mỗi ngôn ngữ một dòng (bảng `..._text`), không thêm cột `_vi`, `_en`; không rẽ nhánh kiểu "không phải `vi` thì là `en`". Thiếu bản dịch thì lấy tiếng Anh, rồi tới tiếng Việt.
- Chữ cố định trên giao diện: mình dịch, đủ mọi ngôn ngữ đang mở. Nội dung động do người đăng nhập: chỉ làm sẵn ô cho từng ngôn ngữ, không dịch hộ, không bắt nhập đủ.

## Nhánh và pull request

`feature/...` hoặc `fix/...` → PR → `develop` → PR → `main` → PR → `production`

| Nhánh | Vai trò | Nhận từ | Triển khai |
|---|---|---|---|
| `develop` | Gộp các việc, chạy trên máy | `feature/*`, `fix/*` | Không |
| `main` | Staging | `develop`, `hotfix/*` | Tự lên staging, khi đã có máy chủ |
| `production` | Bản thật | `main`, `release/*`, `hotfix/*` | Tự lên, chờ chủ dự án duyệt trên GitHub |

`hotfix/*` phải gộp vào cả `production` và `main`, rồi đưa về `develop`.

1. Tách nhánh từ `develop` mới nhất. Tên: `feature/<mã việc>-<mo-ta>`, việc có use case thì `feature/UC-xx-<mo-ta>`.
2. Mỗi luồng rẽ nhánh của use case có một kiểm thử riêng.
3. Trước khi đẩy: `pnpm lint`, `pnpm typecheck`, `pnpm test` đều qua. App nào có lệnh `build` thì chạy cả `build`.
4. Commit theo Conventional Commits, mô tả tiếng Việt: `feat(api): ...`, `fix(db): ...`, `test(web): ...`, `chore: ...`. Có mã việc trong nội dung.
5. Phiên chính đẩy nhánh, mở PR vào `develop`, điền đủ mẫu PR.
6. Kiểm tra tự động xanh và chủ dự án đồng ý thì squash merge, rồi xóa nhánh.
7. Lên staging: PR `develop` → `main`. Ổn rồi mới PR `main` → `production` và gắn tag `vX.Y.Z`. Hai bước này dùng merge commit, không squash. Chỉ chủ dự án quyết.

Không đẩy thẳng vào `develop`, `main`, `production`.

## An toàn

- Không đưa khóa, mật khẩu, file `.env` vào code hay git.
- Chỉ dùng dữ liệu giả khi code và kiểm thử. Người thật chỉ vào từ việc 7.9 (14/4/2027). Không dùng căn cước, số tài khoản, số điện thoại thật.
- Số tài khoản và giấy tờ mã hóa trước khi lưu. Không ghi chúng vào log.
- Không đẩy code lên mạng, không triển khai, không xóa dữ liệu khi chủ dự án chưa đồng ý.

## Xong nghĩa là

1. Đúng các mã BR và TC của việc đó, có kiểm thử mang mã TC trong tên.
2. `pnpm lint`, `pnpm typecheck`, `pnpm test` đều qua.
3. Nêu rõ phần chưa làm, phần chưa chạy thử được.
4. Đánh dấu việc trong `docs/PLAN.md` chỉ sau khi `soat-loi` đồng ý.
