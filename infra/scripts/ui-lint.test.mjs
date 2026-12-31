import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, it } from 'vitest';
import { languages } from '../../packages/contracts/src/values.ts';
import { LANGUAGE_CODES } from './ui-lint.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const eslint = new ESLint({ cwd: root });
const TIMEOUT = 60_000;

/** Lint đoạn code như thể nó nằm trong file đó, trả tên các luật của giao diện bị phạm. */
async function broken(/** @type {string} */ code, file = 'packages/ui/src/web/index.tsx') {
  const [result] = await eslint.lintText(code, { filePath: root + file });
  return (result?.messages ?? []).filter(({ ruleId }) => ruleId === null || ruleId.startsWith('ui/')).map(({ ruleId }) => ruleId);
}

it('màu: bắt mã màu viết thẳng trong code và trong CSS', async () => {
  for (const code of [
    'export const a = "#1d5b48";',
    'export const a = "1px solid #FFF";',
    'export const a = `0 1px ${1}px rgba(0, 0, 0, .4)`;',
    'export const a = { backgroundColor: "white" };',
    'export const A = () => <path fill="red" />;',
    'export const a = (ok: boolean) => ({ color: ok ? "white" : 1 });',
    'export const a = (ok: string) => ({ borderColor: ok || "red" });',
    'export const a = { border: "1px solid red" };',
    'export const a = { border: "1px solid #fff" };',
    'export const a = { boxShadow: "0 1px 2px black" };',
    'export const a = { "--x": "red" };',
    'export const a = "linear-gradient(to right, #fff, transparent)";',
    'export const a = `body{background:#fff}`;',
    ...['color:#fff', 'fill: #1d5b48', "<b style='color:#1d5b48'>x</b>", 'thin solid #fff', 'bg-[#1d5b48]', 'background-image:linear-gradient(#fff,#000)', 'mask-image: linear-gradient(#000, transparent)', 'filter: drop-shadow(0 0 2px #000)', 'border: 1px solid #fff'].map((text) => `export const a = ${JSON.stringify(text)};`),
  ]) expect(await broken(code), code).toEqual(['ui/no-raw-color']);
  for (const value of ['#fff', 'rgb(0 0 0)', '1px solid red', 'color-mix(in srgb, white, var(--color-ink))']) {
    expect(await broken(`a { border: ${value} }`, 'apps/web/app/trang.css'), value).toEqual(['ui/no-raw-css-color']);
  }
  for (const value of ['red', '#fff', '0 1px 2px black', 'rgb(0 0 0)']) {
    expect(await broken(`a { --x: ${value} }`, 'apps/web/app/trang.css'), value).toEqual(['ui/no-raw-css-color']);
  }
}, TIMEOUT);

it('màu: không bắt nhầm, và tokens được khai màu', async () => {
  /** Chữ có dấu trong các ví dụ này bị luật chữ bắt, ở đây chỉ xem luật màu. */
  const color = async (/** @type {string} */ code) => (await broken(code)).filter((rule) => rule !== 'ui/no-raw-text');
  expect(await color('export const a = { color: "transparent", b: "#chon-xe", c: "Mã #KN-0043", d: "var(--color-ink)", tone: "red" };')).toEqual([]);
  expect(await color('export const a = { a: "Phòng #101", b: "Đơn #1234 đã gửi", c: "Room #101", d: "Order: #1234", border: "1px solid transparent", background: "redwood", backgroundImage: "url(/red.png)" };')).toEqual([]);
  expect(await broken('a { --x: var(--color-red); --y: 12px; --z: "red" }', 'apps/web/app/trang.css')).toEqual([]);
  expect(await broken('a { color: var(--color-ink); background: none; border-color: currentColor; animation: redden 1s } #fff-abc {}', 'apps/web/app/trang.css')).toEqual([]);
  expect(await broken('export const a = "#1d5b48";', 'packages/ui/src/tokens/colors.ts')).toEqual([]);
}, TIMEOUT);

