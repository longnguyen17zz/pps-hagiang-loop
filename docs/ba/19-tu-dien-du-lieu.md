# 19. Từ điển dữ liệu

Dấu \* là trường bắt buộc. PK là khóa chính, FK là khóa nối kèm tên bảng được nối. Tiền luôn là số đồng nguyên. Thời gian lưu kèm múi giờ, hiển thị theo giờ Việt Nam. Đây là bản thiết kế đầu, đội lập trình được chỉnh tên và kiểu khi làm.

Số trong ngoặc của varchar là số ký tự tối đa, chữ có dấu vẫn tính là một ký tự. Màn hình báo ngay khi nhập quá dài, cơ sở dữ liệu chặn lần cuối, không tự cắt bớt chữ của người dùng. Trường để text là nội dung đã mã hóa, bản dịch, nội dung chính sách hoặc mã do bên ngoài cấp, không biết trước độ dài; phần mềm kiểm tra độ dài trước khi mã hóa.

## 19.1. Tài khoản và phân quyền

### account: tài khoản, dùng chung cho mọi vai trò

**Ràng buộc:** Tài khoản còn dùng phải có email hoặc số điện thoại. Vô hiệu hóa phải có người làm, giờ và lý do. Xóa mềm phải có giờ yêu cầu.

| **Trường**          | **Kiểu**               | **Mức**  | **Ý nghĩa**                                                                                                                  |
|---------------------|------------------------|----------|------------------------------------------------------------------------------------------------------------------------------|
| id \*               | uuid, PK               | Nội bộ   | Mã tài khoản                                                                                                                 |
| display_name \*     | varchar(80)            | Riêng tư | Tên gọi do người dùng đặt                                                                                                    |
| email               | varchar(254), duy nhất | Riêng tư | Khách và nhân viên thường dùng; đối tác có thể trống                                                                         |
| phone               | varchar(16), duy nhất  | Riêng tư | Đối tác thường dùng; xác nhận bằng mã                                                                                        |
| language \*         | varchar(10)            | Riêng tư | Ngôn ngữ hiển thị, ví dụ vi, en                                                                                              |
| status \*           | enum                   | Nội bộ   | Đang dùng, bị vô hiệu hóa, xóa mềm, đã xóa thật. Khóa tạm xem locked_until. Giá trị: active, disabled, soft_deleted, deleted |
| email_verified_at   | timestamptz            | Nội bộ   | Lúc xác nhận email                                                                                                           |
| phone_verified_at   | timestamptz            | Nội bộ   | Lúc xác nhận số điện thoại                                                                                                   |
| failed_logins \*    | smallint               | Nội bộ   | Số lần đăng nhập sai liên tiếp, 5 lần thì tạm khóa                                                                           |
| locked_until        | timestamptz            | Nội bộ   | Khóa tạm tới lúc nào, tự mở; trống hoặc đã qua giờ là không khóa                                                             |
| disabled_at         | timestamptz            | Nội bộ   | Lúc bị vô hiệu hóa                                                                                                           |
| disabled_by         | uuid, FK account       | Nội bộ   | Quản trị nào vô hiệu hóa                                                                                                     |
| disabled_reason     | varchar(500)           | Nội bộ   | Lý do: vi phạm, nghỉ việc, nghi bị chiếm tài khoản                                                                           |
| delete_requested_at | timestamptz            | Nội bộ   | Lúc chính chủ xin xóa, bắt đầu xóa mềm                                                                                       |
| purge_after         | date                   | Nội bộ   | Ngày xóa thật, 7 ngày sau; trống khi còn vướng chuyến, tiền hoặc khiếu nại                                                   |
| created_at \*       | timestamptz            | Nội bộ   | Lúc tạo                                                                                                                      |

### login_identity: cách đăng nhập của tài khoản

**Ràng buộc:** Một email hoặc tài khoản Google chỉ thuộc một người. Mỗi cách đăng nhập một dòng cho một tài khoản. Google, Apple phải có mã; email, số điện thoại không chép lại.

| **Trường**    | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                                                               |
|---------------|------------------|----------|-----------------------------------------------------------------------------------------------------------|
| id \*         | uuid, PK         | Nội bộ   | Mã                                                                                                        |
| account_id \* | uuid, FK account | Nội bộ   | Của tài khoản nào                                                                                         |
| provider \*   | enum             | Nội bộ   | Một tài khoản nối được nhiều cách đăng nhập. Giá trị: email, phone, google, apple                         |
| subject       | varchar(255)     | Riêng tư | Mã người dùng do Google, Apple cấp. Đăng nhập bằng email, số điện thoại thì để trống, lấy từ bảng account |
| secret_hash   | varchar(255)     | Nhạy cảm | Mật khẩu nếu có, băm Argon2id, không đọc ngược được                                                       |
| created_at \* | timestamptz      | Nội bộ   | Lúc nối                                                                                                   |

### device: thiết bị và phiên đăng nhập

| **Trường**      | **Kiểu**              | **Mức**  | **Ý nghĩa**                          |
|-----------------|-----------------------|----------|--------------------------------------|
| id \*           | uuid, PK              | Nội bộ   | Mã                                   |
| account_id \*   | uuid, FK account      | Nội bộ   | Của ai                               |
| platform \*     | enum                  | Nội bộ   | Loại máy. Giá trị: web, ios, android |
| push_token      | text                  | Nhạy cảm | Địa chỉ gửi thông báo tới máy        |
| session_hash    | varchar(64), duy nhất | Nhạy cảm | Phiên đăng nhập, băm SHA-256         |
| last_seen_at \* | timestamptz           | Riêng tư | Lần dùng gần nhất                    |
| expires_at \*   | timestamptz           | Nội bộ   | Hết phiên thì phải đăng nhập lại     |
| revoked_at      | timestamptz           | Nội bộ   | Đăng xuất từ xa khi mất máy          |

### verification_code: mã xác nhận gửi về máy

| **Trường**    | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                                                                                  |
|---------------|------------------|----------|------------------------------------------------------------------------------------------------------------------------------|
| id \*         | uuid, PK         | Nội bộ   | Mã                                                                                                                           |
| account_id    | uuid, FK account | Nội bộ   | Trống khi chưa có tài khoản                                                                                                  |
| target \*     | varchar(254)     | Riêng tư | Số điện thoại hoặc email nhận mã                                                                                             |
| purpose \*    | enum             | Nội bộ   | Dùng để làm gì; assist là đồng ý cho văn phòng làm hộ. Giá trị: login, verify_phone, verify_email, staff_second_step, assist |
| code_hash \*  | varchar(64)      | Nhạy cảm | Mã băm HMAC-SHA256 kèm khóa bí mật cất ngoài cơ sở dữ liệu; luôn dài 64 ký tự                                                |
| attempts \*   | smallint         | Nội bộ   | Số lần nhập sai                                                                                                              |
| expires_at \* | timestamptz      | Nội bộ   | Hết hạn sau vài phút                                                                                                         |
| used_at       | timestamptz      | Nội bộ   | Mỗi mã dùng một lần                                                                                                          |

### role: vai trò

| **Trường** | **Kiểu**        | **Mức** | **Ý nghĩa**                                                                 |
|------------|-----------------|---------|-----------------------------------------------------------------------------|
| code \*    | varchar(30), PK | Nội bộ  | customer, partner, office, admin, owner, privacy, technical                 |
| name \*    | varchar(60)     | Nội bộ  | Tên hiển thị                                                                |
| scope \*   | enum            | Nội bộ  | Phạm vi: của mình, theo tỉnh, toàn hệ thống. Giá trị: own, province, system |

### data_resource: nhóm dữ liệu và mức bảo vệ

**Ràng buộc:** Không trùng tên nhóm.

| **Trường**     | **Kiểu**        | **Mức** | **Ý nghĩa**                                                                             |
|----------------|-----------------|---------|-----------------------------------------------------------------------------------------|
| code \*        | varchar(60), PK | Nội bộ  | Ví dụ document, card, location                                                          |
| name \*        | varchar(100)    | Nội bộ  | Tên hiển thị                                                                            |
| sensitivity \* | enum            | Nội bộ  | Mức của dữ liệu, ghi một lần cho cả nhóm. Giá trị: public, private, sensitive, internal |

### permission: từng quyền nhỏ

**Ràng buộc:** Mỗi việc trên một nhóm dữ liệu là một quyền.

| **Trường**      | **Kiểu**                      | **Mức** | **Ý nghĩa**                                                                                               |
|-----------------|-------------------------------|---------|-----------------------------------------------------------------------------------------------------------|
| code \*         | varchar(60), PK               | Nội bộ  | Ví dụ document.view, card.accept, advance.approve                                                         |
| resource \*     | varchar(60), FK data_resource | Nội bộ  | Nhóm dữ liệu                                                                                              |
| action \*       | enum                          | Nội bộ  | Không có quyền xóa: dữ liệu hết hạn do hệ thống xóa. Giá trị: view, create, update, approve, hide, export |
| needs_reason \* | boolean                       | Nội bộ  | Bật thì phải chọn lý do trước khi mở                                                                      |

### role_permission: vai trò nào có quyền nào

**Ràng buộc:** Mỗi cặp vai trò, quyền có một dòng.

| **Trường**         | **Kiểu**                       | **Mức** | **Ý nghĩa**                                                                                                            |
|--------------------|--------------------------------|---------|------------------------------------------------------------------------------------------------------------------------|
| role_code \*       | varchar(30), PK, FK role       | Nội bộ  | Vai trò                                                                                                                |
| permission_code \* | varchar(60), PK, FK permission | Nội bộ  | Quyền                                                                                                                  |
| condition \*       | enum                           | Nội bộ  | Của mình, chuyến liên quan, tỉnh mình, khi có vụ đang mở, tất cả. Giá trị: own, related_trip, province, open_case, all |

### account_role: gán vai trò cho tài khoản

**Ràng buộc:** Nhân viên văn phòng luôn gắn với tỉnh.

| **Trường**    | **Kiểu**             | **Mức** | **Ý nghĩa**                                    |
|---------------|----------------------|---------|------------------------------------------------|
| id \*         | uuid, PK             | Nội bộ  | Mã                                             |
| account_id \* | uuid, FK account     | Nội bộ  | Một tài khoản có nhiều vai trò                 |
| role_code \*  | varchar(30), FK role | Nội bộ  | Vai trò                                        |
| province_id   | uuid, FK province    | Nội bộ  | Bắt buộc với văn phòng; trống là toàn hệ thống |
| granted_by    | uuid, FK account     | Nội bộ  | Ai cấp                                         |
| granted_at \* | timestamptz          | Nội bộ  | Lúc cấp                                        |
| revoked_at    | timestamptz          | Nội bộ  | Lúc thu hồi; không xóa dòng để còn lịch sử     |

### staff: hồ sơ nhân viên

| **Trường**         | **Kiểu**                   | **Mức**  | **Ý nghĩa**                                                             |
|--------------------|----------------------------|----------|-------------------------------------------------------------------------|
| id \*              | uuid, PK                   | Nội bộ   | Mã                                                                      |
| account_id \*      | uuid, FK account, duy nhất | Nội bộ   | Mỗi người một tài khoản, không dùng chung                               |
| full_name \*       | varchar(100)               | Riêng tư | Họ tên                                                                  |
| work_phone \*      | varchar(16)                | Riêng tư | Số nhận SOS và liên lạc công việc                                       |
| second_step_secret | text                       | Nhạy cảm | Khóa của mã xác nhận thứ hai, mã hóa                                    |
| status \*          | enum                       | Nội bộ   | Nghỉ việc thì vô hiệu hóa tài khoản trong ngày. Giá trị: working, ended |
| ended_at           | date                       | Nội bộ   | Ngày nghỉ                                                               |

### staff_conflict: người nhà của nhân viên là đối tác

**Ràng buộc:** Mỗi cặp khai một lần.

| **Trường**     | **Kiểu**             | **Mức**  | **Ý nghĩa**                                             |
|----------------|----------------------|----------|---------------------------------------------------------|
| staff_id \*    | uuid, PK, FK staff   | Nội bộ   | Nhân viên khai báo                                      |
| partner_id \*  | uuid, PK, FK partner | Nội bộ   | Đối tác liên quan; nhân viên không được xử lý hồ sơ này |
| relation \*    | varchar(50)          | Riêng tư | Quan hệ                                                 |
| declared_at \* | timestamptz          | Nội bộ   | Lúc khai                                                |

### duty_shift: lịch trực

**Ràng buộc:** Giờ hết ca sau giờ bắt đầu.

| **Trường**     | **Kiểu**          | **Mức** | **Ý nghĩa**                                    |
|----------------|-------------------|---------|------------------------------------------------|
| id \*          | uuid, PK          | Nội bộ  | Mã                                             |
| province_id \* | uuid, FK province | Nội bộ  | Tỉnh                                           |
| staff_id \*    | uuid, FK staff    | Nội bộ  | Người trực                                     |
| duty \*        | enum              | Nội bộ  | Trực chính, dự phòng. Giá trị: primary, backup |
| starts_at \*   | timestamptz       | Nội bộ  | Bắt đầu ca                                     |
| ends_at \*     | timestamptz       | Nội bộ  | Hết ca                                         |

### assist_grant: đối tác cho văn phòng làm hộ

| **Trường**    | **Kiểu**                             | **Mức** | **Ý nghĩa**                                                                                                                  |
|---------------|--------------------------------------|---------|------------------------------------------------------------------------------------------------------------------------------|
| id \*         | uuid, PK                             | Nội bộ  | Mã                                                                                                                           |
| partner_id \* | uuid, FK partner                     | Nội bộ  | Đối tác đồng ý                                                                                                               |
| staff_id \*   | uuid, FK staff                       | Nội bộ  | Người làm hộ                                                                                                                 |
| code_id \*    | uuid, FK verification_code, duy nhất | Nội bộ  | Mã đối tác đã đọc                                                                                                            |
| scope \*      | enum                                 | Nội bộ  | Chỉ bốn việc này. Không có đồng ý thẻ, giữ phòng, nhận cọc, đổi tài khoản ngân hàng. Giá trị: profile, price, calendar, menu |
| granted_at \* | timestamptz                          | Nội bộ  | Lúc đồng ý                                                                                                                   |
| expires_at \* | timestamptz                          | Nội bộ  | Hết phiên làm hộ                                                                                                             |

### access_log: ai đã mở dữ liệu nhạy cảm

**Ràng buộc:** Chỉ được thêm, không ai sửa hoặc xóa.

