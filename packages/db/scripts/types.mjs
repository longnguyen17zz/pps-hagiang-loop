// Sinh src/schema.ts từ cơ sở dữ liệu dev đang chạy. Chạy ở gốc: pnpm db:reset rồi pnpm db:types.
// Ba lựa chọn bên dưới phải khớp cách đổi kiểu trong src/types.ts: đổi một bên thì đổi cả hai.
import { fileURLToPath } from 'node:url';
import { Cli } from 'kysely-codegen';
import '../../../infra/scripts/docker.mjs'; // Đọc .env ở gốc, nếu có.

await new Cli().generate({
  url: process.env.DATABASE_URL || 'postgres://rider:rider_dev@127.0.0.1:5442/rider_trip',
  dialect: 'postgres',
  outFile: fileURLToPath(new URL('../src/schema.ts', import.meta.url)),
  // Bảng và khung xem của PostGIS, không phải của dự án.
  excludePattern: '(spatial_ref_sys|geometry_columns|geography_columns)',
  typeMapping: { int8: 'number' },
  numericParser: 'number',
  dateParser: 'string',
});
