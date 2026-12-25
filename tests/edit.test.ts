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
  const { root, save } = start('#/subjects/x', [subject({ id: 'x', midterm: 5, final: 7 })]);
  field(root, 'finalOnly').click();
  expect(field(root, 'midterm').closest('label')!.hidden).toBe(true);
  click(root, 'Lưu môn');
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: 'x', midterm: null, finalOnly: true }));
});
test('delete asks first', () => {
  vi.stubGlobal('confirm', () => false);
  const { root, remove } = start('#/subjects/x', [subject({ id: 'x' })]);
  click(root, 'Xóa môn');
  expect(remove).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

test('saving keeps fields that another device changed while the form was open', () => {
  const old = subject({ id: 'x', name: 'Old', midterm: 8 });
  const { root, store, save } = start('#/subjects/x', [old]);
  store.saveSubject({ ...old, final: 9 });
  type(field(root, 'name'), 'New');
  save.mockClear();
  click(root, 'Lưu môn');
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ name: 'New', midterm: 8, final: 9 }));
});
test('a subject deleted elsewhere is not brought back', () => {
  const { root, store, save, text } = start('#/subjects/x', [subject({ id: 'x' })]);
  store.deleteSubject('x');
  save.mockClear();
  click(root, 'Lưu môn');
  expect(save).not.toHaveBeenCalled();
  expect(text()).toContain('Môn này đã bị xóa trên máy khác');
});