| **Trường**    | **Kiểu**         | **Mức** | **Ý nghĩa**                                                                                                                                                                             |
|---------------|------------------|---------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id \*         | bigint, PK       | Nội bộ  | Số thứ tự                                                                                                                                                                               |
| account_id \* | uuid, FK account | Nội bộ  | Ai mở                                                                                                                                                                                   |
| resource \*   | varchar(60)      | Nội bộ  | Giấy tờ, thông tin cá nhân, chat, vị trí, minh chứng cọc                                                                                                                                |
| record_id \*  | uuid             | Nội bộ  | Hồ sơ nào                                                                                                                                                                               |
| reason \*     | enum             | Nội bộ  | Lý do bắt buộc chọn; periodic_check chỉ dành cho chủ dự án. Giá trị: review_partner, contact_partner, document_expiry, deposit_check, complaint, incident, data_request, periodic_check |
| case_id       | uuid             | Nội bộ  | Mã vụ đang xử lý                                                                                                                                                                        |
| at \*         | timestamptz      | Nội bộ  | Lúc mở                                                                                                                                                                                  |

### audit_log: nhật ký thao tác

**Ràng buộc:** Chỉ được thêm, không ai sửa hoặc xóa.

| **Trường** | **Kiểu**         | **Mức** | **Ý nghĩa**                        |
|------------|------------------|---------|------------------------------------|
| id \*      | bigint, PK       | Nội bộ  | Số thứ tự                          |
| account_id | uuid, FK account | Nội bộ  | Ai làm; trống là hệ thống tự làm   |
| action \*  | varchar(60)      | Nội bộ  | Làm gì                             |
| entity \*  | varchar(60)      | Nội bộ  | Bảng nào                           |
| entity_id  | uuid             | Nội bộ  | Hồ sơ nào                          |
| before     | jsonb            | Nội bộ  | Trước khi đổi; che trường nhạy cảm |
| after      | jsonb            | Nội bộ  | Sau khi đổi; che trường nhạy cảm   |
| reason     | varchar(500)     | Nội bộ  | Lý do, kèm người làm hộ nếu có     |
| at \*      | timestamptz      | Nội bộ  | Lúc nào                            |

### status_history: lịch sử đổi trạng thái của mọi hồ sơ

**Ràng buộc:** Chỉ được thêm.

| **Trường**   | **Kiểu**         | **Mức** | **Ý nghĩa**                                |
|--------------|------------------|---------|--------------------------------------------|
| id \*        | bigint, PK       | Nội bộ  | Số thứ tự                                  |
| entity \*    | varchar(60)      | Nội bộ  | Đối tác, thẻ, phiếu, cọc, khiếu nại, sự cố |
| entity_id \* | uuid             | Nội bộ  | Hồ sơ nào                                  |
| from_status  | varchar(30)      | Nội bộ  | Từ                                         |
| to_status \* | varchar(30)      | Nội bộ  | Sang                                       |
| changed_by   | uuid, FK account | Nội bộ  | Ai đổi; trống là hệ thống                  |
| reason       | varchar(500)     | Nội bộ  | Vì sao                                     |
| at \*        | timestamptz      | Nội bộ  | Lúc nào                                    |

## 19.2. Khách và quyền riêng tư

### customer: hồ sơ khách

| **Trường**          | **Kiểu**                   | **Mức**  | **Ý nghĩa**                                                                      |
|---------------------|----------------------------|----------|----------------------------------------------------------------------------------|
| id \*               | uuid, PK                   | Nội bộ   | Mã khách                                                                         |
| account_id \*       | uuid, FK account, duy nhất | Nội bộ   | Tài khoản                                                                        |
| full_name           | varchar(100)               | Riêng tư | Bắt buộc trước khi gửi yêu cầu đầu tiên                                          |
| nationality         | char(2)                    | Riêng tư | Mã nước, dùng cho số liệu khách nước ngoài                                       |
| contact_channel     | enum                       | Riêng tư | Cách liên lạc dùng được ở Việt Nam. Giá trị: phone, whatsapp, zalo, email, other |
| contact_value       | varchar(100)               | Riêng tư | Số hoặc tên tài khoản liên lạc                                                   |
| insurance_provider  | varchar(100)               | Riêng tư | Hãng bảo hiểm du lịch, không bắt buộc                                            |
| insurance_number    | text                       | Riêng tư | Số bảo hiểm, chỉ mở khi có sự cố; mã hóa                                         |
| transfer_only_until | date                       | Nội bộ   | Khách từng bỏ hẹn: tới ngày này chỉ gửi được nơi nhận cọc chuyển khoản           |
| adult_confirmed_at  | timestamptz                | Nội bộ   | Khách tự xác nhận từ 18 tuổi; quy định cho người dưới 18 chờ chốt                |
| created_at \*       | timestamptz                | Nội bộ   | Lúc tạo                                                                          |

### emergency_contact: người liên hệ khẩn cấp của khách và xế

| **Trường**    | **Kiểu**         | **Mức**  | **Ý nghĩa**                         |
|---------------|------------------|----------|-------------------------------------|
| id \*         | uuid, PK         | Nội bộ   | Mã                                  |
| account_id \* | uuid, FK account | Nội bộ   | Của ai                              |
| name \*       | varchar(100)     | Riêng tư | Tên người liên hệ                   |
| phone \*      | varchar(16)      | Riêng tư | Số điện thoại kèm mã nước           |
| relation      | varchar(50)      | Riêng tư | Quan hệ                             |
| language      | varchar(10)      | Riêng tư | Ngôn ngữ nói được, để văn phòng gọi |

### policy_version: các bản điều khoản, chính sách

**Ràng buộc:** Không trùng bản.

| **Trường**      | **Kiểu**    | **Mức**   | **Ý nghĩa**                                                             |
|-----------------|-------------|-----------|-------------------------------------------------------------------------|
| id \*           | uuid, PK    | Nội bộ    | Mã                                                                      |
| kind \*         | enum        | Công khai | Loại văn bản. Giá trị: terms, privacy, cancellation, partner_commitment |
| version \*      | varchar(20) | Công khai | Số bản                                                                  |
| language \*     | varchar(10) | Công khai | Ngôn ngữ                                                                |
| content \*      | text        | Công khai | Nội dung đầy đủ, không sửa sau khi áp dụng                              |
| effective_at \* | timestamptz | Công khai | Áp dụng từ                                                              |

### consent: lần đồng ý xử lý dữ liệu

| **Trường**    | **Kiểu**                | **Mức** | **Ý nghĩa**                                                                                                     |
|---------------|-------------------------|---------|-----------------------------------------------------------------------------------------------------------------|
| id \*         | uuid, PK                | Nội bộ  | Mã                                                                                                              |
| account_id \* | uuid, FK account        | Nội bộ  | Ai đồng ý                                                                                                       |
| purpose \*    | enum                    | Nội bộ  | Mỗi mục đích một lần đồng ý riêng. Giá trị: terms, location, documents, deposit_proof, ai_processing, marketing |
| policy_id \*  | uuid, FK policy_version | Nội bộ  | Đồng ý với bản nào                                                                                              |
| granted_at \* | timestamptz             | Nội bộ  | Lúc đồng ý                                                                                                      |
| withdrawn_at  | timestamptz             | Nội bộ  | Lúc rút lại                                                                                                     |

### data_request: yêu cầu về dữ liệu cá nhân

| **Trường**     | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                                         |
|----------------|------------------|----------|-------------------------------------------------------------------------------------|
| id \*          | uuid, PK         | Nội bộ   | Mã                                                                                  |
| account_id \*  | uuid, FK account | Nội bộ   | Ai yêu cầu                                                                          |
| kind \*        | enum             | Nội bộ   | Xem, tải về, sửa, xóa, rút đồng ý. Giá trị: view, export, correct, delete, withdraw |
| status \*      | enum             | Nội bộ   | Tình trạng. Giá trị: new, acknowledged, working, on_hold, done, refused             |
| detail         | varchar(1000)    | Riêng tư | Nội dung yêu cầu                                                                    |
| received_at \* | timestamptz      | Nội bộ   | Lúc nhận                                                                            |
| ack_due_at \*  | timestamptz      | Nội bộ   | Phản hồi trong 2 ngày làm việc                                                      |
| due_at \*      | timestamptz      | Nội bộ   | Hạn làm xong, 10–20 ngày tùy việc                                                   |
| hold_reason    | varchar(500)     | Riêng tư | Phần nào chưa xóa được, vì vụ nào                                                   |
| handled_by     | uuid, FK staff   | Nội bộ   | Người xử lý                                                                         |
| done_at        | timestamptz      | Nội bộ   | Lúc xong                                                                            |

### data_breach: vụ lộ dữ liệu

| **Trường**            | **Kiểu**      | **Mức** | **Ý nghĩa**                                |
|-----------------------|---------------|---------|--------------------------------------------|
| id \*                 | uuid, PK      | Nội bộ  | Mã                                         |
| found_at \*           | timestamptz   | Nội bộ  | Lúc phát hiện                              |
| description \*        | varchar(2000) | Nội bộ  | Lộ gì, vì sao                              |
| affected_count        | integer       | Nội bộ  | Số người bị ảnh hưởng                      |
| includes_location \*  | boolean       | Nội bộ  | Có dữ liệu vị trí thì phải báo người bị lộ |
| report_due_at \*      | timestamptz   | Nội bộ  | 72 giờ từ khi phát hiện                    |
| authority_notified_at | timestamptz   | Nội bộ  | Lúc báo cơ quan chuyên trách               |
| people_notified_at    | timestamptz   | Nội bộ  | Lúc báo người bị lộ                        |
| resolution            | varchar(2000) | Nội bộ  | Cách khắc phục. Giữ hồ sơ ít nhất 5 năm    |

### province_signup: email chờ tin mở tỉnh

**Ràng buộc:** Mỗi email đăng ký một lần cho một tỉnh.

| **Trường**      | **Kiểu**          | **Mức**  | **Ý nghĩa**     |
|-----------------|-------------------|----------|-----------------|
| id \*           | uuid, PK          | Nội bộ   | Mã              |
| province_id \*  | uuid, FK province | Nội bộ   | Tỉnh quan tâm   |
| email \*        | varchar(254)      | Riêng tư | Email nhận tin  |
| created_at \*   | timestamptz       | Nội bộ   | Lúc đăng ký     |
| unsubscribed_at | timestamptz       | Nội bộ   | Lúc bỏ nhận tin |

### availability_alert: khách chờ báo khi ngày hoặc phòng trống lại

**Ràng buộc:** Chỉ cho một xế, một ô tô hoặc một loại phòng. Phải có số ngày từ 1 trở lên.

| **Trường**     | **Kiểu**           | **Mức**  | **Ý nghĩa**                             |
|----------------|--------------------|----------|-----------------------------------------|
| id \*          | uuid, PK           | Nội bộ   | Mã                                      |
| customer_id \* | uuid, FK customer  | Riêng tư | Khách đăng ký                           |
| rider_id       | uuid, FK rider     | Riêng tư | Xế đang bị giữ                          |
| vehicle_id     | uuid, FK vehicle   | Riêng tư | Hoặc ô tô                               |
| room_type_id   | uuid, FK room_type | Riêng tư | Hoặc loại phòng                         |
| start_date \*  | date               | Riêng tư | Từ ngày nào; qua ngày này thì tự xóa    |
| days \*        | smallint           | Riêng tư | Số ngày hoặc số đêm                     |
| created_at \*  | timestamptz        | Nội bộ   | Lúc đăng ký                             |
| notified_at    | timestamptz        | Nội bộ   | Lúc đã báo, mỗi lần đăng ký báo một lần |

## 19.3. Đối tác và dịch vụ

### partner: hồ sơ đối tác

**Ràng buộc:** Tạm ẩn phải có lý do. Chưa ký cam kết thì không mở được.

| **Trường**          | **Kiểu**                | **Mức**   | **Ý nghĩa**                                                                                                               |
|---------------------|-------------------------|-----------|---------------------------------------------------------------------------------------------------------------------------|
| id \*               | uuid, PK                | Nội bộ    | Mã đối tác                                                                                                                |
| province_id \*      | uuid, FK province       | Công khai | Tỉnh hoạt động                                                                                                            |
| type \*             | enum                    | Công khai | Loại. Giá trị: rider, car_company, lodging, eatery                                                                        |
| display_name \*     | varchar(100)            | Công khai | Tên khách nhìn thấy                                                                                                       |
| legal_name \*       | varchar(150)            | Riêng tư  | Tên trên giấy tờ                                                                                                          |
| contact_phone \*    | varchar(16)             | Riêng tư  | Khách chỉ thấy sau khi đã xác nhận                                                                                        |
| status \*           | enum                    | Nội bộ    | Trạng thái, xem mục 9.1. Giá trị: draft, checking, need_more, meeting, rejected, active, hidden, ended                    |
| payment_mode \*     | enum                    | Công khai | Cách nhận tiền: cọc chuyển khoản, cọc tiền mặt khi gặp, không cọc. Giá trị: transfer_deposit, cash_on_meeting, no_deposit |
| instant_accept \*   | boolean                 | Công khai | Đối tác bật “Nhận ngay”                                                                                                   |
| instant_off_until   | date                    | Nội bộ    | Bị tắt “Nhận ngay” tới ngày nào                                                                                           |
| calendar_checked_at | timestamptz             | Nội bộ    | Lần gần nhất đối tác mở hoặc xác nhận lịch; quá 7 ngày thì hỏi lại                                                        |
| hidden_reason       | varchar(500)            | Nội bộ    | Bắt buộc khi tạm ẩn                                                                                                       |
| reopen_at           | date                    | Nội bộ    | Ngày mở lại                                                                                                               |
| commitment_id       | uuid, FK policy_version | Nội bộ    | Bản cam kết đã ký                                                                                                         |
| committed_at        | timestamptz             | Nội bộ    | Lúc ký                                                                                                                    |
| created_at \*       | timestamptz             | Nội bộ    | Lúc tạo                                                                                                                   |

### partner_language: ngôn ngữ xế, chủ nhà nói được

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**    | **Kiểu**             | **Mức**   | **Ý nghĩa**               |
|---------------|----------------------|-----------|---------------------------|
| partner_id \* | uuid, PK, FK partner | Nội bộ    | Đối tác                   |
| language \*   | varchar(10), PK      | Công khai | Mã ngôn ngữ, ví dụ vi, en |

### partner_member: ai được quản lý hồ sơ đối tác

**Ràng buộc:** Mỗi người một dòng cho mỗi hồ sơ.

| **Trường**     | **Kiểu**             | **Mức** | **Ý nghĩa**                                                    |
|----------------|----------------------|---------|----------------------------------------------------------------|
| partner_id \*  | uuid, PK, FK partner | Nội bộ  | Đối tác                                                        |
| account_id \*  | uuid, PK, FK account | Nội bộ  | Tài khoản. Một người vừa là xế vừa có homestay thì có hai dòng |
| member_role \* | enum                 | Nội bộ  | Chủ, hoặc người nhà phụ giúp. Giá trị: owner, helper           |
| added_at \*    | timestamptz          | Nội bộ  | Lúc thêm                                                       |

### partner_person: thông tin cá nhân của người đứng tên

