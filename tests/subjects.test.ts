// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { subject } from './helpers';
import { click, field, start, type } from './ui';

const list = [
  subject({ id: 'a', name: 'Đại số', semester: 1, midterm: 8, final: 8 }),
  subject({ id: 'b', name: 'Toán', semester: 1, midterm: 4, final: 4 }),
  subject({ id: 'c', name: 'Vật lý', semester: 2 }),
];
const names = (root: HTMLElement) => [...root.querySelectorAll('.subject .name')].map((e) => e.textContent);
const choose = (root: HTMLElement, name: string, value: string) => {
  const select = root.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!;
  select.value = value;
  select.dispatchEvent(new Event('change'));
};

test('searching narrows the list and keeps the semester GPA of all its subjects', () => {
  const { root, text } = start('#/subjects', list);
  const search = field(root, 'query');
  type(search, 'toan');
  expect(names(root)).toEqual(['Toán']);
  expect(text()).toContain('Tìm thấy 1 môn');
  expect(text()).toContain('GPA 6,00');
  expect(root.querySelectorAll('h2')).toHaveLength(1);
  expect(field(root, 'query')).toBe(search);
});
test('nothing found says so and the filters can be cleared', () => {
  const { root, text } = start('#/subjects', list);
  choose(root, 'status', 'failed');
  expect(text()).toContain('Không có môn nào khớp');
  click(root, 'Bỏ lọc');
  expect(names(root)).toHaveLength(3);
});
test('the choices are still there after leaving the screen', () => {
  const { root } = start('#/subjects', list);
  choose(root, 'semester', '2');
  click(root, 'Thêm môn');
  location.hash = '#/subjects';
  window.dispatchEvent(new Event('hashchange'));
  expect(names(root)).toEqual(['Vật lý']);
  expect(root.querySelector<HTMLSelectElement>('select[name="semester"]')!.value).toBe('2');
});
test('no search controls while there is nothing to search', () => {
  expect(field(start('#/subjects').root, 'query')).toBeNull();
});
