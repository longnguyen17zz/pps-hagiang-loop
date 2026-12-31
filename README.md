# Rider Trip: bắt đầu từ đây

Các bước dưới đây giống nhau trên Windows và macOS.

## Cần có trên máy

- **Node.js** bản 22 (từ 22.13) hoặc 24, tải ở https://nodejs.org
- **Git** và **Docker Desktop**
- **pnpm**: cài Node xong, mở Terminal chạy `npm install -g pnpm` một lần. Đã có pnpm từ 9.7 trở lên thì thôi: vào dự án nó tự chuyển sang đúng bản dự án cần.
  - Windows báo `running scripts is disabled on this system`: trong PowerShell chạy `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, chọn `Y`, rồi chạy lại. Không muốn đổi cài đặt máy thì dùng Command Prompt thay PowerShell.
  - macOS báo `EACCES`: chạy `sudo npm install -g pnpm`, nhập mật khẩu máy.
- Antigravity để xem và sửa code
- Claude Code, cài theo https://code.claude.com/docs
- Khi làm app: Android Studio và một điện thoại Android thật

## Mở dự án lần đầu

1. Mở Docker Desktop, đợi báo đang chạy.
2. Tải code về, rồi mở Terminal ngay trong thư mục đó:

   ```
   git clone <địa chỉ kho trên GitHub>
   cd pps-hagiang-loop
   ```

3. Chạy lần lượt từng dòng:

   ```
   pnpm install
   pnpm db:reset
   pnpm test
   pnpm dev
   ```

   `pnpm db:reset` hỏi lại trước khi xóa: gõ `xoa` rồi Enter. Lần đầu chờ vài phút để tải. Đạt khi `pnpm db:reset` báo `Xong: ... 110 bảng, ... có dữ liệu giả`, `pnpm test` không có dòng nào báo `failed`, và mở http://127.0.0.1:4000/health trong lúc `pnpm dev` đang chạy thì thấy `"status":"ok"`.

Hiện mới có API, chưa có web và app. `pnpm dev` chạy tới khi bấm Ctrl+C; sửa code trong `apps/api` hoặc `packages` thì API tự chạy lại. Thử một API thật: http://127.0.0.1:4000/v1/provinces/HG/places

Không cần tạo `.env` nếu dùng cổng có sẵn. Khi cần đổi, chép `.env.example` thành `.env` rồi sửa trong `.env`.

Để làm việc với Claude Code: gõ `claude` trong thư mục dự án, rồi gõ `/agents` để xem đủ 8 subagent.

## Bảng lệnh

| Lệnh | Để làm gì |
|---|---|
| `pnpm dev` | Mở PostgreSQL, Redis, rồi mở các app nếu có |
| `pnpm ui:preview` | Tạo trang xem thử nút, thẻ, màu, chữ. Lệnh in ra đường dẫn file, mở bằng trình duyệt |
| `pnpm lint` | Tìm lỗi trong code |
| `pnpm typecheck` | Kiểm tra kiểu dữ liệu |
| `pnpm test` | Chạy mọi kiểm thử, gồm cả 99 tình huống dữ liệu. Cần Docker đang mở. Dùng cơ sở dữ liệu riêng `rider_trip_test`, không đụng dữ liệu dev |
| `pnpm build` | Dựng bản chạy thật của API |
| `pnpm api:openapi` | Ghi lại `packages/contracts/openapi.json`. Chạy mỗi khi sửa hợp đồng API |
| `pnpm db:test` | Chỉ chạy 99 tình huống dữ liệu, không cần Docker |
| `pnpm db:reset` | **Xóa sạch** dữ liệu dev trên máy này, tạo lại bảng rồi nạp dữ liệu giả ở `db/seed/`. Lịch chỉ có 180 ngày kể từ hôm nạp. Có hỏi lại; `pnpm db:reset --yes` thì xóa luôn |
| `pnpm db:types` | Sinh lại kiểu dữ liệu cho code. Chạy sau `pnpm db:reset` mỗi khi thêm migration |
| `docker compose ps` | Xem PostgreSQL và Redis có chạy không |
| `docker compose stop` | Tắt PostgreSQL và Redis, dữ liệu còn nguyên |

## Tự kiểm tra

Chạy ba lệnh, cả ba không báo lỗi là đạt:

```
pnpm lint
pnpm typecheck
pnpm test
```

Sau đó chạy `docker compose ps`: hai dòng `db` và `redis` phải ghi `healthy`.

Mỗi lần đẩy code, GitHub tự chạy lại các bước này và chạy thử migration. Xem ở trang "Actions" của kho. Muốn thử thêm trên Windows và macOS thì vào đó, chọn "Kiểm tra", bấm "Run workflow", chọn nhánh cần thử rồi bấm nút xanh.

## API

- Mọi API khai trong `packages/contracts/src/api.ts` trước, web và app gọi qua `createClient` ở cùng gói đó.
- Mỗi API phải ghi `@Public()` hoặc `@RequirePermission(...)`. Quên thì bị chặn. API cần quyền phải kiểm từng bản ghi bằng `access.withRecord(...)`, quên thì không đọc, không ghi được gì.
- Mất Redis thì API vẫn chạy, `/health` báo `degraded`. Mất PostgreSQL thì `/health` báo lỗi 503.
- Khóa mã hóa trong `.env.example` là khóa thử, ai cũng đọc được. Máy chủ staging và máy chủ thật đặt `NODE_ENV=production` và khóa riêng; API không chịu khởi động nếu còn khóa thử. **Mất khóa thật là mất luôn giấy tờ đã mã hóa**, phải cất một bản ở nơi khác.

## Hai bản chép trên cùng một máy

Hai thư mục chép của dự án mặc định **dùng chung một cơ sở dữ liệu**: `pnpm db:reset` ở bản này xóa luôn dữ liệu của bản kia. Muốn tách riêng, ở bản thứ hai chép `.env.example` thành `.env` rồi sửa trong `.env`:

```
COMPOSE_PROJECT_NAME=rider-trip-2
DB_PORT=5443
REDIS_PORT=6390
DATABASE_URL=postgres://rider:rider_dev@127.0.0.1:5443/rider_trip
REDIS_URL=redis://127.0.0.1:6390
API_PORT=4001
```

Tên phải bắt đầu bằng `rider-trip-`.

## Làm hai việc cùng lúc

Mỗi việc một thư mục, một nhánh, khỏi phải đổi nhánh qua lại. Ở thư mục dự án:

```
git fetch origin
git worktree add --no-track -b feature/<mã việc>-<mo-ta> ../viec-2 origin/develop
cd ../viec-2
```

Tạo `.env` như mục "Hai bản chép" ở trên, rồi chạy `pnpm install`, `pnpm db:reset`, `pnpm dev`. Bỏ qua bước `.env` thì `pnpm db:reset` xóa dữ liệu của thư mục chính. Làm hơn hai việc thì mỗi thư mục một tên, một bộ cổng khác nhau.

Xong việc và đã đẩy nhánh lên GitHub thì quay về thư mục dự án để gỡ. Tắt `pnpm dev` của việc đó trước. Dòng đầu xóa hẳn cơ sở dữ liệu của tên ghi trong lệnh, nên thay `rider-trip-2` bằng đúng `COMPOSE_PROJECT_NAME` trong `.env` của thư mục sắp gỡ:

```
docker compose -p rider-trip-2 down -v
git worktree remove ../viec-2
```

Windows có thể báo `Directory not empty`. Lúc đó git đã gỡ xong, chỉ còn thư mục thừa: `node -e "fs.rmSync('../viec-2', { recursive: true })"`.

## Lỗi hay gặp

| Thấy | Làm |
|---|---|
| `Docker chưa chạy` | Mở Docker Desktop, đợi báo đang chạy, gõ lại lệnh |
| `port is already allocated` hoặc `ports are not available` | Cổng 5442 hoặc 6389 đang có chương trình khác dùng. Không cần tắt chương trình đó. Chép `.env.example` thành `.env`, đổi số cổng trong `.env` ở cả `DB_PORT` hoặc `REDIS_PORT` và địa chỉ bên dưới, rồi chạy lại |
| `Cấu hình sai, API không khởi động` | Dòng bên dưới ghi tên biến bị thiếu hoặc sai. Sửa trong `.env`, theo mẫu `.env.example` |
| `EADDRINUSE` khi chạy `pnpm dev` | Cổng 4000 đang có chương trình khác dùng. Đặt `API_PORT` khác trong `.env` |
| Máy đã có PostgreSQL ở cổng 5432 hoặc Redis ở 6379 | Không sao. Dự án cố ý dùng cổng 5442 và 6389 để khỏi trùng |
| `Từ chối xóa` khi chạy `pnpm db:reset` | Đích không phải máy này. Lệnh dừng lại là đúng, đọc lý do ghi kèm |
| `running scripts is disabled on this system` (Windows) | Trong PowerShell chạy `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, hoặc dùng Command Prompt |
| `EACCES` khi cài pnpm (macOS) | Chạy `sudo npm install -g pnpm` |
| `Chưa xóa gì. Không có bàn phím` | Lệnh đang chạy từ công cụ tự động, hoặc trong Git Bash. Mở Command Prompt hoặc PowerShell chạy lại thì lệnh sẽ hỏi. Chắc chắn muốn xóa thì chạy `pnpm db:reset --yes` |
| `pnpm` không tìm thấy | Chạy `npm install -g pnpm`, đóng Terminal rồi mở lại |
| Cảnh báo `packages want Node.js >=22.18.0` khi cài | Vẫn chạy được. Muốn hết cảnh báo thì cài Node bản mới hơn |
| Máy Mac chip M chạy cơ sở dữ liệu chậm | Bình thường: bản PostGIS này chạy qua giả lập |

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

