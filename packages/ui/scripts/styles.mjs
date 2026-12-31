// Ghi dist/styles.css (web khách) và dist/styles-office.css (web văn phòng): phông, biến sinh từ tokens, kiểu của các thành phần.
// `pnpm build` chạy một lần. Thêm --watch (`pnpm dev`) thì sửa tokens hay file .css là ghi lại ngay.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cssVariables } from '../src/tokens/css.ts';
import { font } from '../src/tokens/index.ts';

const at = (path) => new URL(`../${path}`, import.meta.url);
const fonts = Object.values(font.weight).map((weight) => `@import "@fontsource/be-vietnam-pro/${weight}.css";\n`).join('');
const components = readFileSync(at('src/web/components.css'), 'utf8');

mkdirSync(at('dist'), { recursive: true });
writeFileSync(at('dist/styles.css'), `${fonts}${cssVariables('web')}\n${components}`);
writeFileSync(at('dist/styles-office.css'), `${fonts}${cssVariables('office')}\n${components}\n${readFileSync(at('src/web/office.css'), 'utf8')}`);

if (process.argv.includes('--watch')) {
  let timer;
  // Mở tiến trình mới mỗi lần, vì Node giữ bản tokens đã nạp.
  const again = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url)], { stdio: 'inherit' })
        .on('exit', (code) => console.log(code === 0 ? 'Đã ghi lại styles.css, styles-office.css' : 'Chưa ghi được styles.css, xem lỗi ở trên'));
    }, 100);
  };
  for (const folder of ['src/tokens', 'src/web']) watch(at(folder), again);
}