| **Trường**                | **Kiểu**             | **Mức**  | **Ý nghĩa**                                                        |
|---------------------------|----------------------|----------|--------------------------------------------------------------------|
| account_id \*             | uuid, PK, FK account | Nội bộ   | Người đứng tên. Một người có hai hồ sơ đối tác vẫn chỉ ghi một lần |
| full_name \*              | varchar(100)         | Riêng tư | Họ tên trên căn cước                                               |
| gender                    | enum                 | Riêng tư | Giới tính trên căn cước. Giá trị: male, female, other              |
| birth_date \*             | date                 | Riêng tư | Ngày sinh, để đối chiếu căn cước và bằng lái                       |
| home_address_encrypted \* | text                 | Nhạy cảm | Địa chỉ nhà riêng, mã hóa. Khách không bao giờ thấy                |
| updated_at \*             | timestamptz          | Nội bộ   | Lần sửa gần nhất                                                   |

### partner_document: giấy tờ

**Ràng buộc:** Trả lại phải ghi lý do. Giấy thuộc đúng một nơi; tài xế, xe đã cho biết đối tác.

| **Trường**       | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                                                                                                                                                                    |
|------------------|------------------|----------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id \*            | uuid, PK         | Nội bộ   | Mã                                                                                                                                                                                                             |
| partner_id       | uuid, FK partner | Nội bộ   | Giấy của chính đối tác                                                                                                                                                                                         |
| driver_id        | uuid, FK driver  | Nội bộ   | Hoặc của tài xế ô tô                                                                                                                                                                                           |
| vehicle_id       | uuid, FK vehicle | Nội bộ   | Hoặc của xe                                                                                                                                                                                                    |
| type \*          | enum             | Nội bộ   | Loại giấy. Giá trị: id_card, portrait, licence, vehicle_registration, insurance, commune_registration, business_registration, security_certificate, fire_safety, transport_licence, food_safety, authorization |
| number_encrypted | text             | Nhạy cảm | Số giấy tờ, mã hóa                                                                                                                                                                                             |
| number_hash      | varchar(64)      | Nhạy cảm | Băm HMAC-SHA256 kèm khóa bí mật, để phát hiện một căn cước dùng cho hai hồ sơ                                                                                                                                  |
| media_id \*      | uuid, FK media   | Nhạy cảm | Ảnh trong kho mã hóa                                                                                                                                                                                           |
| expires_at       | date             | Nội bộ   | Nhắc trước 30 ngày                                                                                                                                                                                             |
| result \*        | enum             | Nội bộ   | Kết quả kiểm tra. Giá trị: pending, passed, need_more, failed                                                                                                                                                  |
| reason           | varchar(500)     | Riêng tư | Bắt buộc khi cần bổ sung hoặc không đạt                                                                                                                                                                        |
| checked_by       | uuid, FK staff   | Nội bộ   | Ai kiểm tra                                                                                                                                                                                                    |
| checked_at       | timestamptz      | Nội bộ   | Lúc kiểm tra                                                                                                                                                                                                   |

### partner_visit: lần gặp trực tiếp

| **Trường**      | **Kiểu**         | **Mức** | **Ý nghĩa**                               |
|-----------------|------------------|---------|-------------------------------------------|
| id \*           | uuid, PK         | Nội bộ  | Mã                                        |
| partner_id \*   | uuid, FK partner | Nội bộ  | Đối tác                                   |
| staff_id \*     | uuid, FK staff   | Nội bộ  | Nhân viên gặp                             |
| scheduled_at \* | timestamptz      | Nội bộ  | Giờ hẹn                                   |
| done_at         | timestamptz      | Nội bộ  | Lúc gặp xong                              |
| result \*       | enum             | Nội bộ  | Kết quả. Giá trị: waiting, passed, failed |
| note            | varchar(1000)    | Nội bộ  | Ghi chú                                   |

### visit_check: từng mục kiểm tra khi gặp

**Ràng buộc:** Mỗi mục một dòng cho mỗi lần gặp.

| **Trường**  | **Kiểu**                   | **Mức** | **Ý nghĩa**                                                                                                                           |
|-------------|----------------------------|---------|---------------------------------------------------------------------------------------------------------------------------------------|
| visit_id \* | uuid, PK, FK partner_visit | Nội bộ  | Lần gặp                                                                                                                               |
| item \*     | enum, PK                   | Nội bộ  | Bản gốc, xe, chạy thử, phòng, nước nóng, wifi, điện thoại. Giá trị: original_papers, vehicle, test_ride, room, hot_water, wifi, phone |
| passed \*   | boolean                    | Nội bộ  | Đạt hay không                                                                                                                         |
| note        | varchar(500)               | Nội bộ  | Ghi chú                                                                                                                               |

### payout_account: tài khoản nhận cọc

**Ràng buộc:** Tài khoản người nhà phải có giấy ủy quyền. Mỗi đối tác chỉ có một tài khoản đang dùng. Đổi tài khoản là thêm dòng mới, không sửa dòng cũ.

| **Trường**          | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                           |
|---------------------|------------------|----------|-----------------------------------------------------------------------|
| id \*               | uuid, PK         | Nội bộ   | Mã                                                                    |
| partner_id \*       | uuid, FK partner | Nội bộ   | Đối tác                                                               |
| kind \*             | enum             | Nhạy cảm | Tài khoản ngân hàng hoặc Mobile Money. Giá trị: bank, mobile_money    |
| bank \*             | varchar(100)     | Nhạy cảm | Ngân hàng hoặc nhà mạng                                               |
| holder_name \*      | varchar(100)     | Nhạy cảm | Phải khớp tên đối tác, cơ sở hoặc người nhà được ủy quyền             |
| holder \*           | enum             | Nhạy cảm | Chính chủ, cơ sở, hay người nhà. Giá trị: self, business, family      |
| authorization_id    | uuid, FK media   | Nhạy cảm | Ảnh giấy ủy quyền, bắt buộc khi dùng tài khoản người nhà              |
| number_encrypted \* | text             | Nhạy cảm | Số tài khoản, mã hóa                                                  |
| number_last4 \*     | char(4)          | Nhạy cảm | Bốn số cuối để hiển thị                                               |
| international_qr_id | uuid, FK media   | Nhạy cảm | Mã QR quốc tế nếu có                                                  |
| status \*           | enum             | Nội bộ   | Chờ kiểm tra, đang dùng, đã thay. Giá trị: pending, verified, retired |
| called_back_at      | timestamptz      | Nội bộ   | Lúc gọi lại số cũ để xác nhận khi đổi tài khoản                       |
| verified_by         | uuid, FK staff   | Nội bộ   | Ai kiểm tra                                                           |

### rider: hồ sơ xế xe máy

| **Trường**    | **Kiểu**                   | **Mức**   | **Ý nghĩa**                    |
|---------------|----------------------------|-----------|--------------------------------|
| id \*         | uuid, PK                   | Nội bộ    | Mã xế                          |
| partner_id \* | uuid, FK partner, duy nhất | Nội bộ    | Đối tác                        |
| intro         | varchar(1000)              | Công khai | Giới thiệu, khách đọc bản dịch |
| riding_since  | smallint                   | Công khai | Chạy xe từ năm nào             |

### rider_route: cung đường xế quen

**Ràng buộc:** Mỗi cung một dòng.

| **Trường**  | **Kiểu**           | **Mức**   | **Ý nghĩa**                          |
|-------------|--------------------|-----------|--------------------------------------|
| rider_id \* | uuid, PK, FK rider | Nội bộ    | Xế                                   |
| route \*    | varchar(100), PK   | Công khai | Cung đường, ví dụ Đồng Văn – Mèo Vạc |

### driver: tài xế của đơn vị ô tô

| **Trường**    | **Kiểu**         | **Mức**  | **Ý nghĩa**                                  |
|---------------|------------------|----------|----------------------------------------------|
| id \*         | uuid, PK         | Nội bộ   | Mã                                           |
| partner_id \* | uuid, FK partner | Nội bộ   | Đơn vị ô tô                                  |
| full_name \*  | varchar(100)     | Riêng tư | Khách thấy tên gọi khi đã xác nhận           |
| phone \*      | varchar(16)      | Riêng tư | Khách thấy khi đã xác nhận                   |
| status \*     | enum             | Nội bộ   | Đang chạy, tạm nghỉ. Giá trị: active, paused |

### driver_language: ngôn ngữ tài xế nói được

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**   | **Kiểu**            | **Mức**   | **Ý nghĩa** |
|--------------|---------------------|-----------|-------------|
| driver_id \* | uuid, PK, FK driver | Nội bộ    | Tài xế      |
| language \*  | varchar(10), PK     | Công khai | Mã ngôn ngữ |

### vehicle: xe máy, ô tô

**Ràng buộc:** Mỗi xe máy chở một khách.

| **Trường**    | **Kiểu**              | **Mức**   | **Ý nghĩa**                                      |
|---------------|-----------------------|-----------|--------------------------------------------------|
| id \*         | uuid, PK              | Nội bộ    | Mã                                               |
| partner_id \* | uuid, FK partner      | Nội bộ    | Của xế hoặc đơn vị ô tô                          |
| type \*       | enum                  | Công khai | Loại xe. Giá trị: motorbike, car                 |
| model \*      | varchar(80)           | Công khai | Dòng xe                                          |
| plate \*      | varchar(15), duy nhất | Riêng tư  | Biển số, khách thấy khi đã xác nhận; không trùng |
| seats \*      | smallint              | Công khai | Số khách chở được, xe máy là 1                   |
| status \*     | enum                  | Nội bộ    | Đang dùng, tạm nghỉ. Giá trị: active, paused     |

### calendar_day: lịch của xế, ô tô, tài xế

**Ràng buộc:** Phải là lịch của ai đó. Giữ tạm hoặc có chuyến thì phải có thẻ. Một xế, một ngày, một chuyến. Một ô tô, một ngày, một chuyến. Một tài xế, một ngày, một chuyến.

| **Trường** | **Kiểu**           | **Mức** | **Ý nghĩa**                                                                                                                                                                |
|------------|--------------------|---------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id \*      | uuid, PK           | Nội bộ  | Mã                                                                                                                                                                         |
| day \*     | date               | Nội bộ  | Ngày                                                                                                                                                                       |
| rider_id   | uuid, FK rider     | Nội bộ  | Lịch của xế                                                                                                                                                                |
| vehicle_id | uuid, FK vehicle   | Nội bộ  | Lịch của ô tô                                                                                                                                                              |
| driver_id  | uuid, FK driver    | Nội bộ  | Lịch của tài xế ô tô                                                                                                                                                       |
| kind \*    | enum               | Nội bộ  | Bận do tự đánh dấu, giữ tạm khi thẻ đang chờ, có chuyến khi thẻ đã xác nhận, bị khóa khi báo ốm hoặc hỏng xe. Không có dòng là trống. Giá trị: busy, held, booked, blocked |
| card_id    | uuid, FK trip_card | Nội bộ  | Thẻ đang giữ tạm hoặc khóa ngày này                                                                                                                                        |

### lodging: chỗ ở

| **Trường**             | **Kiểu**                   | **Mức**   | **Ý nghĩa**                                |
|------------------------|----------------------------|-----------|--------------------------------------------|
| id \*                  | uuid, PK                   | Nội bộ    | Mã                                         |
| partner_id \*          | uuid, FK partner, duy nhất | Nội bộ    | Đối tác                                    |
| kind \*                | enum                       | Công khai | Loại. Giá trị: homestay, guesthouse, hotel |
| address \*             | varchar(200)               | Công khai | Địa chỉ                                    |
| location \*            | geography                  | Công khai | Vị trí văn phòng đã ghim                   |
| road_note              | varchar(500)               | Công khai | Đường vào, khoảng cách tới đường chính     |
| checkin_from \*        | time                       | Công khai | Giờ nhận phòng                             |
| checkout_until \*      | time                       | Công khai | Giờ trả phòng                              |
| late_arrival \*        | boolean                    | Công khai | Nhận khách tới muộn không                  |
| house_rules            | varchar(1000)              | Công khai | Giờ yên tĩnh, hút thuốc, thú cưng          |
| night_contact_name \*  | varchar(100)               | Riêng tư  | Người nhận khách ban đêm                   |
| night_contact_phone \* | varchar(16)                | Riêng tư  | Khách thấy khi đã giữ phòng                |

### lodging_amenity: tiện nghi của chỗ ở

**Ràng buộc:** Mỗi tiện nghi một dòng.

| **Trường**    | **Kiểu**             | **Mức**   | **Ý nghĩa**                                                                                         |
|---------------|----------------------|-----------|-----------------------------------------------------------------------------------------------------|
| lodging_id \* | uuid, PK, FK lodging | Nội bộ    | Chỗ ở                                                                                               |
| amenity \*    | enum, PK             | Công khai | Nước nóng, wifi, sưởi, chỗ để xe; thêm loại mới khi cần. Giá trị: hot_water, wifi, heating, parking |

### room_type: loại phòng

| **Trường**          | **Kiểu**         | **Mức**   | **Ý nghĩa**                                                        |
|---------------------|------------------|-----------|--------------------------------------------------------------------|
| id \*               | uuid, PK         | Nội bộ    | Mã                                                                 |
| lodging_id \*       | uuid, FK lodging | Nội bộ    | Chỗ ở                                                              |
| name \*             | varchar(80)      | Công khai | Tên phòng                                                          |
| max_people \*       | smallint         | Công khai | Số người tối đa                                                    |
| bed \*              | varchar(80)      | Công khai | Loại giường                                                        |
| private_bathroom \* | boolean          | Công khai | Vệ sinh riêng hay chung                                            |
| unit \*             | enum             | Công khai | Phòng tập thể tính theo giường. Giá trị: room, bed                 |
| total_units \*      | smallint         | Nội bộ    | Tổng số phòng hoặc giường                                          |
| is_active \*        | boolean          | Nội bộ    | Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối |

### room_day: phòng trống theo ngày

**Ràng buộc:** Mỗi loại phòng, mỗi đêm một dòng. Không giữ quá số phòng mở.

| **Trường**      | **Kiểu**               | **Mức**   | **Ý nghĩa**                                  |
|-----------------|------------------------|-----------|----------------------------------------------|
| room_type_id \* | uuid, PK, FK room_type | Nội bộ    | Loại phòng                                   |
| day \*          | date, PK               | Nội bộ    | Đêm nào                                      |
| open_units \*   | smallint               | Công khai | Số mở cho nền tảng                           |
| held_units \*   | smallint               | Nội bộ    | Số đã giữ, gồm cả giữ tạm khi phiếu đang chờ |
| updated_at \*   | timestamptz            | Công khai | Khách thấy “cập nhật hôm nay”                |

### eatery: quán ăn

| **Trường**          | **Kiểu**                   | **Mức**   | **Ý nghĩa**                         |
|---------------------|----------------------------|-----------|-------------------------------------|
| id \*               | uuid, PK                   | Nội bộ    | Mã                                  |
| partner_id \*       | uuid, FK partner, duy nhất | Nội bộ    | Đối tác                             |
| location \*         | geography                  | Công khai | Vị trí đã ghim                      |
| allergy_phrase_note | varchar(500)               | Công khai | Câu mẫu tiếng Việt đưa cho quán xem |

