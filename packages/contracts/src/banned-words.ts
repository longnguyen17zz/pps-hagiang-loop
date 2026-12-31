// BR-22: nền tảng chỉ kết nối, không bán những thứ này. "trọn gói" chặn rộng hơn chữ "giá trọn gói" của BA, theo bản mẫu web văn phòng.
// Viết bằng chữ thường, dựng sẵn (NFC). Thêm chữ thì chỉ thêm ở đây.
export const BANNED_WORDS = [
  // BR-22 cho phép: chính là danh sách chữ cấm, không hiện cho người dùng.
  'tour', 'tours', 'guide', 'guides', 'guided', 'package', 'packages', 'hướng dẫn viên', 'trọn gói',
] as const;

// Ranh giới từ tự viết vì \b của JavaScript không coi chữ có dấu là chữ. Chữ số không tính là chữ: "tour3ngày" vẫn bị bắt.
const LETTER = String.raw`[\p{L}\p{M}]`;
const SPACE = String.raw`[\s\u00AD\u200B-\u200D\u2060]+`;
// Tạo ở lần gọi đầu: máy cũ không hiểu (?<!...) thì vẫn nạp được cả gói contracts.
let pattern: RegExp | undefined;
const getPattern = () => pattern ??= new RegExp(`(?<!${LETTER})(?:${BANNED_WORDS.join('|').replaceAll(' ', SPACE)})(?!${LETTER})`, 'giu');

export interface BannedWord {
  /** Đúng như người viết đã gõ, để chỉ cho họ thấy. */
  word: string;
  /** Vị trí trong `text.normalize('NFC')`. */
  index: number;
}

export const findBannedWords = (text: string): BannedWord[] =>
  Array.from(text.normalize('NFC').matchAll(getPattern()), (match) => ({ word: match[0], index: match.index }));
