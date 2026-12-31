export * from './colors.ts';

/** Tên tạm, chủ dự án chốt sau. Chỉ sửa ở đây. */
export const appName = 'Rider Trip';

/** Hình vẽ của brand/logo-toi-tren-nen-sang.svg. Màu lấy từ `logo` và `logoSun`. */
export const logo = {
  viewBox: '19 10 172 198',
  sun: { cx: 112, cy: 66, r: 54 },
  road: 'M67.1 95.3L67.5 98.4L68.4 101.4L69.6 104.3L71.2 106.8L73.2 109.3L75.4 111.6L80.3 115.6L85.7 118.9L91.5 121.9L100.8 126.0L123.1 135.1L125.8 136.5L128.2 138.4L129.8 140.2L130.9 141.8L131.8 143.6L132.5 146.0L132.9 148.4L132.9 150.4L132.5 152.8L131.7 155.1L130.3 157.7L128.4 160.0L126.1 161.8L123.0 163.4L94.0 169.8L82.2 172.9L71.6 176.2L65.9 178.2L60.0 180.6L54.5 183.0L46.8 186.9L41.6 189.9L36.3 193.4L29.2 198.6L24.5 202.6L21.0 206.0L158.1 206.0L163.2 202.6L170.3 197.1L174.4 193.3L178.2 189.2L181.2 185.4L183.8 181.1L186.8 174.5L188.1 170.1L188.6 167.5L189.2 163.1L189.2 158.0L188.3 151.0L186.9 146.1L186.0 143.7L183.8 139.5L181.2 135.4L178.2 131.6L175.4 128.6L171.2 125.0L168.0 122.7L164.8 120.6L160.2 118.2L153.4 115.3L146.0 112.8L138.4 110.8L127.4 108.6L104.1 104.7L98.4 103.4L93.8 102.2L91.1 101.1L88.3 99.2L86.2 97.0L84.4 94.1L83.4 90.8L83.1 87.4L83.5 84.0L84.2 82.2L85.0 80.4L86.4 78.4L88.1 76.6L100.9 66.5L104.4 63.2L107.7 59.6L110.6 55.4L113.1 50.3L114.5 46.2L114.3 45.0L113.6 44.1L112.8 43.6L111.9 43.5L111.0 43.7L110.2 44.3L109.7 44.9L107.8 49.3L105.9 52.2L103.3 55.3L100.1 58.1L95.2 61.6L85.2 67.2L81.3 69.6L77.6 72.3L74.2 75.5L71.1 79.8L69.6 82.7L68.7 84.8L67.5 89.1L67.1 91.9L67.1 95.3Z',
} as const;

export const font = {
  family: 'Be Vietnam Pro',
  weight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
} as const;

// Ba bảng dưới đây ghi đúng số đo của từng bản mẫu, nên không gộp chung. Đơn vị: điểm ảnh.
// lineHeight tính theo lần cỡ chữ, letterSpacing tính theo em; React Native phải nhân với cỡ chữ.

/** Web khách. */
export const web = {
  text: {
    h1: { size: 46, sizePhone: 32, lineHeight: 1.12, letterSpacing: -0.025 },
    h2: { size: 30, lineHeight: 1.12, letterSpacing: -0.025 },
    h3: { size: 18, lineHeight: 1.3 },
    body: { size: 16, lineHeight: 1.55 },
    small: { size: 14 },
  },
  space: { page: 28, pagePhone: 16, section: 72, sectionPhone: 52, column: 32, stack: 18 },
  page: { width: 1240 },
  button: { height: 52, radius: 14, paddingY: 10, paddingX: 24 },
  buttonSmall: { size: 15, height: 44, radius: 12, paddingY: 6, paddingX: 16, border: 1.5 },
  buttonPlain: { size: 15, height: 44, radius: 12, paddingX: 10 },
  choice: { height: 48, radius: 12, gap: 6, border: 1.5 },
  input: { height: 48, radius: 12, paddingY: 8, paddingX: 12, border: 1.5 },
  checkbox: { size: 22, height: 44, gap: 10 },
  card: { radius: 18, padding: 20, gap: 12, border: 1 },
  tag: { size: 14, radius: 9, paddingY: 4, paddingX: 10 },
  notice: { size: 15, radius: 14, paddingY: 14, paddingX: 16 },
  logo: { height: 40, gap: 10, size: 20, letterSpacing: -0.03 },
} as const;

/** Web văn phòng. */
export const office = {
  text: {
    h1: { size: 30, sizePhone: 30, lineHeight: 1.2, letterSpacing: -0.025 },
    h2: { size: 21, lineHeight: 1.3, letterSpacing: -0.015 },
    h3: { size: 17, lineHeight: 1.5 },
    body: { size: 16, lineHeight: 1.5 },
    small: { size: 14 },
  },
  space: { page: 28, pagePhone: 16, column: 22, stack: 18 },
  page: { width: 1280 },
  button: { height: 44, radius: 11, paddingY: 8, paddingX: 18, border: 1.5 },
  /** Nút bo tròn ở hàng lọc. Mẫu văn phòng không có nút nhỏ, nhóm nút nào khác kiểu này. */
  buttonSmall: { size: 16, height: 44, radius: 22, paddingY: 0, paddingX: 16, border: 1.5 },
  buttonPlain: { size: 16, height: 44, radius: 0, paddingX: 0 },
  choice: { height: 44, radius: 22, gap: 8, border: 1.5 },
  input: { height: 46, radius: 11, paddingY: 8, paddingX: 12, border: 1.5 },
  checkbox: { size: 20, height: 36, gap: 10 },
  card: { radius: 16, padding: 20, gap: 14, border: 1 },
  tag: { size: 14, radius: 8, paddingY: 3, paddingX: 10 },
  notice: { size: 16, radius: 12, paddingY: 14, paddingX: 16 },
  logo: { height: 34, gap: 10, size: 18, letterSpacing: 0 },
} as const;

/** App khách và app đối tác. */
export const app = {
  text: {
    h1: { size: 40, lineHeight: 1.15, letterSpacing: -0.025 },
    h2: { size: 24, lineHeight: 1.15, letterSpacing: -0.025 },
    h3: { size: 17, lineHeight: 1.3 },
    body: { size: 16, lineHeight: 1.5 },
    small: { size: 14 },
  },
  space: { page: 16 },
  button: { height: 54, radius: 16, paddingY: 10, paddingX: 18 },
  buttonSmall: { size: 14, height: 46, radius: 14, paddingY: 6, paddingX: 16, border: 1.5 },
  choice: { height: 60, radius: 18, gap: 8 },
  input: { height: 50, radius: 16, paddingY: 10, paddingX: 14, border: 1.5 },
  checkbox: { size: 26 },
  card: { radius: 18, padding: 16, gap: 12 },
  tag: { size: 13, radius: 14, paddingY: 4, paddingX: 11 },
  notice: { size: 15, radius: 20, paddingY: 14, paddingX: 16 },
  logo: { height: 34, gap: 9, size: 18, letterSpacing: -0.03 },
} as const;