## Nhánh code

| Nhánh | Để làm gì |
|---|---|
| `feature/...`, `fix/...` | Mỗi việc một nhánh, tách từ `develop` |
| `develop` | Gộp các việc đã xem xong, chạy trên máy |
| `main` | Bản thử (staging). Chỉ nhận từ `develop` hoặc `hotfix/...` |
| `production` | Bản thật. Chỉ nhận từ `main`, `release/...` hoặc `hotfix/...` |

Pull request của một việc phải có ô "base" là `develop`. Dấu xanh rồi bấm "Squash and merge", sau đó xóa nhánh. Luật đầy đủ ở `AGENTS.md`.

GitHub báo "This branch is out-of-date with the base branch" thì bấm "Update branch", chờ dấu xanh rồi gộp. Báo xung đột thì nhờ Claude Code xử lý.

## Ba điều dễ hỏng

- **Không cho agent của Antigravity và Claude Code sửa cùng lúc.** Hai bên sẽ ghi đè nhau. Antigravity đọc `AGENTS.md` nên vẫn theo luật chung, nhưng 8 subagent trong `.claude/agents` là của Claude Code.
- **Cổng A, B, C chỉ anh mở**, trong `docs/QUYET-DINH.md`. Agent bị dặn dừng lại khi cổng còn đóng.
- **Kho GitHub đang để công khai, ai cũng đọc được.** Không để file `.env`, khóa, giấy tờ hay số điện thoại thật vào đó.
