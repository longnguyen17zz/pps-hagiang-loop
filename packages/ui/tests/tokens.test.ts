import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { cssVariables } from '../src/tokens/css.ts';
import { colors, logo, palette, type ColorName } from '../src/tokens/index.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

afterEach(() => {
  vi.doUnmock('../src/tokens/colors.ts');
  vi.doUnmock('react');
  vi.resetModules();
});

it('đổi một màu ở nguồn thì cả CSS của web và màu cho React Native đổi theo', async () => {
  // Chạy lại đúng mã nguồn, chỉ thay một màu trong bảng màu.
  const source = read('../src/tokens/colors.ts');
  const { ModuleKind, transpile } = (await import('typescript')).default;
  const changed = transpile(source.replace("button: '#1d5b48'", "button: '#abcdef'"), { module: ModuleKind.ESNext });
  expect(changed).toContain('#abcdef');
  vi.resetModules();
  vi.doMock('../src/tokens/colors.ts', () => import(`data:text/javascript,${encodeURIComponent(changed)}`));
  const native = await import('../src/tokens/index.ts');
  const web = await import('../src/tokens/css.ts');
  expect([native.colors.light.button, native.colors.dark.button]).toEqual(['#abcdef', '#abcdef']);
  expect(web.cssVariables('web').match(/--color-button:[^;]+/g)).toEqual(Array(3).fill('--color-button:#abcdef'));
});

it.each(['web', 'office'] as const)('kiểu của %s chỉ dùng biến có thật', (surface) => {
  const css = cssVariables(surface);
  const styles = read('../src/web/components.css') + (surface === 'office' ? read('../src/web/office.css') : '');
  for (const [, name] of styles.matchAll(/var\((--[\w-]+)\)/g)) expect(css, name).toContain(`${name}:`);
});

it('CSS văn phòng lấy số đo và nền tối của bản mẫu văn phòng', () => {
  const css = cssVariables('office');
  for (const line of ['--button-height:44px', '--button-radius:11px', '--card-radius:16px', '--input-height:46px']) expect(css, line).toContain(line);
  expect(css.match(/--color-background:[^;]+/g)).toEqual(['--color-background:#f6f7f4', '--color-background:#0f1513', '--color-background:#0f1513']);
  expect(cssVariables('web')).toContain('--color-background:#121916');
});

it('logo khớp file trong brand/', () => {
  const file = read('../../../brand/logo-toi-tren-nen-sang.svg');
  const { cx, cy, r } = logo.sun;
  expect(file).toContain(`viewBox="${logo.viewBox}"`);
  expect(file.toLowerCase()).toContain(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${colors.light.logoSun}"/>`);
  expect(file).toContain(`d="${logo.road}"`);
  expect(file.toLowerCase()).toContain(`fill="${colors.light.logo}"`);
});

function contrast(a: string, b: string) {
  const [light, dark] = [a, b].map((hex) => {
    const [r, g, bl] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  }).sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const TEXT_ON: [ColorName, ColorName[]][] = [
  ['ink', ['background', 'backgroundOffice', 'card', 'tint', 'tintApp']],
  ['muted', ['background', 'backgroundOffice', 'card', 'tint']],
  ['accent', ['background', 'backgroundOffice', 'card', 'tint', 'tintApp']],
  ['warning', ['background', 'card', 'warningBackground']],
  ['onButton', ['button', 'buttonHover', 'danger']],
  ['onButtonLight', ['buttonLight', 'buttonLightHover']],
  ['onBand', ['band']],
  ['onDangerBackground', ['dangerBackground']],
  ['logo', ['background', 'card']],
];
it.each(['light', 'dark'] as const)('độ tương phản chữ và nền từ 4,5:1 trở lên, %s', (mode) => {
  const low = TEXT_ON.flatMap(([text, grounds]) => grounds.map((ground) => ({ pair: `${text} / ${ground}`, ratio: contrast(colors[mode][text], colors[mode][ground]) })))
    .filter(({ ratio }) => ratio < 4.5);
  expect(low).toEqual([]);
  expect(Object.keys(colors[mode])).toEqual(Object.keys(palette));
});

it('tokens và khung ngôn ngữ chạy được khi không có DOM, không có React', async () => {
  vi.resetModules();
  vi.doMock('react', () => {
    throw new Error('không được dùng React ở đây');
  });
  expect(typeof document).toBe('undefined');
  await expect(import('../src/web/index.tsx')).rejects.toThrow();
  expect((await import('../src/tokens/index.ts')).appName).toBe('Rider Trip');
  expect((await import('../src/i18n/index.ts')).formatMoney(0)).toBe('0đ');
});
