/** Nguồn duy nhất của mọi màu. Hai giá trị là [nền sáng, nền tối]; một giá trị là dùng chung cho cả hai. */
export const palette = {
  background: ['#f6f7f4', '#121916'],
  /** Web văn phòng: chỉ khác ở nền tối. */
  backgroundOffice: ['#f6f7f4', '#0f1513'],
  /** Phần nằm ngoài khung điện thoại trong bản mẫu của hai app. Nền màn hình app là `background`. */
  phoneSurround: ['#e4e8e3', '#0f1513'],
  mapBackground: ['#e3e9e1', '#1e2925'],
  card: ['#ffffff', '#1c2522'],
  line: ['#dfe4df', '#34403b'],
  ink: ['#18211e', '#eef2ee'],
  muted: ['#59655f', '#a9b5ae'],

  /** Xanh dùng cho chữ, viền đang chọn, khung khi dùng bàn phím. */
  accent: ['#1d5b48', '#92d3bb'],
  tint: ['#e6f0eb', '#20392f'],
  /** Nền nhạt thứ hai, chỉ hai app dùng. */
  tintApp: ['#f0f3ef', '#24302b'],

  /** Dải xanh đậm: thanh đầu web văn phòng, phần chọn ngày của web khách. */
  band: '#143f33',
  onBand: '#ffffff',

  button: '#1d5b48',
  buttonHover: '#164a3a',
  onButton: '#ffffff',
  /** Nút sáng đặt trên ảnh, trên nền xanh đậm. */
  buttonLight: '#ffffff',
  buttonLightHover: '#e6f0eb',
  onButtonLight: '#18211e',

  warning: ['#734600', '#f5c97f'],
  warningBackground: ['#fbf0d9', '#3a2d14'],
  /** Đỏ chỉ dành cho khẩn cấp (BA 12.1). */
  danger: '#c22b26',
  dangerBackground: ['#fdeeee', '#3a1c1b'],
  onDangerBackground: ['#8f1b17', '#ffb4b0'],

  logo: ['#0b3f3c', '#ffffff'],
  logoSun: '#ffc021',
} as const satisfies Record<string, string | readonly [light: string, dark: string]>;

export type ColorName = keyof typeof palette;
export type Colors = Record<ColorName, string>;

const pick = (mode: 0 | 1) => Object.fromEntries(
  Object.entries(palette).map(([name, color]) => [name, typeof color === 'string' ? color : color[mode]]),
) as Colors;

/** React Native lấy `colors[useColorScheme() ?? 'light']`. */
export const colors = { light: pick(0), dark: pick(1) };
