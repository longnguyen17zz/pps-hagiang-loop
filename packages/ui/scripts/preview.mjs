// Ghi hai file HTML, web khách và web văn phòng, xem được mọi thành phần, không cần mạng. Chạy ở gốc: pnpm ui:preview.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Preview } from '../dist/preview/page.js';
import { appName } from '../dist/tokens/index.js';

const require = createRequire(import.meta.url);
/** Nhúng luôn phông vào CSS để file mở được khi không có mạng. */
const styles = (name) => readFileSync(new URL(`../dist/${name}`, import.meta.url), 'utf8')
  .replace(/@import "(.+?)";/g, (_, source) => {
    const file = require.resolve(source);
    return readFileSync(file, 'utf8')
      .replace(/, url\([^)]*\.woff\) format\('woff'\)/g, '')
      .replace(/url\((.+?\.woff2)\)/g, (__, font) => `url(data:font/woff2;base64,${readFileSync(join(dirname(file), font)).toString('base64')})`);
  });

const page = `
main{max-width:var(--page-width);margin:0 auto;padding:var(--space-page-phone)}
/* Đổi ngôn ngữ bằng địa chỉ #vi, #en... để khỏi cần JavaScript. Chưa chọn thì hiện bản đầu, là tiếng Việt. */
main:not(:first-of-type),body:has(main:target) main:not(:target){display:none}
main:target{display:block}
header{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;margin-bottom:24px}
header p{grid-column:1/-1}
.doi{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:24px}
.xem{background:var(--color-background);color:var(--color-ink);border:1px solid var(--color-line);border-radius:var(--card-radius);padding:20px;display:grid;gap:18px;align-content:start}
.xem>h2{margin-top:18px}
.hang{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.anh{background:var(--color-band);padding:20px;border-radius:var(--card-radius);gap:24px}
.mau{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:10px;font-size:var(--text-small-size)}
.mau li{display:flex;gap:10px;align-items:center;overflow-wrap:anywhere}
.mau i{flex:none;width:36px;height:36px;border-radius:8px;border:1px solid var(--color-line)}`;

for (const [surface, css, name] of [['web', 'styles.css', 'xem-thu.html'], ['office', 'styles-office.css', 'xem-thu-van-phong.html']]) {
  const out = fileURLToPath(new URL(`../dist/${name}`, import.meta.url));
  writeFileSync(out, `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${appName}</title><style>${styles(css)}${page}</style></head>
<body>${renderToStaticMarkup(createElement(Preview, { surface }))}</body></html>
`);
  console.log(`Mở file này bằng trình duyệt: ${out}`);
}
