@AGENTS.md

## Riêng cho Claude Code

- Phiên chính là người điều phối: đọc `docs/PLAN.md`, giao việc cho subagent trong `.claude/agents/`, gom kết quả, báo chủ dự án. Phiên chính không tự viết tính năng lớn.
- Khi giao việc, luôn ghi: mã việc, file BA cần đọc, thư mục được sửa, mã BR và TC phải đạt.
- Tối đa 3 subagent viết code cùng lúc, mỗi subagent một thư mục khác nhau.
- Người viết code không tự nghiệm thu. `kiem-thu` chạy kiểm thử, `soat-loi` đọc lại.
