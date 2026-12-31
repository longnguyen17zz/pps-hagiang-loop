import { expect, it, vi } from 'vitest';
import { findBannedWords } from '../src/index.ts';

const words = (text: string) => findBannedWords(text).map(({ word }) => word);

it('BR-22: bắt chữ cấm, không phân biệt hoa thường, kiểu gõ dấu, khoảng trắng', () => {
  for (const text of [
    'tour', 'TOURS', 'Tour 3N2Đ', 'tour3ngày', 'city-tour', 'tour’s', 'đặt tour, nhé',
    'guide', 'Guides', 'guided', 'package', 'Packages',
    'Hướng dẫn viên', 'HƯỚNG  DẪN\u00A0VIÊN', 'hướng dẫn\n viên', 'giá trọn gói', 'trọn\u200B gói',
  ]) {
    expect(words(text), text).toHaveLength(1);
    expect(words(text.normalize('NFD')), `${text} (tổ hợp)`).toHaveLength(1);
  }
});

it('BR-22: không báo nhầm chữ khác, kể cả khi chữ có dấu đứng sát', () => {
  for (const text of ['tourist', 'guesthouse', 'detour', 'guidebook', 'packaging', 'tourở', 'étour', 'hướng dẫn đường', 'hướng dẫn viện', 'trọn vẹn', 'gói']) {
    expect(words(text), text).toEqual([]);
    expect(words(text.normalize('NFD')), `${text} (tổ hợp)`).toEqual([]);
  }
});

it('BR-22: trả đúng chữ đã gõ và vị trí', () => {
  expect(findBannedWords('Có Tour trọn gói')).toEqual([{ word: 'Tour', index: 3 }, { word: 'trọn gói', index: 8 }]);
});

it('BR-22: máy không hiểu lookbehind vẫn nạp được gói', async () => {
  vi.resetModules();
  vi.stubGlobal('RegExp', function RegExp() {
    throw new SyntaxError('Invalid group');
  });
  try {
    const { findBannedWords: find } = await import('../src/banned-words.ts');
    expect(() => find('tour')).toThrow(SyntaxError);
  } finally {
    vi.unstubAllGlobals();
  }
});