### eatery_hour: giờ mở cửa của quán

**Ràng buộc:** Mỗi ca mở cửa một dòng. Đúng bảy ngày trong tuần.

| **Trường**   | **Kiểu**            | **Mức**   | **Ý nghĩa**                                 |
|--------------|---------------------|-----------|---------------------------------------------|
| eatery_id \* | uuid, PK, FK eatery | Nội bộ    | Quán                                        |
| weekday \*   | smallint, PK        | Công khai | Thứ trong tuần, 1 là thứ hai, 7 là chủ nhật |
| opens_at \*  | time, PK            | Công khai | Giờ mở                                      |
| closes_at \* | time                | Công khai | Giờ đóng. Nghỉ trưa thì có hai dòng         |

### dish: món ăn

| **Trường**      | **Kiểu**        | **Mức**   | **Ý nghĩa**                                                        |
|-----------------|-----------------|-----------|--------------------------------------------------------------------|
| id \*           | uuid, PK        | Nội bộ    | Mã                                                                 |
| eatery_id \*    | uuid, FK eatery | Nội bộ    | Quán                                                               |
| name \*         | varchar(80)     | Công khai | Tên món                                                            |
| name_en         | varchar(80)     | Công khai | Tên tiếng Anh                                                      |
| price \*        | integer         | Công khai | Giá, số đồng nguyên                                                |
| confirmed_at \* | timestamptz     | Công khai | Quán xác nhận giá gần nhất                                         |
| is_active \*    | boolean         | Nội bộ    | Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối |

### dish_tag: nhãn của món

**Ràng buộc:** Mỗi nhãn một dòng.

| **Trường** | **Kiểu**          | **Mức**   | **Ý nghĩa**                                                               |
|------------|-------------------|-----------|---------------------------------------------------------------------------|
| dish_id \* | uuid, PK, FK dish | Nội bộ    | Món                                                                       |
| tag \*     | enum, PK          | Công khai | Chay, không thịt heo; thêm loại mới khi cần. Giá trị: vegetarian, no_pork |

### dish_allergen: thành phần dễ dị ứng trong món

**Ràng buộc:** Mỗi thành phần một dòng.

| **Trường**  | **Kiểu**          | **Mức**   | **Ý nghĩa**                                                                                                                                         |
|-------------|-------------------|-----------|-----------------------------------------------------------------------------------------------------------------------------------------------------|
| dish_id \*  | uuid, PK, FK dish | Nội bộ    | Món                                                                                                                                                 |
| allergen \* | enum, PK          | Công khai | Theo quán khai. Chọn từ danh sách cố định để lọc không sót vì gõ sai chữ. Giá trị: peanut, tree_nut, egg, milk, fish, shellfish, soy, wheat, sesame |

### price_list: giá niêm yết, giữ mọi lần đổi

**Ràng buộc:** Giá thuộc đúng một dịch vụ. Giá lớn hơn 0. Dòng giá đã lưu thì khóa, đổi giá là thêm dòng mới.

| **Trường**      | **Kiểu**           | **Mức**   | **Ý nghĩa**                                                                      |
|-----------------|--------------------|-----------|----------------------------------------------------------------------------------|
| id \*           | uuid, PK           | Nội bộ    | Mỗi lần đổi giá là một dòng mới, không ghi đè                                    |
| rider_id        | uuid, FK rider     | Nội bộ    | Giá của xế                                                                       |
| vehicle_id      | uuid, FK vehicle   | Nội bộ    | Giá của ô tô                                                                     |
| room_type_id    | uuid, FK room_type | Nội bộ    | Giá của loại phòng                                                               |
| kind \*         | enum               | Công khai | Ngày thường, cao điểm, ngày chờ vì thời tiết. Giá trị: normal, peak, waiting_day |
| amount \*       | integer            | Công khai | Mỗi ngày hoặc mỗi đêm, số đồng nguyên                                            |
| valid_from \*   | date               | Công khai | Áp dụng từ                                                                       |
| valid_to        | date               | Công khai | Áp dụng tới; trống là đang dùng                                                  |
| confirmed_at \* | timestamptz        | Công khai | Lần gần nhất đối tác xác nhận giá còn đúng                                       |
| created_by \*   | uuid, FK account   | Nội bộ    | Ai nhập, kể cả người làm hộ                                                      |

### price_include: giá đã gồm những gì

**Ràng buộc:** Mỗi mục một dòng. Khóa cùng dòng giá, không sửa.

| **Trường**  | **Kiểu**                | **Mức**   | **Ý nghĩa**                                                                                            |
|-------------|-------------------------|-----------|--------------------------------------------------------------------------------------------------------|
| price_id \* | uuid, PK, FK price_list | Nội bộ    | Dòng giá                                                                                               |
| item \*     | enum, PK                | Công khai | Xăng, ăn của xế, chỗ ngủ của xế, thuế, bữa sáng. Giá trị: fuel, rider_meals, rider_bed, tax, breakfast |
| included \* | boolean                 | Công khai | Đã gồm hay chưa gồm                                                                                    |

### extra_price: phụ phí và dịch vụ thêm

| **Trường**    | **Kiểu**         | **Mức**   | **Ý nghĩa**                                                                                   |
|---------------|------------------|-----------|-----------------------------------------------------------------------------------------------|
| id \*         | uuid, PK         | Nội bộ    | Mã                                                                                            |
| partner_id \* | uuid, FK partner | Nội bộ    | Đối tác                                                                                       |
| kind \*       | enum             | Công khai | Trả khách nơi khác, bữa tối, giặt đồ, khác. Giá trị: return_elsewhere, dinner, laundry, other |
| name \*       | varchar(80)      | Công khai | Tên khoản                                                                                     |
| amount \*     | integer          | Công khai | Số đồng nguyên                                                                                |
| place_id      | uuid, FK place   | Công khai | Điểm trả, nếu là phụ phí trả nơi khác                                                         |
| is_active \*  | boolean          | Nội bộ    | Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối                            |

### content_review: bản sửa ảnh, mô tả chờ duyệt

| **Trường**    | **Kiểu**         | **Mức**   | **Ý nghĩa**                                   |
|---------------|------------------|-----------|-----------------------------------------------|
| id \*         | uuid, PK         | Nội bộ    | Mã                                            |
| partner_id \* | uuid, FK partner | Nội bộ    | Đối tác                                       |
| target \*     | varchar(60)      | Nội bộ    | Phần được sửa                                 |
| old_value     | jsonb            | Công khai | Bản cũ, vẫn hiện trong lúc chờ                |
| new_value \*  | jsonb            | Nội bộ    | Bản mới                                       |
| status \*     | enum             | Nội bộ    | Kết quả. Giá trị: waiting, approved, returned |
| reason        | varchar(500)     | Nội bộ    | Lý do trả lại                                 |
| reviewed_by   | uuid, FK account | Nội bộ    | Ai duyệt                                      |
| due_at \*     | timestamptz      | Nội bộ    | Hạn 1 ngày làm việc                           |

### media: ảnh, video, ghi âm, tài liệu

| **Trường**     | **Kiểu**               | **Mức** | **Ý nghĩa**                                                                                            |
|----------------|------------------------|---------|--------------------------------------------------------------------------------------------------------|
| id \*          | uuid, PK               | Nội bộ  | Mã                                                                                                     |
| uploaded_by \* | uuid, FK account       | Nội bộ  | Ai tải lên                                                                                             |
| kind \*        | enum                   | Nội bộ  | Loại tệp. Giá trị: image, video, audio, pdf                                                            |
| storage_key \* | varchar(255), duy nhất | Nội bộ  | Đường dẫn trong kho tệp, cơ sở dữ liệu không chứa ảnh                                                  |
| sensitivity \* | enum                   | Nội bộ  | Nhạy cảm thì nằm ở kho mã hóa riêng, mở bằng link tạm có dấu chìm. Giá trị: public, private, sensitive |
| checksum \*    | varchar(64)            | Nội bộ  | Mã kiểm tra tệp bị sửa                                                                                 |
| taken_at       | timestamptz            | Nội bộ  | Ngày chụp                                                                                              |
| delete_after   | date                   | Nội bộ  | Ngày hệ thống tự xóa                                                                                   |

### media_link: ảnh thuộc hồ sơ nào

**Ràng buộc:** Mỗi dòng nối đúng một hồ sơ.

| **Trường**   | **Kiểu**           | **Mức** | **Ý nghĩa**                    |
|--------------|--------------------|---------|--------------------------------|
| id \*        | uuid, PK           | Nội bộ  | Mã                             |
| media_id \*  | uuid, FK media     | Nội bộ  | Tệp                            |
| partner_id   | uuid, FK partner   | Nội bộ  | Ảnh đại diện, video giới thiệu |
| vehicle_id   | uuid, FK vehicle   | Nội bộ  | Ảnh xe                         |
| room_type_id | uuid, FK room_type | Nội bộ  | Ảnh loại phòng                 |
| dish_id      | uuid, FK dish      | Nội bộ  | Ảnh món                        |
| place_id     | uuid, FK place     | Nội bộ  | Ảnh điểm dừng                  |
| review_id    | uuid, FK review    | Nội bộ  | Ảnh trong đánh giá             |
| complaint_id | uuid, FK complaint | Nội bộ  | Ảnh minh chứng khiếu nại       |
| sort \*      | smallint           | Nội bộ  | Thứ tự hiện                    |

## 19.4. Chuyến đi và tiền

### trip: chuyến đi

**Ràng buộc:** Ít nhất 1 ngày, 1 người.

| **Trường**     | **Kiểu**          | **Mức**  | **Ý nghĩa**                                                           |
|----------------|-------------------|----------|-----------------------------------------------------------------------|
| id \*          | uuid, PK          | Nội bộ   | Mã chuyến                                                             |
| customer_id \* | uuid, FK customer | Riêng tư | Khách lập chuyến                                                      |
| name \*        | varchar(80)       | Riêng tư | Tên chuyến                                                            |
| start_date     | date              | Riêng tư | Trống khi khách mới chọn tháng                                        |
| days \*        | smallint          | Riêng tư | Số ngày, từ 1                                                         |
| people \*      | smallint          | Riêng tư | Số người, để tính số xế và số phòng                                   |
| pickup         | varchar(200)      | Riêng tư | Nơi đón                                                               |
| dropoff        | varchar(200)      | Riêng tư | Nơi trả                                                               |
| transport      | enum              | Riêng tư | Đi cùng xế, ô tô, tự lo. Giá trị: rider, car, own                     |
| pace           | enum              | Riêng tư | Thong thả hoặc đi nhiều. Giá trị: relaxed, full                       |
| preferences    | varchar(500)      | Riêng tư | Sở thích, hạn chế                                                     |
| source \*      | enum              | Nội bộ   | Lộ trình gốc từ đâu. Giá trị: ai, template, own                       |
| status \*      | enum              | Nội bộ   | Tình trạng chung. Giá trị: planning, booked, running, done, cancelled |
| created_at \*  | timestamptz       | Nội bộ   | Lúc tạo                                                               |

### trip_member: thành viên nhóm

| **Trường**  | **Kiểu**              | **Mức**  | **Ý nghĩa**                |
|-------------|-----------------------|----------|----------------------------|
| id \*       | uuid, PK              | Nội bộ   | Mã                         |
| trip_id \*  | uuid, FK trip         | Riêng tư | Chuyến                     |
| account_id  | uuid, FK account      | Riêng tư | Trống khi chưa mở link mời |
| name \*     | varchar(100)          | Riêng tư | Tên                        |
| invite_hash | varchar(64), duy nhất | Nhạy cảm | Link mời, dạng băm         |
| joined_at   | timestamptz           | Nội bộ   | Lúc tham gia               |

### trip_stop: điểm dừng theo ngày

**Ràng buộc:** Không trùng thứ tự. Mỗi ngày một giờ xuất phát. Dừng tối đa 12 giờ. Mỗi điểm là một nơi.

| **Trường**   | **Kiểu**        | **Mức**  | **Ý nghĩa**                                                                      |
|--------------|-----------------|----------|----------------------------------------------------------------------------------|
| id \*        | uuid, PK        | Nội bộ   | Mã                                                                               |
| trip_id \*   | uuid, FK trip   | Riêng tư | Chuyến                                                                           |
| day_no \*    | smallint        | Riêng tư | Ngày thứ mấy                                                                     |
| seq \*       | smallint        | Riêng tư | Thứ tự trong ngày                                                                |
| place_id     | uuid, FK place  | Riêng tư | Địa điểm đã kiểm tra                                                             |
| eatery_id    | uuid, FK eatery | Riêng tư | Hoặc quán ăn                                                                     |
| custom_name  | varchar(100)    | Riêng tư | Hoặc điểm khách tự thêm                                                          |
| km           | numeric(6,1)    | Riêng tư | Số km từ điểm trước, lấy từ bản đồ                                               |
| ride_minutes | smallint        | Riêng tư | Thời gian chạy, lấy từ bản đồ                                                    |
| stay_minutes | smallint        | Riêng tư | Dừng bao lâu; ban đầu lấy theo gợi ý của điểm                                    |
| depart_time  | time            | Riêng tư | Giờ xuất phát, chỉ ghi ở điểm đầu mỗi ngày; giờ tới từng điểm tính ra, không lưu |

### own_stay: chỗ ở khách tự lo

**Ràng buộc:** Mỗi đêm một nơi.

| **Trường** | **Kiểu**          | **Mức**  | **Ý nghĩa**                                 |
|------------|-------------------|----------|---------------------------------------------|
| trip_id \* | uuid, PK, FK trip | Riêng tư | Chuyến                                      |
| night \*   | date, PK          | Riêng tư | Đêm nào                                     |
| name \*    | varchar(100)      | Riêng tư | Tên nơi ở, để văn phòng biết khi cần hỗ trợ |
| address    | varchar(200)      | Riêng tư | Địa chỉ                                     |

### trip_share: link chỉ xem cho người thân

| **Trường**    | **Kiểu**              | **Mức**  | **Ý nghĩa**                       |
|---------------|-----------------------|----------|-----------------------------------|
| id \*         | uuid, PK              | Nội bộ   | Mã                                |
| trip_id \*    | uuid, FK trip         | Riêng tư | Chuyến                            |
| token_hash \* | varchar(64), duy nhất | Nhạy cảm | Link dạng băm                     |
| show_live \*  | boolean               | Riêng tư | Có cho xem vị trí trực tiếp không |
| expires_at \* | timestamptz           | Nội bộ   | Tự hết hạn sau chuyến             |
| revoked_at    | timestamptz           | Nội bộ   | Khách tắt link                    |

### trip_card: thẻ chuyến đi

**Ràng buộc:** Thẻ của xế hoặc của ô tô. Nhận ngay thì không có trạng thái chờ trả lời. Ít nhất 1 ngày, phụ phí không âm.

