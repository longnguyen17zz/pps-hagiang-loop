import { colors, font, office, web, type Colors } from './index.ts';

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

type Sizes = { readonly [name: string]: number | Sizes };

const UNIT: Record<string, string> = { lineHeight: '', letterSpacing: 'em' };

/** { button: { paddingX: 24 } } thành "--button-padding-x:24px". */
const sizes = (group: Sizes, prefix = '-'): string[] => Object.entries(group).flatMap(([name, value]) => {
  const path = `${prefix}-${kebab(name)}`;
  return typeof value === 'number' ? [`${path}:${value}${UNIT[name] ?? 'px'}`] : sizes(value, path);
});

const scheme = (mode: 'light' | 'dark', values: Colors) =>
  [`color-scheme:${mode}`, ...Object.entries(values).map(([name, value]) => `--color-${kebab(name)}:${value}`)].join(';');

/** Biến CSS cho một web. Không dùng light-dark() vì iPhone trước iOS 17.5 chưa hiểu, sẽ mất hết màu. */
export function cssVariables(surface: 'web' | 'office'): string {
  const [light, dark] = [colors.light, colors.dark].map((values) => surface === 'web' ? values : { ...values, background: values.backgroundOffice }) as [Colors, Colors];
  return [
    `:root{${[
      `--font-family:"${font.family}",system-ui,sans-serif`,
      ...Object.entries(font.weight).map(([name, value]) => `--font-${name}:${value}`),
      ...sizes(surface === 'web' ? web : office),
    ].join(';')}}`,
    `:root,[data-theme=light]{${scheme('light', light)}}`,
    `@media(prefers-color-scheme:dark){:root:not([data-theme]){${scheme('dark', dark)}}}`,
    `[data-theme=dark]{${scheme('dark', dark)}}`,
  ].join('\n');
}
