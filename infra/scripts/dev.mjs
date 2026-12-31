// Mở PostgreSQL và Redis. `pnpm dev` chạy file này trước, rồi chạy lệnh dev của từng app.
import { existsSync, readdirSync } from 'node:fs';
import { compose, dockerEndpoint, root } from './docker.mjs';

dockerEndpoint();
compose(['up', '-d', '--wait']);
compose(['ps']);

const apps = existsSync(`${root}apps`)
  ? readdirSync(`${root}apps`).filter((name) => existsSync(`${root}apps/${name}/package.json`))
  : [];
console.log(
  apps.length > 0
    ? `\nPostgreSQL và Redis đã chạy. Đang mở: ${apps.join(', ')}.`
    : '\nPostgreSQL và Redis đã chạy. Chưa có app nào trong apps/, nên chưa có gì để mở trên trình duyệt.',
);