| **Trường**        | **Kiểu**                | **Mức**  | **Ý nghĩa**                                                                                                                                               |
|-------------------|-------------------------|----------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|
| id \*             | uuid, PK                | Nội bộ   | Mã thẻ                                                                                                                                                    |
| code \*           | varchar(12), duy nhất   | Riêng tư | Mã ngắn để đọc qua điện thoại                                                                                                                             |
| trip_id \*        | uuid, FK trip           | Riêng tư | Chuyến. Nhóm 4 người đi xe máy có 4 thẻ                                                                                                                   |
| member_id         | uuid, FK trip_member    | Riêng tư | Ai ngồi xe này                                                                                                                                            |
| rider_id          | uuid, FK rider          | Riêng tư | Xế xe máy                                                                                                                                                 |
| vehicle_id        | uuid, FK vehicle        | Riêng tư | Hoặc ô tô                                                                                                                                                 |
| driver_id         | uuid, FK driver         | Riêng tư | Tài xế ô tô, gán sau được                                                                                                                                 |
| start_date \*     | date                    | Riêng tư | Ngày đi                                                                                                                                                   |
| days \*           | smallint                | Riêng tư | Số ngày                                                                                                                                                   |
| pickup_time       | time                    | Riêng tư | Giờ đón; ngày đón là start_date                                                                                                                           |
| pickup \*         | varchar(200)            | Riêng tư | Điểm đón                                                                                                                                                  |
| dropoff \*        | varchar(200)            | Riêng tư | Điểm trả                                                                                                                                                  |
| route_snapshot \* | jsonb                   | Riêng tư | Bản chụp lộ trình lúc gửi, chỉ đọc nguyên khối để đối chiếu                                                                                               |
| price_id \*       | uuid, FK price_list     | Nội bộ   | Dòng giá đã chọn; dòng này bị khóa nên giá khách đồng ý không bao giờ đổi                                                                                 |
| surcharge \*      | integer                 | Riêng tư | Phụ phí đã biết trước, chép lúc gửi vì phụ phí của đối tác đổi được                                                                                       |
| payment_mode \*   | enum                    | Riêng tư | Cách trả tiền, chép lúc gửi. Giá trị: transfer_deposit, cash_on_meeting, no_deposit                                                                       |
| policy_id \*      | uuid, FK policy_version | Riêng tư | Điều kiện hủy đã đồng ý                                                                                                                                   |
| agreed_at \*      | timestamptz             | Nội bộ   | Lúc khách đồng ý                                                                                                                                          |
| status \*         | enum                    | Riêng tư | Trạng thái, xem mục 9.2. Giá trị: pending, change_proposed, confirmed, running, done, declined, expired, cancelled, no_show_rider, no_show_guest, stopped |
| status_reason     | varchar(500)            | Riêng tư | Lý do từ chối, hủy hoặc dừng                                                                                                                              |
| reply_due_at \*   | timestamptz             | Riêng tư | Hạn trả lời theo BR-07; “Nhận ngay” thì bằng lúc gửi                                                                                                      |
| instant \*        | boolean                 | Riêng tư | Xác nhận ngay, không chờ đối tác bấm; chép lúc gửi                                                                                                        |
| reminded_at       | timestamptz             | Nội bộ   | Lúc đã nhắc đối tác, để không nhắc hai lần                                                                                                                |
| confirmed_at      | timestamptz             | Nội bộ   | Lúc hai bên chốt                                                                                                                                          |
| request_key \*    | varchar(64), duy nhất   | Nội bộ   | Chống bấm hai lần tạo hai thẻ                                                                                                                             |
| platform_fee      | integer                 | Nội bộ   | Chừa cho giai đoạn 2                                                                                                                                      |

### room_hold: phiếu giữ phòng

**Ràng buộc:** Nhận ngay thì không có trạng thái chờ trả lời. Ít nhất 1 đêm, 1 phòng, 1 khách.

| **Trường**       | **Kiểu**                | **Mức**  | **Ý nghĩa**                                                                                                           |
|------------------|-------------------------|----------|-----------------------------------------------------------------------------------------------------------------------|
| id \*            | uuid, PK                | Nội bộ   | Mã phiếu                                                                                                              |
| code \*          | varchar(12), duy nhất   | Riêng tư | Mã ngắn                                                                                                               |
| trip_id \*       | uuid, FK trip           | Riêng tư | Chuyến                                                                                                                |
| room_type_id \*  | uuid, FK room_type      | Riêng tư | Loại phòng                                                                                                            |
| checkin \*       | date                    | Riêng tư | Ngày nhận                                                                                                             |
| nights \*        | smallint                | Riêng tư | Số đêm liền ở cùng nơi                                                                                                |
| units \*         | smallint                | Riêng tư | Số phòng hoặc giường                                                                                                  |
| guests \*        | smallint                | Riêng tư | Số người                                                                                                              |
| price_id \*      | uuid, FK price_list     | Nội bộ   | Dòng giá đã chọn; dòng này bị khóa nên giá khách đồng ý không bao giờ đổi                                             |
| payment_mode \*  | enum                    | Riêng tư | Cách trả tiền, chép lúc gửi. Giá trị: transfer_deposit, cash_on_meeting, no_deposit                                   |
| policy_id \*     | uuid, FK policy_version | Riêng tư | Điều kiện hủy đã đồng ý                                                                                               |
| agreed_at \*     | timestamptz             | Nội bộ   | Lúc khách đồng ý                                                                                                      |
| arrival_estimate | timestamptz             | Riêng tư | Giờ dự kiến tới                                                                                                       |
| status \*        | enum                    | Riêng tư | Trạng thái, xem mục 9.3. Giá trị: pending, held, staying, checked_out, declined, expired, cancelled, no_room, no_show |
| status_reason    | varchar(500)            | Riêng tư | Lý do từ chối, hủy, hết phòng                                                                                         |
| reply_due_at \*  | timestamptz             | Riêng tư | Hạn trả lời theo BR-07; “Nhận ngay” thì bằng lúc gửi                                                                  |
| instant \*       | boolean                 | Riêng tư | Xác nhận ngay, không chờ đối tác bấm; chép lúc gửi                                                                    |
| reminded_at      | timestamptz             | Nội bộ   | Lúc đã nhắc đối tác, để không nhắc hai lần                                                                            |
| arrived_at       | timestamptz             | Riêng tư | Lúc khách tới                                                                                                         |
| checked_out_at   | timestamptz             | Riêng tư | Lúc trả phòng                                                                                                         |
| request_key \*   | varchar(64), duy nhất   | Nội bộ   | Chống bấm hai lần                                                                                                     |
| platform_fee     | integer                 | Nội bộ   | Chừa cho giai đoạn 2                                                                                                  |

### change_request: đề nghị sửa thẻ, phiếu

**Ràng buộc:** Thuộc đúng một thẻ hoặc một phiếu.

| **Trường**     | **Kiểu**           | **Mức**  | **Ý nghĩa**                                                   |
|----------------|--------------------|----------|---------------------------------------------------------------|
| id \*          | uuid, PK           | Nội bộ   | Mã                                                            |
| card_id        | uuid, FK trip_card | Riêng tư | Thẻ                                                           |
| hold_id        | uuid, FK room_hold | Riêng tư | Hoặc phiếu                                                    |
| proposed_by \* | uuid, FK account   | Riêng tư | Ai đề nghị                                                    |
| before \*      | jsonb              | Riêng tư | Trước khi sửa                                                 |
| after \*       | jsonb              | Riêng tư | Sau khi sửa                                                   |
| status \*      | enum               | Riêng tư | Bên kia trả lời. Giá trị: waiting, accepted, refused, expired |
| expires_at \*  | timestamptz        | Nội bộ   | Hạn trả lời; đang giữ tạm thì 2 giờ                           |
| answered_at    | timestamptz        | Nội bộ   | Lúc trả lời                                                   |

### reconfirm: hỏi lại trước ngày đi

**Ràng buộc:** Thuộc đúng một thẻ hoặc một phiếu.

| **Trường**  | **Kiểu**           | **Mức**  | **Ý nghĩa**                                                                        |
|-------------|--------------------|----------|------------------------------------------------------------------------------------|
| id \*       | uuid, PK           | Nội bộ   | Mã                                                                                 |
| card_id     | uuid, FK trip_card | Riêng tư | Thẻ                                                                                |
| hold_id     | uuid, FK room_hold | Riêng tư | Hoặc phiếu                                                                         |
| side \*     | enum               | Nội bộ   | Hỏi đối tác, hoặc hỏi khách khi không có cọc chuyển khoản. Giá trị: partner, guest |
| round \*    | enum               | Nội bộ   | Trước 3 ngày, 18:00 hôm trước. Giá trị: three_days, evening_before                 |
| asked_at \* | timestamptz        | Nội bộ   | Lúc hỏi                                                                            |
| answer      | enum               | Riêng tư | Đối tác: còn chạy, còn phòng không. Khách: vẫn đi không. Giá trị: yes, no          |
| answered_at | timestamptz        | Nội bộ   | Lúc trả lời                                                                        |
| called_by   | uuid, FK staff     | Nội bộ   | Ai gọi khi quá 20:00                                                               |

### trip_event: mốc trong chuyến

| **Trường**     | **Kiểu**           | **Mức**  | **Ý nghĩa**                                                                                                                                                                       |
|----------------|--------------------|----------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id \*          | uuid, PK           | Nội bộ   | Mã, tạo trên máy để gửi bù không trùng                                                                                                                                            |
| card_id \*     | uuid, FK trip_card | Riêng tư | Thẻ                                                                                                                                                                               |
| kind \*        | enum               | Riêng tư | Kiểm tra xe, bắt đầu, tới điểm, nghỉ, báo sai xe, khách muốn dừng, kết thúc. Giá trị: safety_check, start, stop_reached, day_end, rest_reminder, wrong_vehicle, stop_request, end |
| by_account     | uuid, FK account   | Riêng tư | Ai bấm                                                                                                                                                                            |
| data           | jsonb              | Riêng tư | Chi tiết, ví dụ phanh, đèn, mũ, rượu bia                                                                                                                                          |
| happened_at \* | timestamptz        | Riêng tư | Giờ thật trên máy                                                                                                                                                                 |
| received_at \* | timestamptz        | Nội bộ   | Giờ máy chủ nhận, sau khi có sóng                                                                                                                                                 |

### extra_charge: khoản phát sinh khách đã đồng ý

**Ràng buộc:** Thuộc đúng một thẻ hoặc một phiếu.

| **Trường**     | **Kiểu**           | **Mức**  | **Ý nghĩa**                                                     |
|----------------|--------------------|----------|-----------------------------------------------------------------|
| id \*          | uuid, PK           | Nội bộ   | Mã                                                              |
| card_id        | uuid, FK trip_card | Riêng tư | Thẻ                                                             |
| hold_id        | uuid, FK room_hold | Riêng tư | Hoặc phiếu                                                      |
| description \* | varchar(200)       | Riêng tư | Thêm ngày, bữa tối, giặt đồ                                     |
| amount \*      | integer            | Riêng tư | Số đồng nguyên                                                  |
| status \*      | enum               | Riêng tư | Khách đồng ý rồi mới tính. Giá trị: proposed, accepted, refused |
| answered_at    | timestamptz        | Riêng tư | Lúc khách trả lời                                               |

### deposit: tiền cọc

**Ràng buộc:** Mỗi khoản cọc thuộc đúng một thẻ hoặc một phiếu. Số cọc lớn hơn 0. Cọc chuyển khoản phải có tài khoản nhận. Cọc tiền mặt chỉ được ghi nhận khi hai bên bấm khớp số, hoặc văn phòng đã kết luận.

| **Trường**          | **Kiểu**                     | **Mức**  | **Ý nghĩa**                                                                                                             |
|---------------------|------------------------------|----------|-------------------------------------------------------------------------------------------------------------------------|
| id \*               | uuid, PK                     | Nội bộ   | Mã                                                                                                                      |
| card_id             | uuid, FK trip_card, duy nhất | Riêng tư | Thẻ                                                                                                                     |
| hold_id             | uuid, FK room_hold, duy nhất | Riêng tư | Hoặc phiếu                                                                                                              |
| amount \*           | integer                      | Riêng tư | Tối đa 30% tổng tiền                                                                                                    |
| method \*           | enum                         | Riêng tư | Chuyển khoản trước, hoặc tiền mặt khi gặp. Giá trị: transfer, cash                                                      |
| transfer_note       | varchar(50)                  | Riêng tư | Nội dung chuyển khoản                                                                                                   |
| payout_id           | uuid, FK payout_account      | Nhạy cảm | Tài khoản đã kiểm tra. Dòng tài khoản bị khóa nên đổi sau vẫn đối chiếu được                                            |
| partner_amount      | integer                      | Riêng tư | Tiền mặt: số đối tác bấm đã nhận                                                                                        |
| guest_amount        | integer                      | Riêng tư | Tiền mặt: số khách bấm đã đưa                                                                                           |
| status \*           | enum                         | Riêng tư | Trạng thái, xem mục 9.4. Giá trị: waiting, proof_sent, checking, received, applied, expired, refund_due, refunded, kept |
| due_at \*           | timestamptz                  | Riêng tư | Chuyển khoản: 24 giờ, nhóm tối đa 48 giờ. Tiền mặt: giờ gặp                                                             |
| received_at         | timestamptz                  | Riêng tư | Đối tác xác nhận lúc nào                                                                                                |
| refund_amount       | integer                      | Riêng tư | Số phải hoàn                                                                                                            |
| refund_due_at       | timestamptz                  | Riêng tư | Hạn hoàn, trong ngày                                                                                                    |
| refund_confirmed_at | timestamptz                  | Riêng tư | Khách bấm đã nhận lại cọc                                                                                               |
| check_result        | enum                         | Nội bộ   | Kết luận của văn phòng. Giá trị: received, not_arrived, wrong_account, suspected_fake                                   |
| checked_by          | uuid, FK staff               | Nội bộ   | Ai kết luận                                                                                                             |

### deposit_proof: ảnh giao dịch

| **Trường**     | **Kiểu**         | **Mức**  | **Ý nghĩa**                                       |
|----------------|------------------|----------|---------------------------------------------------|
| id \*          | uuid, PK         | Nội bộ   | Mã                                                |
| deposit_id \*  | uuid, FK deposit | Nhạy cảm | Khoản cọc                                         |
| kind \*        | enum             | Nhạy cảm | Chuyển cọc hay hoàn cọc. Giá trị: deposit, refund |
| media_id \*    | uuid, FK media   | Nhạy cảm | Ảnh trong kho mã hóa                              |
| bank_reference | text             | Nhạy cảm | Mã giao dịch, mã hóa                              |
| sent_by \*     | uuid, FK account | Riêng tư | Ai gửi                                            |
| sent_at \*     | timestamptz      | Riêng tư | Lúc gửi                                           |

### final_payment: trả phần còn lại

**Ràng buộc:** Thuộc đúng một thẻ hoặc một phiếu.

