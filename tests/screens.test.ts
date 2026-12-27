// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { scored, subject } from './helpers';
import { start } from './ui';

const list = [scored(8, 3, 1), scored(3, 3, 1), scored(9, 2, 2), scored(null, 2, 2)];

test('overview shows gpa, gap, requirement and semesters', () => {
  const { text, root } = start('#/', list);
  expect(text()).toContain('6,38');
  expect(text()).toContain('Còn 1,62 nữa tới vạch mục tiêu 8,00');
  expect([...root.querySelectorAll('.stat')].map((e) => e.textContent))
    .toEqual(['5tín chỉ đã xong', '5tín chỉ còn lại', '7,60cần trung bình']);
  expect(root.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('GPA 6,38 trên 10, mục tiêu 8,00');
  expect(root.querySelector('.dial-value')).not.toBeNull();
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
test('a failed subject says so in words, not only in colour', () => {
  const { root } = start('#/subjects', list);
  const rows = [...root.querySelectorAll('.subject')];
  const flagged = rows.filter((r) => r.textContent!.includes('Chưa đạt'));
  expect(flagged).toEqual(rows.filter((r) => r.classList.contains('failed')));
  expect(flagged).toHaveLength(1);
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
test('overview of an empty list shows zero credits and an unfilled dial', () => {
  const { root } = start('#/');
  expect([...root.querySelectorAll('.stat')].map((e) => e.textContent))
    .toEqual(['0tín chỉ đã xong', '0tín chỉ còn lại']);
  expect(root.querySelector('.dial-value')).toBeNull();
});
test('a reached target is said in words', () => {
  const { text, root } = start('#/', [scored(9, 3)]);
  expect(text()).toContain('Đã đạt mục tiêu 8,00');
  expect(root.querySelector('.gpa.met')).not.toBeNull();
});
test('an unreachable target is explained and shows no required average', () => {
  const { text, root } = start('#/', [scored(5, 30), scored(null, 2)],
    { targetGpa: 9, midtermWeight: 40, semesterTargets: {} });
  expect(text()).toContain('Không còn đạt được mục tiêu');
  expect(root.querySelectorAll('.stat')).toHaveLength(2);
});
test('each subject draws its score as a bar', () => {
  const { root } = start('#/subjects', [scored(8, 3, 1, 'a'), scored(null, 2, 2, 'b')]);
  expect([...root.querySelectorAll<HTMLElement>('.meter i')].map((e) => e.style.width)).toEqual(['80%', '0%']);
});
test('the subject list shows the course code when there is one', () => {
  const { root } = start('#/subjects', [subject({ id: 'a', name: 'A', code: 'MLN101' }), subject({ id: 'b', name: 'B' })]);
  expect([...root.querySelectorAll('.subject')].map((e) => e.querySelector('.code')?.textContent ?? null))
    .toEqual(['MLN101', null]);
});
