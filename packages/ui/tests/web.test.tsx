import { renderToStaticMarkup as html } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button, Checkbox, ChoiceGroup, Field, Logo } from '../src/web/index.tsx';

it('nút mặc định không gửi biểu mẫu, giữ class của nơi gọi', () => {
  expect(html(<Button look="outline" full className="rieng">a</Button>)).toBe('<button type="button" class="rt-button rt-button-outline rt-full rieng">a</button>');
  expect(html(<Button type="submit">a</Button>)).toContain('type="submit"');
});

it('nhóm nút: có tên nhóm, đúng một nút đang chọn', () => {
  const shown = html(<ChoiceGroup legend="Số người" value={2} onChange={() => {}} options={[1, 2, 3].map((value) => ({ value, label: `${value}` }))} />);
  expect(shown).toContain('<legend>Số người</legend>');
  expect(shown.match(/aria-pressed="true"[^>]*>(\d)/g)).toEqual(['aria-pressed="true">2']);
});

it('ô nhập: nhãn và câu báo lỗi nối với ô, lỗi có chữ', () => {
  const shown = html(<Field id="ten" label="Tên" hint="Như trong hộ chiếu" error="Hãy nhập tên" />);
  expect(shown).toContain('<label for="ten">Tên</label>');
  expect(shown).toContain('aria-invalid="true" aria-describedby="ten-hint ten-error"');
  expect(shown).toContain('role="alert">Hãy nhập tên<');
  expect(html(<Field as="select" id="a" label="Nơi đón"><option>1</option></Field>)).toContain('<select id="a"><option>1</option></select>');
  expect(html(<Checkbox>Đồng ý</Checkbox>)).toBe('<label class="rt-checkbox"><input type="checkbox"/><span>Đồng ý</span></label>');
});

it('logo có tên app bằng chữ', () => {
  expect(html(<Logo />)).toMatch(/<svg [^>]*aria-hidden="true">.*<\/svg>Rider Trip<\/span>$/);
});