| **Trường**     | **Kiểu**                     | **Mức**  | **Ý nghĩa**                                                                             |
|----------------|------------------------------|----------|-----------------------------------------------------------------------------------------|
| id \*          | uuid, PK                     | Nội bộ   | Mã                                                                                      |
| card_id        | uuid, FK trip_card, duy nhất | Riêng tư | Thẻ                                                                                     |
| hold_id        | uuid, FK room_hold, duy nhất | Riêng tư | Hoặc phiếu                                                                              |
| amount_due \*  | integer                      | Riêng tư | Tổng tiền, cộng phát sinh, trừ cọc                                                      |
| days_run       | smallint                     | Riêng tư | Số ngày đã chạy, khi dừng sớm                                                           |
| method         | enum                         | Riêng tư | Tiền mặt hoặc chuyển khoản. Giá trị: cash, transfer                                     |
| partner_amount | integer                      | Riêng tư | Số đối tác bấm đã nhận                                                                  |
| partner_at     | timestamptz                  | Riêng tư | Lúc đối tác bấm                                                                         |
| guest_amount   | integer                      | Riêng tư | Số khách bấm đã trả                                                                     |
| guest_at       | timestamptz                  | Riêng tư | Lúc khách bấm                                                                           |
| status \*      | enum                         | Riêng tư | Hai số khác nhau thì văn phòng nhận việc. Giá trị: waiting, matched, mismatch, resolved |
| resolved_by    | uuid, FK staff               | Nội bộ   | Ai xử lý                                                                                |

### location_point: vị trí trong chuyến

| **Trường**     | **Kiểu**           | **Mức**  | **Ý nghĩa**                                                       |
|----------------|--------------------|----------|-------------------------------------------------------------------|
| id \*          | bigint, PK         | Nội bộ   | Số thứ tự, chia bảng theo tháng để xóa nhanh                      |
| card_id \*     | uuid, FK trip_card | Nhạy cảm | Thẻ đang chạy                                                     |
| source \*      | enum               | Nhạy cảm | Máy của xế; máy khách chỉ khi khách đồng ý. Giá trị: rider, guest |
| location \*    | geography          | Nhạy cảm | Tọa độ, mã hóa ổ lưu                                              |
| accuracy_m     | smallint           | Nhạy cảm | Độ chính xác                                                      |
| captured_at \* | timestamptz        | Nhạy cảm | Giờ thật                                                          |
| received_at \* | timestamptz        | Nội bộ   | Giờ máy chủ nhận                                                  |

## 19.5. Trao đổi và xử lý

### conversation: cuộc trò chuyện

**Ràng buộc:** Mỗi chuyến một cuộc với mỗi đối tác.

| **Trường**     | **Kiểu**          | **Mức**  | **Ý nghĩa**     |
|----------------|-------------------|----------|-----------------|
| id \*          | uuid, PK          | Nội bộ   | Mã              |
| customer_id \* | uuid, FK customer | Riêng tư | Khách           |
| partner_id \*  | uuid, FK partner  | Riêng tư | Đối tác         |
| trip_id        | uuid, FK trip     | Riêng tư | Chuyến đang hỏi |
| blocked_by     | uuid, FK account  | Riêng tư | Ai chặn         |
| created_at \*  | timestamptz       | Nội bộ   | Lúc mở          |

### message: tin nhắn

| **Trường**            | **Kiểu**              | **Mức**  | **Ý nghĩa**                                                               |
|-----------------------|-----------------------|----------|---------------------------------------------------------------------------|
| id \*                 | uuid, PK              | Nội bộ   | Mã, tạo trên máy để gửi bù không trùng                                    |
| conversation_id \*    | uuid, FK conversation | Riêng tư | Cuộc trò chuyện                                                           |
| sender_id \*          | uuid, FK account      | Riêng tư | Người gửi                                                                 |
| kind \*               | enum                  | Riêng tư | Chữ, thoại, câu mẫu, tin hệ thống. Giá trị: text, voice, template, system |
| body                  | varchar(2000)         | Riêng tư | Bản gốc                                                                   |
| language              | varchar(10)           | Riêng tư | Ngôn ngữ gốc                                                              |
| media_id              | uuid, FK media        | Riêng tư | Tệp thoại hoặc ảnh                                                        |
| has_account_number \* | boolean               | Nội bộ   | Có số tài khoản thì cảnh báo khách                                        |
| has_phone_or_link \*  | boolean               | Nội bộ   | Che khi chưa xác nhận, quy tắc này chờ phỏng vấn                          |
| sent_at \*            | timestamptz           | Riêng tư | Lúc gửi                                                                   |
| read_at               | timestamptz           | Riêng tư | Lúc đọc                                                                   |

### message_translation: bản dịch tin nhắn

**Ràng buộc:** Mỗi ngôn ngữ một bản.

| **Trường**         | **Kiểu**             | **Mức**  | **Ý nghĩa**                                  |
|--------------------|----------------------|----------|----------------------------------------------|
| message_id \*      | uuid, PK, FK message | Riêng tư | Tin gốc                                      |
| language \*        | varchar(10), PK      | Riêng tư | Dịch sang                                    |
| body \*            | text                 | Riêng tư | Bản dịch                                     |
| number_mismatch \* | boolean              | Nội bộ   | Số tiền, ngày lệch bản gốc thì hiện cảnh báo |

### ai_usage: lượt dùng AI

| **Trường**        | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                        |
|-------------------|------------------|----------|--------------------------------------------------------------------|
| id \*             | uuid, PK         | Nội bộ   | Mã                                                                 |
| account_id        | uuid, FK account | Riêng tư | Ai dùng                                                            |
| purpose \*        | enum             | Nội bộ   | Gợi ý lộ trình, dịch, trả lời. Giá trị: route, translate, question |
| cost_vnd \*       | integer          | Nội bộ   | Chi phí, để chặn vượt hạn mức                                      |
| reported_wrong \* | boolean          | Nội bộ   | Khách báo sai                                                      |
| created_at \*     | timestamptz      | Nội bộ   | Lúc dùng. Không lưu giấy tờ, vị trí vào đây                        |

### review: đánh giá

**Ràng buộc:** Đánh giá đúng một nơi. Đánh giá quán phải gắn chuyến. Mỗi chuyến đánh giá một quán một lần. Gỡ phải có lý do.

| **Trường**     | **Kiểu**                     | **Mức**   | **Ý nghĩa**                                                       |
|----------------|------------------------------|-----------|-------------------------------------------------------------------|
| id \*          | uuid, PK                     | Nội bộ    | Mã                                                                |
| card_id        | uuid, FK trip_card, duy nhất | Nội bộ    | Đánh giá xế, ô tô                                                 |
| hold_id        | uuid, FK room_hold, duy nhất | Nội bộ    | Hoặc chỗ ở                                                        |
| trip_id        | uuid, FK trip                | Nội bộ    | Với quán: chuyến đã đi qua                                        |
| eatery_id      | uuid, FK eatery              | Nội bộ    | Quán được đánh giá                                                |
| body           | varchar(1000)                | Công khai | Lời đánh giá, kèm bản dịch khi hiện                               |
| language       | varchar(10)                  | Công khai | Ngôn ngữ gốc                                                      |
| reply          | varchar(1000)                | Công khai | Đối tác trả lời công khai một lần                                 |
| replied_at     | timestamptz                  | Công khai | Lúc trả lời                                                       |
| status \*      | enum                         | Nội bộ    | Đang hiện, bị báo cáo, đã gỡ. Giá trị: visible, reported, removed |
| removed_reason | varchar(500)                 | Nội bộ    | Bắt buộc khi gỡ                                                   |
| created_at \*  | timestamptz                  | Công khai | Lúc gửi, trong 14 ngày sau chuyến                                 |

### review_score: điểm từng mục của đánh giá

**Ràng buộc:** Mỗi mục một điểm. Điểm từ 1 tới 5.

| **Trường**   | **Kiểu**            | **Mức**   | **Ý nghĩa**                                                                                                                                                                               |
|--------------|---------------------|-----------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| review_id \* | uuid, PK, FK review | Nội bộ    | Đánh giá                                                                                                                                                                                  |
| criterion \* | enum, PK            | Công khai | Xế: lái an toàn, đúng giờ, thái độ, xe đúng mô tả. Chỗ ở: sạch, đúng ảnh, thái độ, đúng giá. Giá trị: safe_riding, punctual, attitude, vehicle_as_described, clean, as_photo, right_price |
| score \*     | smallint            | Công khai | Từ 1 tới 5                                                                                                                                                                                |

### guest_note: đối tác nhận xét khách, nội bộ

**Ràng buộc:** Thuộc đúng một thẻ hoặc một phiếu.

| **Trường**   | **Kiểu**           | **Mức**  | **Ý nghĩa**       |
|--------------|--------------------|----------|-------------------|
| id \*        | uuid, PK           | Nội bộ   | Mã                |
| card_id      | uuid, FK trip_card | Nội bộ   | Thẻ               |
| hold_id      | uuid, FK room_hold | Nội bộ   | Hoặc phiếu        |
| author_id \* | uuid, FK account   | Nội bộ   | Ai viết           |
| score \*     | smallint           | Nội bộ   | Điểm              |
| note         | varchar(500)       | Riêng tư | Chỉ văn phòng xem |

### content_report: báo cáo tin nhắn, đánh giá

**Ràng buộc:** Báo cáo đúng một nội dung.

| **Trường**     | **Kiểu**         | **Mức**  | **Ý nghĩa**                                                   |
|----------------|------------------|----------|---------------------------------------------------------------|
| id \*          | uuid, PK         | Nội bộ   | Mã                                                            |
| reporter_id \* | uuid, FK account | Riêng tư | Ai báo cáo                                                    |
| message_id     | uuid, FK message | Riêng tư | Tin nhắn                                                      |
| review_id      | uuid, FK review  | Nội bộ   | Hoặc đánh giá                                                 |
| reason \*      | varchar(500)     | Riêng tư | Lý do                                                         |
| status \*      | enum             | Nội bộ   | Giữ hoặc gỡ, hạn 2 ngày làm việc. Giá trị: new, kept, removed |
| handled_by     | uuid, FK account | Nội bộ   | Ai xử lý                                                      |

### complaint: khiếu nại

**Ràng buộc:** Gắn với một thẻ, một phiếu hoặc một chuyến. Người xem lại khác người đã kết luận. Khiếu nại quán phải có cả chuyến và quán.

| **Trường**        | **Kiểu**              | **Mức**  | **Ý nghĩa**                                                                                                       |
|-------------------|-----------------------|----------|-------------------------------------------------------------------------------------------------------------------|
| id \*             | uuid, PK              | Nội bộ   | Mã                                                                                                                |
| code \*           | varchar(12), duy nhất | Riêng tư | Mã hồ sơ khách theo dõi                                                                                           |
| type \*           | enum                  | Riêng tư | Loại vấn đề. Giá trị: wrong_price, not_as_photo, broke_appointment, deposit_not_refunded, attitude, safety, other |
| opened_by \*      | uuid, FK account      | Riêng tư | Người gửi                                                                                                         |
| card_id           | uuid, FK trip_card    | Riêng tư | Thẻ                                                                                                               |
| hold_id           | uuid, FK room_hold    | Riêng tư | Phiếu                                                                                                             |
| trip_id           | uuid, FK trip         | Riêng tư | Với quán ăn: chuyến                                                                                               |
| eatery_id         | uuid, FK eatery       | Riêng tư | Với quán ăn: quán nào                                                                                             |
| status \*         | enum                  | Riêng tư | Tiếp nhận, nghe hai bên, kết luận, đang xem lại, đóng. Giá trị: new, hearing, concluded, re_reviewing, closed     |
| due_at \*         | timestamptz           | Riêng tư | 3 ngày làm việc                                                                                                   |
| handler_id        | uuid, FK staff        | Nội bộ   | Người kết luận                                                                                                    |
| conclusion        | varchar(3000)         | Riêng tư | Kết luận kèm lý do                                                                                                |
| refund_amount     | integer               | Riêng tư | Cọc phải hoàn                                                                                                     |
| difference_amount | integer               | Riêng tư | Phần chênh phải trả                                                                                               |
| concluded_at      | timestamptz           | Riêng tư | Lúc kết luận                                                                                                      |
| appealed_at       | timestamptz           | Riêng tư | Khiếu nại lại trong 7 ngày                                                                                        |
| reviewer_id       | uuid, FK staff        | Nội bộ   | Người xem lại                                                                                                     |

### complaint_statement: ý kiến từng bên

| **Trường**          | **Kiểu**           | **Mức**  | **Ý nghĩa**                             |
|---------------------|--------------------|----------|-----------------------------------------|
| id \*               | uuid, PK           | Nội bộ   | Mã                                      |
| complaint_id \*     | uuid, FK complaint | Riêng tư | Hồ sơ                                   |
| account_id \*       | uuid, FK account   | Riêng tư | Ai trình bày                            |
| body                | varchar(3000)      | Riêng tư | Nội dung; trống khi không liên lạc được |
| contact_attempts \* | smallint           | Nội bộ   | Số lần liên hệ, sau 2 lần thì làm tiếp  |
| at \*               | timestamptz        | Riêng tư | Lúc nào                                 |

### violation: vi phạm của đối tác

**Ràng buộc:** Ngừng hợp tác phải có chủ dự án duyệt. Ghi đối tác hoặc ghi vụ, không ghi cả hai.

| **Trường**      | **Kiểu**           | **Mức** | **Ý nghĩa**                                                                             |
|-----------------|--------------------|---------|-----------------------------------------------------------------------------------------|
| id \*           | uuid, PK           | Nội bộ  | Mã                                                                                      |
| partner_id      | uuid, FK partner   | Nội bộ  | Đối tác, khi lỗi không qua khiếu nại                                                    |
| complaint_id    | uuid, FK complaint | Nội bộ  | Hoặc vụ khiếu nại; từ vụ đã biết đối tác                                                |
| kind \*         | enum               | Nội bộ  | Loại lỗi. Giá trị: late_cancel, no_show, double_booked, no_room, overcharge, serious    |
| occurrence \*   | smallint           | Nội bộ  | Lần thứ mấy trong 12 tháng gần nhất, hệ thống đếm lúc áp dụng và giữ làm căn cứ         |
| action \*       | enum               | Nội bộ  | Mức xử lý. Giá trị: warn, instant_off_30, hide_14, hide_30, propose_end, ended, removed |
| override_reason | varchar(500)       | Nội bộ  | Lý do khi chọn khác mức gợi ý                                                           |
| decided_by \*   | uuid, FK staff     | Nội bộ  | Ai áp dụng                                                                              |
| approved_by     | uuid, FK account   | Nội bộ  | Chủ dự án, khi ngừng hợp tác                                                            |
| decided_at \*   | timestamptz        | Nội bộ  | Lúc nào                                                                                 |

### absence_report: báo ốm, hỏng xe và bằng chứng

