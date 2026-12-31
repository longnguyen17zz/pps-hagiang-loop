#!/usr/bin/env bash
# Báo lỗi khi migration đã gộp bị sửa, xóa, đổi tên, hoặc hai migration trùng số.
# Dùng: bash infra/scripts/migration-cu.sh origin/develop
set -euo pipefail
base="$(git merge-base "$1" HEAD)"

changed="$(git diff --no-renames --name-status --diff-filter=a "$base" HEAD -- db/migrations)"
if [ -n "$changed" ]; then
  echo "Không được sửa migration đã gộp. Thêm file mới db/migrations/000N_ten.sql."
  echo "$changed"
  exit 1
fi

# Gộp cả danh sách ở nhánh gốc, để thấy số vừa bị việc khác lấy mất.
duplicate="$({ git ls-tree --name-only HEAD db/migrations/; git ls-tree --name-only "$1" db/migrations/; } | sort -u | sed 's|.*/||; s|_.*||' | sort | uniq -d)"
if [ -n "$duplicate" ]; then
  echo "Hai migration trùng số: $duplicate"
  exit 1
fi
echo "Migration cũ còn nguyên, không trùng số."
