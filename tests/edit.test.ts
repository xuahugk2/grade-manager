// @vitest-environment jsdom
import { expect, test, vi } from 'vitest';
import { subject } from './helpers';
import { click, field, start, type } from './ui';

const fill = (root: HTMLElement, values: Record<string, string>) =>
  Object.entries(values).forEach(([name, value]) => type(field(root, name), value));

test('shows the score while typing and saves', () => {
  const { root, text, save } = start('#/subjects/new');
  fill(root, { name: 'Math', semester: '1', credits: '3', midterm: '8,0', final: '8,5' });
  expect(text()).toContain('8,3');
  click(root, 'Lưu môn');
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ name: 'Math', midterm: 8, final: 8.5 }));
  expect(location.hash).toBe('#/subjects');
});
test('a half typed score is not saved', () => {
  const { root, text, save } = start('#/subjects/new');
  fill(root, { name: 'Math', semester: '1', credits: '3', final: '8,' });
  click(root, 'Lưu môn');
  expect(save).not.toHaveBeenCalled();
  expect(text()).toContain('Nhập điểm từ 0 đến 10, ví dụ 8,5');
});
test('credits are required once there is a score', () => {
  const { root, save } = start('#/subjects/new');
  fill(root, { name: 'Math', semester: '1', final: '8' });
  click(root, 'Lưu môn');
  expect(save).not.toHaveBeenCalled();
});
test('final only hides and clears the midterm', () => {
  const { root, update } = start('#/subjects/x', [subject({ id: 'x', midterm: 5, final: 7 })]);
  field(root, 'finalOnly').click();
  expect(field(root, 'midterm').closest('label')!.hidden).toBe(true);
  click(root, 'Lưu môn');
  expect(update).toHaveBeenCalledWith('x', { midterm: null, finalOnly: true });
});
test('delete asks first', () => {
  vi.stubGlobal('confirm', () => false);
  const { root, remove } = start('#/subjects/x', [subject({ id: 'x' })]);
  click(root, 'Xóa môn');
  expect(remove).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

test('only the fields changed in the form are written', () => {
  const old = subject({ id: 'x', name: 'Old', midterm: 8 });
  const { root, store, update } = start('#/subjects/x', [old]);
  store.updateSubject('x', { final: 9 });
  type(field(root, 'name'), 'New');
  update.mockClear();
  click(root, 'Lưu môn');
  expect(update).toHaveBeenCalledWith('x', { name: 'New' });
});
test('saving without a change writes nothing', () => {
  const { root, save, update } = start('#/subjects/x', [subject({ id: 'x' })]);
  click(root, 'Lưu môn');
  expect(update).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
  expect(location.hash).toBe('#/subjects');
});
test('a subject deleted elsewhere is not brought back', () => {
  const { root, store, save, update, text } = start('#/subjects/x', [subject({ id: 'x' })]);
  store.deleteSubject('x');
  type(field(root, 'name'), 'New');
  click(root, 'Lưu môn');
  expect(save).not.toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();
  expect(text()).toContain('Môn này đã bị xóa trên máy khác');
});

test('a course code already in use is refused, ignoring case and spaces', () => {
  const { root, text, save } = start('#/subjects/new', [subject({ id: 'x', name: 'Logic', code: 'LG01' })]);
  fill(root, { name: 'Other', code: ' lg01 ' });
  click(root, 'Lưu môn');
  expect(save).not.toHaveBeenCalled();
  expect(text()).toContain('Mã này đã dùng cho môn Logic');
});
test('changing a code to one in use is refused', () => {
  const list = [subject({ id: 'x', name: 'Logic', code: 'LG01' }), subject({ id: 'y', name: 'Other', code: 'OT01' })];
  const { root, save } = start('#/subjects/y', list);
  fill(root, { code: 'LG01' });
  click(root, 'Lưu môn');
  expect(save).not.toHaveBeenCalled();
});
test('a subject that already shares a code can still be edited, and empty codes never clash', () => {
  const list = [subject({ id: 'x', code: 'A' }), subject({ id: 'y', code: 'A' }), subject({ id: 'z' })];
  const first = start('#/subjects/y', list);
  fill(first.root, { name: 'Renamed' });
  click(first.root, 'Lưu môn');
  expect(first.update).toHaveBeenCalled();
  const second = start('#/subjects/new', list);
  fill(second.root, { name: 'New' });
  click(second.root, 'Lưu môn');
  expect(second.save).toHaveBeenCalled();
});

test('a link to a subject that does not exist says so', () => {
  const { text, root } = start('#/subjects/nope', [subject({ id: 'x' })]);
  expect(text()).toContain('Không tìm thấy môn này');
  expect(root.querySelector('form')).toBeNull();
  expect(root.querySelector('a.back')).not.toBeNull();
});

test('the score preview says when the subject is failed', () => {
  const { root, text } = start('#/subjects/new');
  fill(root, { final: '3', midterm: '3' });
  expect(text()).toContain('Chưa đạt');
  fill(root, { final: '8', midterm: '8' });
  expect(text()).not.toContain('Chưa đạt');
});