**Ràng buộc:** Gắn với một thẻ hoặc một phiếu. Không nhận bằng chứng thì phải ghi lý do. Đã kết luận phải có người và giờ.

| **Trường**      | **Kiểu**           | **Mức**  | **Ý nghĩa**                                                           |
|-----------------|--------------------|----------|-----------------------------------------------------------------------|
| id \*           | uuid, PK           | Nội bộ   | Mã                                                                    |
| card_id         | uuid, FK trip_card | Riêng tư | Thẻ bị ảnh hưởng                                                      |
| hold_id         | uuid, FK room_hold | Riêng tư | Hoặc phiếu                                                            |
| kind \*         | enum               | Riêng tư | Ốm, hỏng xe, mất điện hoặc ngập. Giá trị: sick, vehicle, outage       |
| first_media_id  | uuid, FK media     | Nhạy cảm | Ảnh, video lúc báo                                                    |
| called_at       | timestamptz        | Nội bộ   | Lúc gọi video với văn phòng, trong 30 phút                            |
| proof_media_id  | uuid, FK media     | Nhạy cảm | Hóa đơn sửa hoặc giấy khám                                            |
| proof_due_at \* | timestamptz        | Riêng tư | Hạn gửi bằng chứng, 3 ngày                                            |
| locked_until    | date               | Riêng tư | Khóa lịch tới ngày nào; hỏng xe thì trống tới khi gửi ảnh đã sửa      |
| status \*       | enum               | Riêng tư | Chờ, chấp nhận, không chấp nhận. Giá trị: waiting, accepted, rejected |
| reason          | varchar(500)       | Riêng tư | Bắt buộc khi không chấp nhận                                          |
| decided_by      | uuid, FK account   | Nội bộ   | Người kết luận                                                        |
| decided_at      | timestamptz        | Nội bộ   | Lúc kết luận                                                          |

### advance: khoản ứng trả cho khách

**Ràng buộc:** Không vượt 500.000đ mỗi vụ. Không tự duyệt khoản mình đề xuất. Chưa duyệt thì không chuyển. Tổng ứng trong 3 tháng không quá 10 triệu.

| **Trường**          | **Kiểu**                     | **Mức**  | **Ý nghĩa**                                                                    |
|---------------------|------------------------------|----------|--------------------------------------------------------------------------------|
| id \*               | uuid, PK                     | Nội bộ   | Mã                                                                             |
| complaint_id \*     | uuid, FK complaint, duy nhất | Nội bộ   | Mỗi vụ một khoản                                                               |
| debt \*             | integer                      | Riêng tư | Đối tác nợ khách bao nhiêu                                                     |
| amount \*           | integer                      | Riêng tư | Nền tảng ứng, tối đa 500.000đ                                                  |
| status \*           | enum                         | Nội bộ   | Tình trạng. Giá trị: proposed, approved, refused, transferred, recovered, lost |
| proposed_by \*      | uuid, FK account             | Nội bộ   | Văn phòng đề xuất                                                              |
| approved_by         | uuid, FK account             | Nội bộ   | Chủ dự án duyệt                                                                |
| receipt_id          | uuid, FK media               | Nhạy cảm | Chứng từ chuyển tiền                                                           |
| recovered_amount \* | integer                      | Nội bộ   | Đã đòi lại                                                                     |
| created_at \*       | timestamptz                  | Nội bộ   | Lúc đề xuất                                                                    |

### incident: sự cố, SOS

**Ràng buộc:** Đóng phải ghi lý do.

| **Trường**     | **Kiểu**              | **Mức**  | **Ý nghĩa**                                                                                |
|----------------|-----------------------|----------|--------------------------------------------------------------------------------------------|
| id \*          | uuid, PK              | Nội bộ   | Mã                                                                                         |
| code \*        | varchar(12), duy nhất | Riêng tư | Mã hồ sơ                                                                                   |
| card_id        | uuid, FK trip_card    | Riêng tư | Chuyến liên quan, có thể trống                                                             |
| province_id \* | uuid, FK province     | Nội bộ   | Tỉnh nơi xảy ra, có thể khác tỉnh của xế                                                   |
| opened_by      | uuid, FK account      | Riêng tư | Ai bấm; trống là hệ thống tự mở                                                            |
| source \*      | enum                  | Nội bộ   | Mở từ đâu. Giá trị: sos, not_started, late_no_contact, not_ended, stop_request, phone_call |
| level \*       | enum                  | Nội bộ   | Mức. Giá trị: red, yellow, green                                                           |
| status \*      | enum                  | Nội bộ   | Tình trạng. Giá trị: new, taken, handling, closed, false_alarm                             |
| location       | geography             | Nhạy cảm | Vị trí gửi về                                                                              |
| located_at     | timestamptz           | Nhạy cảm | Giờ của vị trí; cũ hơn 10 phút ghi rõ “Vị trí cũ”                                          |
| taken_by       | uuid, FK staff        | Nội bộ   | Ai nhận                                                                                    |
| taken_at       | timestamptz           | Nội bộ   | Lúc nhận                                                                                   |
| closed_reason  | varchar(500)          | Nội bộ   | Bắt buộc khi đóng                                                                          |
| legal_hold \*  | boolean               | Nội bộ   | Bật thì chat, vị trí liên quan không bị xóa                                                |
| created_at \*  | timestamptz           | Nội bộ   | Lúc mở                                                                                     |

### incident_alert: báo động tới từng người trực

| **Trường**     | **Kiểu**          | **Mức** | **Ý nghĩa**                                                                            |
|----------------|-------------------|---------|----------------------------------------------------------------------------------------|
| id \*          | uuid, PK          | Nội bộ  | Mã                                                                                     |
| incident_id \* | uuid, FK incident | Nội bộ  | Sự cố                                                                                  |
| account_id \*  | uuid, FK account  | Nội bộ  | Báo cho ai                                                                             |
| tier \*        | enum              | Nội bộ  | Trực chính; sau 2 phút dự phòng; sau 5 phút chủ dự án. Giá trị: primary, backup, owner |
| channel \*     | enum              | Nội bộ  | Cách báo. Giá trị: app, call, sms                                                      |
| sent_at \*     | timestamptz       | Nội bộ  | Lúc báo                                                                                |
| answered_at    | timestamptz       | Nội bộ  | Lúc bấm đã nhận                                                                        |

### incident_step: việc đã làm trong sự cố

**Ràng buộc:** Chỉ được thêm.

| **Trường**     | **Kiểu**          | **Mức**  | **Ý nghĩa**                                                                                            |
|----------------|-------------------|----------|--------------------------------------------------------------------------------------------------------|
| id \*          | uuid, PK          | Nội bộ   | Mã                                                                                                     |
| incident_id \* | uuid, FK incident | Nội bộ   | Sự cố                                                                                                  |
| account_id \*  | uuid, FK account  | Nội bộ   | Ai làm                                                                                                 |
| kind \*        | enum              | Nội bộ   | Cuộc gọi, quyết định, ghi chú, biên bản, báo cáo. Giá trị: call, decision, note, report_24h, report_7d |
| body \*        | varchar(1000)     | Riêng tư | Nội dung                                                                                               |
| at \*          | timestamptz       | Nội bộ   | Lúc nào                                                                                                |

### task: việc cần làm của văn phòng

| **Trường**     | **Kiểu**          | **Mức** | **Ý nghĩa**                            |
|----------------|-------------------|---------|----------------------------------------|
| id \*          | uuid, PK          | Nội bộ  | Mã                                     |
| province_id \* | uuid, FK province | Nội bộ  | Văn phòng tỉnh nào nhận việc           |
| kind \*        | varchar(50)       | Nội bộ  | Loại việc, 7 mức gấp ở màn hình V1     |
| priority \*    | smallint          | Nội bộ  | 1 là gấp nhất                          |
| entity \*      | varchar(60)       | Nội bộ  | Hồ sơ liên quan thuộc bảng nào         |
| entity_id \*   | uuid              | Nội bộ  | Mã hồ sơ                               |
| assignee_id    | uuid, FK staff    | Nội bộ  | Ai đã nhận                             |
| status \*      | enum              | Nội bộ  | Tình trạng. Giá trị: open, taken, done |
| due_at \*      | timestamptz       | Nội bộ  | Hạn; quá hạn thì báo chủ dự án         |
| handover_note  | varchar(1000)     | Nội bộ  | Ghi chú bàn giao ca                    |

### notification: thông báo đã gửi

| **Trường**    | **Kiểu**         | **Mức**  | **Ý nghĩa**                               |
|---------------|------------------|----------|-------------------------------------------|
| id \*         | uuid, PK         | Nội bộ   | Mã                                        |
| account_id \* | uuid, FK account | Riêng tư | Gửi cho ai                                |
| kind \*       | varchar(50)      | Nội bộ   | Loại                                      |
| channel \*    | enum             | Nội bộ   | Kênh. Giá trị: app, email, sms            |
| content \*    | varchar(500)     | Riêng tư | Nội dung, không chứa số tài khoản, vị trí |
| sent_at       | timestamptz      | Nội bộ   | Lúc gửi                                   |
| delivered_at  | timestamptz      | Nội bộ   | Lúc tới máy                               |
| read_at       | timestamptz      | Nội bộ   | Chưa đọc sau 2 giờ thì gửi SMS            |

### notification_setting: bật, tắt thông báo

**Ràng buộc:** Mỗi loại một dòng.

| **Trường**    | **Kiểu**             | **Mức**  | **Ý nghĩa**                                         |
|---------------|----------------------|----------|-----------------------------------------------------|
| account_id \* | uuid, PK, FK account | Riêng tư | Của ai                                              |
| kind \*       | varchar(50), PK      | Riêng tư | Loại; loại bắt buộc như SOS, cọc thì không tắt được |
| enabled \*    | boolean              | Riêng tư | Bật hay tắt                                         |

## 19.6. Tỉnh, địa điểm và cấu hình

### province: tỉnh

| **Trường**     | **Kiểu**              | **Mức**   | **Ý nghĩa**                                                                |
|----------------|-----------------------|-----------|----------------------------------------------------------------------------|
| id \*          | uuid, PK              | Nội bộ    | Mã                                                                         |
| code \*        | varchar(10), duy nhất | Công khai | Mã ngắn                                                                    |
| name \*        | varchar(60)           | Công khai | Tên                                                                        |
| status \*      | enum                  | Công khai | Sắp ra mắt, thử nghiệm, mở, tạm dừng. Giá trị: coming, trial, open, paused |
| cover_media_id | uuid, FK media        | Công khai | Ảnh bìa của tỉnh; hiện khi không có banner nào                             |

### province_text: giới thiệu tỉnh theo ngôn ngữ

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**     | **Kiểu**              | **Mức**   | **Ý nghĩa**   |
|----------------|-----------------------|-----------|---------------|
| province_id \* | uuid, PK, FK province | Công khai | Tỉnh          |
| language \*    | varchar(10), PK       | Công khai | Ngôn ngữ      |
| intro \*       | varchar(2000)         | Công khai | Giới thiệu    |
| season_note    | varchar(1000)         | Công khai | Mùa nên đi    |
| safety_note    | varchar(1000)         | Công khai | Lưu ý an toàn |

### province_rule: bộ quy tắc của tỉnh, giữ mọi lần đổi

**Ràng buộc:** Cọc không quá 30%.

| **Trường**               | **Kiểu**          | **Mức**   | **Ý nghĩa**                                               |
|--------------------------|-------------------|-----------|-----------------------------------------------------------|
| id \*                    | uuid, PK          | Nội bộ    | Mỗi lần đổi là một dòng mới                               |
| province_id \*           | uuid, FK province | Công khai | Tỉnh                                                      |
| max_deposit_percent \*   | smallint          | Công khai | Mức cọc tối đa, 30%                                       |
| deposit_hours \*         | smallint          | Công khai | Hạn chuyển cọc, 24 giờ                                    |
| group_deposit_hours \*   | smallint          | Công khai | Hạn cọc của nhóm, tối đa 48 giờ                           |
| rider_reply_minutes \*   | smallint          | Công khai | Hạn xế trả lời, 240 phút                                  |
| lodging_reply_minutes \* | smallint          | Công khai | Hạn chủ nhà trả lời, 120 phút                             |
| rider_urgent_hours \*    | smallint          | Công khai | Chuyến đi trong bao nhiêu giờ tới thì tính là gấp, 48 giờ |
| rider_urgent_minutes \*  | smallint          | Công khai | Hạn xế trả lời chuyến gấp, 60 phút                        |
| lodging_today_minutes \* | smallint          | Công khai | Hạn chủ nhà trả lời khi khách đến ở ngay hôm đó, 30 phút  |
| quiet_from \*            | time              | Công khai | Giờ bắt đầu ngừng tính hạn trả lời, 22:00                 |
| quiet_until \*           | time              | Công khai | Giờ tính tiếp hạn trả lời, 6:00                           |
| rider_cancel_hours \*    | smallint          | Công khai | Hủy xế trước mốc này thì hoàn đủ cọc, 48 giờ              |
| lodging_cancel_days \*   | smallint          | Công khai | Hủy phòng trước mốc này thì hoàn đủ cọc, 3 ngày           |
| max_ride_hours \*        | smallint          | Công khai | Số giờ chạy tối đa mỗi ngày, 8 giờ                        |
| peak_increase_percent \* | smallint          | Công khai | Mức tăng giá trần tối đa mùa cao điểm, 20%                |
| effective_from \*        | timestamptz       | Công khai | Chỉ áp dụng cho thẻ, phiếu gửi sau đó                     |
| approved_by \*           | uuid, FK account  | Nội bộ    | Chủ dự án duyệt                                           |

### price_cap: giá trần của xế

**Ràng buộc:** Không trùng mức giá.

| **Trường**      | **Kiểu**          | **Mức**   | **Ý nghĩa**                      |
|-----------------|-------------------|-----------|----------------------------------|
| id \*           | uuid, PK          | Nội bộ    | Mã                               |
| province_id \*  | uuid, FK province | Công khai | Tỉnh                             |
| vehicle_type \* | enum              | Công khai | Loại xe. Giá trị: motorbike, car |
| season \*       | enum              | Công khai | Mùa. Giá trị: normal, peak       |
| amount \*       | integer           | Công khai | Mỗi ngày, số đồng nguyên         |
| valid_from \*   | date              | Công khai | Áp dụng từ                       |
| approved_by \*  | uuid, FK account  | Nội bộ    | Chủ dự án duyệt                  |

### peak_season: mùa cao điểm

**Ràng buộc:** Ngày cuối sau ngày đầu.

| **Trường**     | **Kiểu**          | **Mức**   | **Ý nghĩa**                 |
|----------------|-------------------|-----------|-----------------------------|
| id \*          | uuid, PK          | Nội bộ    | Mã                          |
| province_id \* | uuid, FK province | Công khai | Tỉnh                        |
| name \*        | varchar(80)       | Công khai | Ví dụ mùa hoa tam giác mạch |
| starts_on \*   | date              | Công khai | Từ ngày                     |
| ends_on \*     | date              | Công khai | Tới ngày                    |

