// @vitest-environment jsdom
import { expect, test, vi } from 'vitest';
import pkg from '../package.json';
import { subject } from './helpers';
import { field, start, type } from './ui';

const choose = (root: HTMLElement, content: string) => {
  const input = field(root, 'file');
  Object.defineProperty(input, 'files', { configurable: true, value: [{ text: async () => content }] });
  input.dispatchEvent(new Event('change'));
  return new Promise((r) => setTimeout(r));
};
const good = JSON.stringify({ version: 1, exportedAt: '', subjects: [
  { name: 'A', code: 'A1', semester: null, credits: 2, midterm: null, final: null, finalOnly: false }] });

test('invalid values are refused and restored', () => {
  const { root, saveSettings } = start('#/settings');
  for (const bad of ['', '101', '4,5']) {
    type(field(root, 'midtermWeight'), bad, 'change');
    expect(field(root, 'midtermWeight').value).toBe('40');
  }
  expect(saveSettings).not.toHaveBeenCalled();
});
test('changing the weight asks first', () => {
  vi.stubGlobal('confirm', () => true);
  const { root, saveSettings, text } = start('#/settings');
  type(field(root, 'midtermWeight'), '30', 'change');
  expect(saveSettings).toHaveBeenCalledWith({ midtermWeight: 30 });
  expect(text()).toContain('Trọng số cuối khóa: 70%');
  vi.unstubAllGlobals();
});
test('import confirms before writing and reports bad files', async () => {
  const answer = vi.fn(() => false);
  vi.stubGlobal('confirm', answer);
  const { root, applyImport, text } = start('#/settings');
  await choose(root, '{');
  expect(text()).toContain('File không đúng định dạng');
  await choose(root, good);
  expect(answer).toHaveBeenCalledWith('Thêm 1 môn, cập nhật 0 môn?');
  expect(applyImport).not.toHaveBeenCalled();
  answer.mockReturnValue(true);
  await choose(root, good);
  expect(applyImport).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});

test('the import confirmation stays visible after the screen redraws', async () => {
  vi.stubGlobal('confirm', () => true);
  const { root, text } = start('#/settings');
  await choose(root, good);
  expect(text()).toContain('Đã nhập sao lưu');
  vi.unstubAllGlobals();
});

test('required credits are not typed in by hand', () => {
  const { root } = start('#/settings');
  expect(field(root, 'requiredCredits')).toBeNull();
});

test('settings show which version is running', () => {
  expect(start('#/settings').text()).toContain(`Phiên bản ${pkg.version}`);
});

const entry = (patch: object) => ({ name: 'A', code: 'A1', semester: null, credits: null, midterm: null,
  final: null, finalOnly: false, ...patch });
const file = (...subjects: object[]) => JSON.stringify({ version: 1, exportedAt: '', subjects });

test('a scored subject without credits stops the whole import and is named', async () => {
  const answer = vi.fn(() => true);
  vi.stubGlobal('confirm', answer);
  const { root, applyImport, text } = start('#/settings');
  await choose(root, file(entry({ name: 'B', code: 'B1', credits: 2 }), entry({ final: 8 })));
  expect(text()).toContain('Môn đã có điểm nhưng thiếu số tín chỉ: A');
  expect(answer).not.toHaveBeenCalled();
  expect(applyImport).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
test('a file may leave credits empty when the app already has them', async () => {
  vi.stubGlobal('confirm', () => true);
  const { root, applyImport } = start('#/settings', [subject({ id: 'x', name: 'A', code: 'A1', credits: 3 })]);
  await choose(root, file(entry({ final: 8, midterm: 7 })));
  expect(applyImport).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});

test('changing one setting writes only that setting', () => {
  const { root, saveSettings } = start('#/settings', [subject({ semester: 2 })]);
  type(field(root, 'targetGpa'), '9', 'change');
  expect(saveSettings).toHaveBeenLastCalledWith({ targetGpa: 9 });
  type(field(root, 'semester-2'), '7', 'change');
  expect(saveSettings).toHaveBeenLastCalledWith({ semesterTargets: { '2': 7 } });
  expect(field(root, 'targetGpa').value).toBe('9,00');
});
