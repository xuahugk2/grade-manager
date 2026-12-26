// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { scored, subject } from './helpers';
import { start } from './ui';

const list = [scored(8, 3, 1), scored(3, 3, 1), scored(9, 2, 2), scored(null, 2, 2)];

test('overview shows gpa, gap, requirement and semesters', () => {
  const { text, root } = start('#/', list);
  expect(text()).toContain('6,38');
  expect(text()).toContain('còn thiếu 1,62');
  expect(text()).toContain('5/10');
  expect(text()).toContain('Cần trung bình 7,60 ở 5 tín chỉ còn lại');
  expect(text()).toContain('Chưa xong kỳ');
  expect(text()).toContain('Trung bình');
  expect(root.querySelector('.gpa.below')).not.toBeNull();
});
test('subject list groups, flags missing and failed scores', () => {
  const { text, root } = start('#/subjects', [...list, scored(null, 2, null)]);
  expect(text()).toContain('Chưa có điểm');
  expect(text()).toContain('Chưa xếp kỳ');
  expect(root.querySelector('.fail')!.textContent).toBe('3,0');
});
test('empty state', () => {
  expect(start('#/subjects').text()).toContain('Chưa có môn nào. Thêm môn hoặc nhập file sao lưu.');
});
test('subject names are never parsed as html', () => {
  const name = '<img src=x onerror=alert(1)> "quoted"';
  const { text, root } = start('#/subjects', [subject({ name })]);
  expect(root.querySelector('img')).toBeNull();
  expect(text()).toContain(name);
});
test('overview of an empty list shows zero credits and no broken bar', () => {
  const { text, root } = start('#/');
  expect(text()).toContain('0/0');
  expect(root.querySelector<HTMLElement>('.bar div')!.style.width).toBe('0%');
});