it('chữ: bắt chữ viết thẳng trong JSX', async () => {
  for (const jsx of [
    '<p>Chọn xế</p>',
    '<p>{"Chọn xế"}</p>',
    '<p>{ok ? <b /> : "Bận"}</p>',
    '<p>{ok && "Rảnh"}</p>',
    '<p>{`${ok} xế`}</p>',
    '<p>{ok + " xế"}</p>',
    '<input placeholder="Tên" />',
    '<img alt={ok ? "" : "Đèo"} />',
  ]) expect(await broken(`export const A = ({ ok }: { ok: string }) => ${jsx};`), jsx).toEqual(['ui/no-raw-text']);
}, TIMEOUT);

it('chữ: bắt cả trong object, prop và hộp thoại', async () => {
  for (const code of [
    'export const A = (P: React.FC<object>) => <P options={[{ value: 1, label: "Một người" }]} />;',
    'export const A = (P: React.FC<object>) => <P options={{ title: "Trang chủ" }} />;',
    'export const metadata = { title: "Rider" };',
    'export const a = (ok: string) => ({ message: ok ? `Còn ${ok}` : "" });',
    'export const A = ({ title = "Xế" }) => title;',
    'alert("Lỗi");',
    'window.alert("Lỗi");',
    'Alert.alert("Lỗi", t.retry);',
    'Alert.alert(t.error, "Thử lại");',
    'Alert.alert(t.error, t.retry, [{ text: "Đóng" }]);',
    ...['text', 'subtitle', 'description', 'message'].map((name) => `export const A = (P: React.FC<object>) => <P ${name}="Xế" />;`),
  ]) expect(await broken(code), code).toEqual(['ui/no-raw-text']);
}, TIMEOUT);

it('chữ: file ngôn ngữ là messages.ts hoặc nằm trong thư mục messages/, chỉ được miễn luật chữ', async () => {
  const code = 'export const vi = { title: "Chọn xế" };';
  expect(await broken(code, 'packages/ui/src/preview/messages.ts')).toEqual([]);
  expect(await broken(code)).toEqual(['ui/no-raw-text']);
  expect(await broken('export const en = { color: "Red", filter: "Filter by white bikes" };', 'packages/ui/src/preview/messages.ts')).toEqual([]);
  expect(await broken('export const en = { a: "#1d5b48" };', 'packages/ui/src/preview/messages.ts')).toEqual(['ui/no-raw-color']);
  /** @type {(file: string) => Promise<unknown[]>} */
  const levels = async (file) => ['ui/no-raw-text', 'ui/no-raw-color'].map((name) => /** @type {any} */ (eslint.calculateConfigForFile(root + file)).then((/** @type {any} */ config) => config.rules[name][0]))
    .reduce(async (all, one) => [...await all, await one], /** @type {Promise<unknown[]>} */ (Promise.resolve([])));
  for (const file of ['apps/web/app/messages.ts', 'apps/guest-app/src/messages/vi.ts']) expect(await levels(file), file).toEqual([0, 2]);
  // Màn chat trùng tên với file ngôn ngữ vẫn bị kiểm chữ.
  for (const file of ['apps/web/app/messages/page.tsx', 'apps/guest-app/app/messages.tsx']) expect(await levels(file), file).toEqual([2, 2]);
}, TIMEOUT);

it('chữ: không bắt nhầm', async () => {
  for (const jsx of [
    '<p>{t.choose}</p>',
    '<p>{t.a} · {t.b}</p>',
    '<img alt="" className="anh" />',
    '<Image alt={t.a} placeholder="blur" />',
    '<p className={t.a ? "co" : "khong"}>{t.a === "moi" ? t.a : t.b}</p>',
  ]) expect(await broken(`export const A = ({ t }: { t: Record<string, string> }) => ${jsx};`), jsx).toEqual([]);
  expect(await broken('export const a = { title: t.home, label: "", text: { size: 16 }, value: "chon-xe" };')).toEqual([]);
}, TIMEOUT);