### required_document: giấy tờ phải nộp theo tỉnh

**Ràng buộc:** Mỗi loại giấy một dòng.

| **Trường**       | **Kiểu**              | **Mức**   | **Ý nghĩa**                                                |
|------------------|-----------------------|-----------|------------------------------------------------------------|
| province_id \*   | uuid, PK, FK province | Công khai | Tỉnh                                                       |
| partner_type \*  | enum, PK              | Công khai | Loại đối tác. Giá trị: rider, car_company, lodging, eatery |
| document_type \* | varchar(80), PK       | Công khai | Loại giấy                                                  |
| mandatory \*     | boolean               | Công khai | Thiếu thì không mở hoạt động được                          |

### document_issuer: cơ quan cấp giấy tờ ở từng tỉnh

**Ràng buộc:** Mỗi loại giấy một cơ quan cho mỗi tỉnh.

| **Trường**       | **Kiểu**              | **Mức**   | **Ý nghĩa** |
|------------------|-----------------------|-----------|-------------|
| province_id \*   | uuid, PK, FK province | Công khai | Tỉnh        |
| document_type \* | varchar(80), PK       | Công khai | Loại giấy   |
| issued_by \*     | varchar(150)          | Công khai | Cơ quan cấp |

### place: điểm dừng đã kiểm tra

**Ràng buộc:** Dừng tối đa 12 giờ.

| **Trường**      | **Kiểu**          | **Mức**   | **Ý nghĩa**                                                             |
|-----------------|-------------------|-----------|-------------------------------------------------------------------------|
| id \*           | uuid, PK          | Nội bộ    | Mã                                                                      |
| province_id \*  | uuid, FK province | Công khai | Tỉnh                                                                    |
| name \*         | varchar(100)      | Công khai | Tên gốc tiếng Việt                                                      |
| kind \*         | enum              | Công khai | Loại. Giá trị: viewpoint, market, village, museum, town, rest_stop      |
| location \*     | geography         | Công khai | Vị trí                                                                  |
| priority \*     | enum              | Công khai | Nên đi nhất, đáng ghé, nếu còn thời gian. Giá trị: must, worth, if_time |
| stay_minutes \* | smallint          | Công khai | Nên dừng bao lâu                                                        |
| checked_by \*   | uuid, FK staff    | Nội bộ    | AI chỉ dùng điểm đã có người kiểm tra                                   |
| checked_at \*   | date              | Công khai | Ngày kiểm tra                                                           |
| is_active \*    | boolean           | Nội bộ    | Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối      |

### place_text: tên và mô tả điểm dừng theo ngôn ngữ

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**  | **Kiểu**           | **Mức**   | **Ý nghĩa**           |
|-------------|--------------------|-----------|-----------------------|
| place_id \* | uuid, PK, FK place | Công khai | Điểm dừng             |
| language \* | varchar(10), PK    | Công khai | Ngôn ngữ              |
| name \*     | varchar(100)       | Công khai | Tên trong ngôn ngữ đó |
| description | varchar(2000)      | Công khai | Mô tả                 |

### support_point: y tế, công an, sửa xe, xăng, ATM

| **Trường**         | **Kiểu**          | **Mức**   | **Ý nghĩa**                                                        |
|--------------------|-------------------|-----------|--------------------------------------------------------------------|
| id \*              | uuid, PK          | Nội bộ    | Mã                                                                 |
| province_id \*     | uuid, FK province | Công khai | Tỉnh                                                               |
| name \*            | varchar(100)      | Công khai | Tên                                                                |
| kind \*            | enum              | Công khai | Loại. Giá trị: hospital, clinic, police, repair, fuel, atm         |
| phone              | varchar(16)       | Công khai | Số điện thoại                                                      |
| location \*        | geography         | Công khai | Vị trí                                                             |
| open_hours         | varchar(100)      | Công khai | Giờ mở cửa                                                         |
| night_emergency \* | boolean           | Công khai | Có cấp cứu đêm không                                               |
| last_called_at     | date              | Công khai | Ngày gọi thử, quá 3 tháng thì tạo việc                             |
| is_active \*       | boolean           | Nội bộ    | Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối |

### signal_gap: đoạn đường mất sóng

| **Trường**     | **Kiểu**          | **Mức** | **Ý nghĩa**                              |
|----------------|-------------------|---------|------------------------------------------|
| id \*          | uuid, PK          | Nội bộ  | Mã                                       |
| province_id \* | uuid, FK province | Nội bộ  | Tỉnh                                     |
| road \*        | varchar(200)      | Nội bộ  | Đoạn đường                               |
| area \*        | geography         | Nội bộ  | Vùng trên bản đồ, để không báo động nhầm |

### road_alert: cảnh báo đường, thời tiết

**Ràng buộc:** Giờ hết hạn sau giờ bắt đầu. Mức Dừng phải có người đọc lại bản dịch.

| **Trường**             | **Kiểu**          | **Mức**   | **Ý nghĩa**                                           |
|------------------------|-------------------|-----------|-------------------------------------------------------|
| id \*                  | uuid, PK          | Nội bộ    | Mã                                                    |
| province_id \*         | uuid, FK province | Công khai | Tỉnh                                                  |
| level \*               | enum              | Công khai | Thông tin, chú ý, dừng. Giá trị: info, caution, stop  |
| road \*                | varchar(200)      | Công khai | Đoạn đường hoặc xã                                    |
| area \*                | geography         | Công khai | Vùng, để tìm chuyến bị ảnh hưởng                      |
| body_vi \*             | varchar(1000)     | Công khai | Nội dung tiếng Việt                                   |
| body_en                | varchar(2000)     | Công khai | Bản dịch                                              |
| source \*              | varchar(500)      | Công khai | Nguồn, bắt buộc                                       |
| starts_at \*           | timestamptz       | Công khai | Từ lúc                                                |
| expires_at \*          | timestamptz       | Công khai | Hết hiệu lực, bắt buộc                                |
| status \*              | enum              | Công khai | Tình trạng. Giá trị: draft, active, outdated, removed |
| posted_by \*           | uuid, FK staff    | Nội bộ    | Ai đăng                                               |
| translation_checked_by | uuid, FK staff    | Nội bộ    | Ai đọc lại bản dịch                                   |

### road_report: tin đường do xế, khách báo

| **Trường**     | **Kiểu**            | **Mức**  | **Ý nghĩa**                                                 |
|----------------|---------------------|----------|-------------------------------------------------------------|
| id \*          | uuid, PK            | Nội bộ   | Mã                                                          |
| reporter_id \* | uuid, FK account    | Riêng tư | Ai báo                                                      |
| location \*    | geography           | Riêng tư | Vị trí                                                      |
| kind \*        | varchar(50)         | Riêng tư | Loại sự cố                                                  |
| media_id       | uuid, FK media      | Riêng tư | Ảnh                                                         |
| status \*      | enum                | Nội bộ   | Xác minh trong 30 phút. Giá trị: waiting, verified, refused |
| alert_id       | uuid, FK road_alert | Nội bộ   | Cảnh báo được tạo từ tin này                                |
| verified_by    | uuid, FK staff      | Nội bộ   | Ai xác minh                                                 |
| created_at \*  | timestamptz         | Nội bộ   | Lúc báo                                                     |

### banner: banner trên trang chủ và trang tỉnh

**Ràng buộc:** Ngày kết thúc không trước ngày bắt đầu.

| **Trường**     | **Kiểu**          | **Mức**   | **Ý nghĩa**                                                                                               |
|----------------|-------------------|-----------|-----------------------------------------------------------------------------------------------------------|
| id \*          | uuid, PK          | Nội bộ    | Mã                                                                                                        |
| province_id \* | uuid, FK province | Công khai | Banner nói về tỉnh nào                                                                                    |
| page \*        | enum              | Công khai | Hiện ở trang chủ hay trang của tỉnh. Giá trị: home, province                                              |
| media_id \*    | uuid, FK media    | Công khai | Ảnh                                                                                                       |
| link_to \*     | enum              | Công khai | Nút bấm dẫn tới: lên lộ trình, trang tỉnh, lễ hội, hoặc không có nút. Giá trị: plan, province, news, none |
| starts_on \*   | date              | Công khai | Hiện từ ngày                                                                                              |
| ends_on        | date              | Công khai | Tới hết ngày; trống là không hạn                                                                          |
| is_active \*   | boolean           | Nội bộ    | Đang bật                                                                                                  |
| sort \*        | smallint          | Nội bộ    | Thứ tự; mỗi trang hiện tối đa 3 banner đầu                                                                |
| updated_by \*  | uuid, FK account  | Nội bộ    | Ai sửa gần nhất                                                                                           |
| updated_at \*  | timestamptz       | Nội bộ    | Lúc sửa gần nhất                                                                                          |

### banner_text: câu trên banner theo ngôn ngữ

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**   | **Kiểu**            | **Mức**   | **Ý nghĩa**       |
|--------------|---------------------|-----------|-------------------|
| banner_id \* | uuid, PK, FK banner | Công khai | Banner            |
| language \*  | varchar(10), PK     | Công khai | Ngôn ngữ          |
| title \*     | varchar(60)         | Công khai | Câu hiện trên ảnh |

### article: bài viết cẩm nang

**Ràng buộc:** Bài đã đăng phải có lúc đăng.

| **Trường**        | **Kiểu**          | **Mức**   | **Ý nghĩa**                                                                                         |
|-------------------|-------------------|-----------|-----------------------------------------------------------------------------------------------------|
| id \*             | uuid, PK          | Nội bộ    | Mã                                                                                                  |
| province_id \*    | uuid, FK province | Công khai | Bài nói về tỉnh nào                                                                                 |
| cover_media_id \* | uuid, FK media    | Công khai | Ảnh bìa                                                                                             |
| status \*         | enum              | Công khai | Nháp, đang hiện, đã gỡ. Đủ tiếng Việt và tiếng Anh mới đăng được. Giá trị: draft, published, hidden |
| published_at      | timestamptz       | Công khai | Lúc đăng lần đầu                                                                                    |
| updated_by \*     | uuid, FK account  | Nội bộ    | Ai sửa gần nhất                                                                                     |
| updated_at \*     | timestamptz       | Nội bộ    | Lúc sửa gần nhất                                                                                    |

### article_text: nội dung bài viết theo ngôn ngữ

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**    | **Kiểu**             | **Mức**   | **Ý nghĩa** |
|---------------|----------------------|-----------|-------------|
| article_id \* | uuid, PK, FK article | Công khai | Bài viết    |
| language \*   | varchar(10), PK      | Công khai | Ngôn ngữ    |
| title \*      | varchar(120)         | Công khai | Tiêu đề     |
| body \*       | varchar(20000)       | Công khai | Nội dung    |

### article_place: điểm dừng được nhắc trong bài

**Ràng buộc:** Mỗi điểm gắn một lần trong một bài.

| **Trường**    | **Kiểu**             | **Mức**   | **Ý nghĩa** |
|---------------|----------------------|-----------|-------------|
| article_id \* | uuid, PK, FK article | Công khai | Bài viết    |
| place_id \*   | uuid, PK, FK place   | Công khai | Điểm dừng   |

### media_credit: người chụp và quyền dùng ảnh, video

**Ràng buộc:** Muốn dùng phải có người xác nhận.

| **Trường**   | **Kiểu**           | **Mức**   | **Ý nghĩa**                                                                                                                 |
|--------------|--------------------|-----------|-----------------------------------------------------------------------------------------------------------------------------|
| media_id \*  | uuid, PK, FK media | Nội bộ    | Ảnh, video do nền tảng tự đăng                                                                                              |
| creator \*   | varchar(100)       | Công khai | Người chụp, quay; hiện dưới ảnh                                                                                             |
| basis \*     | enum               | Nội bộ    | Tự chụp, được cho phép, giấy phép mở, chưa rõ. Chưa rõ thì khách không thấy. Giá trị: own, permitted, open_licence, unknown |
| note         | varchar(500)       | Nội bộ    | Loại giấy phép, nơi lưu lời cho phép                                                                                        |
| confirmed_by | uuid, FK account   | Nội bộ    | Ai xác nhận được dùng                                                                                                       |
| confirmed_at | timestamptz        | Nội bộ    | Lúc xác nhận                                                                                                                |

### travel_news: tin lễ hội, chợ phiên

| **Trường**     | **Kiểu**          | **Mức**   | **Ý nghĩa**  |
|----------------|-------------------|-----------|--------------|
| id \*          | uuid, PK          | Nội bộ    | Mã           |
| province_id \* | uuid, FK province | Công khai | Tỉnh         |
| source_url \*  | varchar(2000)     | Công khai | Link gốc     |
| expires_on \*  | date              | Công khai | Ngày hết hạn |
| posted_by \*   | uuid, FK account  | Nội bộ    | Ai đăng      |

### travel_news_text: nội dung tin theo ngôn ngữ

**Ràng buộc:** Mỗi ngôn ngữ một dòng.

| **Trường**  | **Kiểu**                 | **Mức**   | **Ý nghĩa**   |
|-------------|--------------------------|-----------|---------------|
| news_id \*  | uuid, PK, FK travel_news | Công khai | Tin           |
| language \* | varchar(10), PK          | Công khai | Ngôn ngữ      |
| content \*  | varchar(1000)            | Công khai | Nội dung ngắn |

### app_setting: hạn mức chung

| **Trường**     | **Kiểu**         | **Mức** | **Ý nghĩa**                                |
|----------------|------------------|---------|--------------------------------------------|
| key \*         | varchar(60), PK  | Nội bộ  | Ví dụ advance_total_cap, ai_monthly_budget |
| value \*       | jsonb            | Nội bộ  | Giá trị                                    |
| approved_by \* | uuid, FK account | Nội bộ  | Chủ dự án duyệt                            |
| changed_at \*  | timestamptz      | Nội bộ  | Lúc đổi                                    |

### daily_metric: số liệu tổng hợp theo ngày

**Ràng buộc:** Mỗi chỉ số một dòng mỗi ngày.

| **Trường**     | **Kiểu**          | **Mức** | **Ý nghĩa**                                                                                             |
|----------------|-------------------|---------|---------------------------------------------------------------------------------------------------------|
| id \*          | uuid, PK          | Nội bộ  | Mã                                                                                                      |
| day \*         | date              | Nội bộ  | Ngày                                                                                                    |
| province_id \* | uuid, FK province | Nội bộ  | Tỉnh                                                                                                    |
| partner_id     | uuid, FK partner  | Nội bộ  | Trống là số liệu cả tỉnh                                                                                |
| metric \*      | varchar(60)       | Nội bộ  | Lượt xem, số thẻ, tỷ lệ trả lời, thời gian thường trả lời trong 90 ngày, bỏ hẹn, thời gian phản hồi SOS |
| value \*       | numeric           | Nội bộ  | Giá trị. Không chứa tên khách                                                                           |
