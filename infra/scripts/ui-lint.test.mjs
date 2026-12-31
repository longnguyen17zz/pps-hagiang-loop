import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, it } from 'vitest';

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
    ...['color:#fff', 'fill: #1d5b48', "<b style='color:#1d5b48'>x</b>", 'thin solid #fff', 'bg-[#1d5b48]', 'border: 1px solid #fff'].map((text) => `export const a = ${JSON.stringify(text)};`),
  ]) expect(await broken(code), code).toEqual(['ui/no-raw-color']);
  for (const value of ['#fff', 'rgb(0 0 0)', '1px solid red', 'color-mix(in srgb, white, var(--color-ink))']) {
    expect(await broken(`a { border: ${value} }`, 'apps/web/app/trang.css'), value).toEqual(['ui/no-raw-css-color']);
  }
  for (const value of ['red', '#fff', '0 1px 2px black', 'rgb(0 0 0)']) {
    expect(await broken(`a { --x: ${value} }`, 'apps/web/app/trang.css'), value).toEqual(['ui/no-raw-css-color']);
  }
}, TIMEOUT);

it('màu: không bắt nhầm, và tokens được khai màu', async () => {
  expect(await broken('export const a = { color: "transparent", b: "#chon-xe", c: "Mã #KN-0043", d: "var(--color-ink)", tone: "red" };')).toEqual([]);
  expect(await broken('export const a = { a: "Phòng #101", b: "Đơn #1234 đã gửi", c: "Room #101", d: "Order: #1234", border: "1px solid transparent", background: "redwood", backgroundImage: "url(/red.png)" };')).toEqual([]);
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
}, TIMEOUT);

it('chữ: không bắt nhầm', async () => {
  for (const jsx of [
    '<p>{t.choose}</p>',
    '<p>{t.a} · {t.b}</p>',
    '<img alt="" className="anh" />',
    '<Image alt={t.a} placeholder="blur" />',
    '<p className={t.a ? "co" : "khong"}>{t.a === "vi" ? t.a : t.b}</p>',
  ]) expect(await broken(`export const A = ({ t }: { t: Record<string, string> }) => ${jsx};`), jsx).toEqual([]);
  expect(await broken('export const a = { title: t.home, label: "", text: { size: 16 }, value: "chon-xe" }; run("Lỗi");')).toEqual([]);
}, TIMEOUT);

it('mọi app có giao diện đều bị kiểm, kể cả app chưa có; apps/api thì không', async () => {
  /** @type {(file: string) => Promise<string[]>} */
  const rules = async (file) => Object.keys((await eslint.calculateConfigForFile(root + file))?.rules ?? {}).filter((name) => name.startsWith('ui/'));
  for (const folder of ['apps/web/app', 'apps/office', 'apps/guest-app/src', 'apps/partner-app/src', 'packages/mobile-ui/src']) {
    expect(await rules(`${folder}/a.tsx`), folder).toEqual(['ui/no-raw-color', 'ui/no-raw-text']);
  }
  expect(await rules('apps/api/src/app.ts')).toEqual([]);
}, TIMEOUT);