it('chữ: ngoài file ngôn ngữ, chuỗi có dấu tiếng Việt ở đâu cũng bị bắt', async () => {
  for (const code of [
    'export const A = (P: React.FC<object>) => <P emptyText="Chưa có" />;',
    'export const A = (P: React.FC<object>) => <P options={{ headerTitle: "Lịch" }} />;',
    'toast("Đã lưu");',
    'toast(`Còn ${count} xế`);',
    'showError("Lỗi");',
    'toast("ĐI");',
    'export const days = ["Thứ 2"];',
    `toast(${JSON.stringify('Đã lưu'.normalize('NFD'))});`,
  ]) expect(new Set(await broken(code)), code).toEqual(new Set(['ui/no-raw-text']));
  for (const code of [
    'throw new Error("Thiếu ngày");',
    'export const fail = (day: string) => Promise.reject(new RangeError(`Ngày sai: ${day}`));',
    'console.log(ok ? "Đã ghi" : "Chưa ghi");',
    'export const a = /[àáảãạ]/; // Chữ có dấu',
    'export const a = ["Zürich", "chon-xe"];',
    'export const css = `/* Chỉ cho bản in */ a{margin:0}`;',
  ]) expect(await broken(code), code).toEqual([]);
  expect(await broken('export const a = "Thứ 2";', 'packages/ui/src/i18n/index.ts')).toEqual([]);
  expect(await broken('export const a = "Đèo";', 'packages/ui/src/tokens/index.ts')).toEqual([]);
}, TIMEOUT);

it('chữ: câu báo lỗi nói rõ tên file phải đưa chữ vào', async () => {
  const [result] = await eslint.lintText('toast("Đã lưu");', { filePath: `${root}packages/ui/src/web/index.tsx` });
  const message = result?.messages.find(({ ruleId }) => ruleId === 'ui/no-raw-text')?.message;
  expect(message).toContain('messages.ts');
  expect(message).toContain('messages/');
}, TIMEOUT);

it('ngôn ngữ: bắt rẽ nhánh theo từng ngôn ngữ, kể cả ngôn ngữ sắp mở', async () => {
  expect(LANGUAGE_CODES).toEqual(expect.arrayContaining([...languages, 'zh', 'ko', 'ru', 'fr', 'de']));
  for (const code of [
    ...LANGUAGE_CODES.map((language) => `export const a = language === "${language}";`),
    'export const a = "en" != language;',
    ...['zh-Hant', 'en_US', 'en-us'].map((language) => `export const a = language === "${language}";`),
    'export const a = language === ("en" as Language);',
    'switch (language) { case "en": }',
    'export const a = ["vi"].includes(language);',
    'export const a = (["vi", "en"] as string[]).indexOf(language) >= 0;',
    'export const a = language.startsWith("en");',
    'export const a = language?.startsWith("en-");',
  ]) expect(await broken(code), code).toEqual(['ui/no-language-branch']);
}, TIMEOUT);

it('ngôn ngữ: không bắt nhầm', async () => {
  for (const code of [
    'export const a = languages.filter((other) => other !== language);',
    'export const a = languages.includes(language);',
    'export const a = { vi: 1, en: 2 }[language];',
    'export const a = (["vi"] as const).map((language) => messages(language));',
    'export const a = messages("vi");',
    'export const a = status === "end" || status === "en-dash" || status === "VI";',
    'switch (status) { case "open": }',
    'export const a = path.startsWith("/en");',
  ]) expect(await broken(code), code).toEqual([]);
}, TIMEOUT);

it('mọi app có giao diện đều bị kiểm, kể cả app chưa có; apps/api thì không', async () => {
  /** @type {(file: string) => Promise<string[]>} */
  const rules = async (file) => Object.keys((await eslint.calculateConfigForFile(root + file))?.rules ?? {}).filter((name) => name.startsWith('ui/')).sort();
  for (const folder of ['apps/web/app', 'apps/office', 'apps/guest-app/src', 'apps/partner-app/src', 'packages/mobile-ui/src']) {
    expect(await rules(`${folder}/a.tsx`), folder).toEqual(['ui/no-language-branch', 'ui/no-raw-color', 'ui/no-raw-text']);
  }
  expect(await rules('apps/api/src/app.ts')).toEqual([]);
}, TIMEOUT);
