import { expect, test } from 'vitest';
import { parseBackup, planImport, toBackup, type SubjectInput } from '../src/core/backup';
import { DEFAULT_SETTINGS } from '../src/core/types';
import { subject } from './helpers';

const input = (patch: Partial<SubjectInput> = {}): SubjectInput => ({
  name: 'Sample', code: 'M01', semester: null, credits: 3, midterm: null, final: null, finalOnly: false, ...patch,
});
const wrap = (s: object) => JSON.stringify({ version: 1, exportedAt: '', subjects: [s] });
const have = [subject({ id: 'a', code: 'M01', semester: 2, credits: 3, midterm: 8, final: 9 })];

test('rejects bad files', () => {
  expect(parseBackup('{')).toEqual({ ok: false, error: 'invalidJson' });
  expect(parseBackup('{"version":2,"subjects":[]}')).toEqual({ ok: false, error: 'unsupportedVersion' });
  for (const bad of [input({ final: 11 }), input({ credits: 0 }), input({ name: ' ' })])
    expect(parseBackup(wrap(bad))).toEqual({ ok: false, error: 'invalidSubject' });
  expect(parseBackup('{"version":1,"subjects":[],"settings":{"midtermWeight":101}}'))
    .toEqual({ ok: false, error: 'invalidSettings' });
});
test('empty values never overwrite existing ones', () => {
  const plan = planImport(have, [input({ code: ' m01 ' })]);
  expect(plan.add).toHaveLength(0);
  expect(plan.update[0] ?? have[0]).toMatchObject({ id: 'a', semester: 2, midterm: 8, final: 9 });
});
test('matches by name when there is no code', () => {
  const plan = planImport([subject({ id: 'b', semester: 3 })], [input({ code: '', name: 'sample', final: 7 })]);
  expect(plan.add).toHaveLength(0);
  expect(plan.update[0]).toMatchObject({ id: 'b', final: 7, semester: 3 });
});
test('duplicates inside one file are merged', () => {
  expect(planImport([], [input(), input()]).add).toHaveLength(1);
});
test('export round trips', () => {
  const text = JSON.stringify(toBackup(have, DEFAULT_SETTINGS, new Date(0)));
  expect(parseBackup(text)).toMatchObject({ ok: true, data: { subjects: [{ code: 'M01', final: 9 }] } });
});

test('different subjects sharing a code stay apart', () => {
  const two = [
    subject({ id: 'a', code: 'X', name: 'Alpha', midterm: 9, final: 9 }),
    subject({ id: 'b', code: 'X', name: 'Beta', midterm: 3, final: 3 }),
  ];
  const { subjects } = toBackup(two, DEFAULT_SETTINGS, new Date(0));
  expect(planImport(two, subjects)).toEqual({ add: [], update: [] });
  expect(planImport([], subjects).add.map((s) => s.name)).toEqual(['Alpha', 'Beta']);
});

test('settings without required credits are valid', () => {
  const settings = { targetGpa: 8, midtermWeight: 40, semesterTargets: {} };
  expect(parseBackup(JSON.stringify({ version: 1, exportedAt: '', subjects: [], settings })).ok).toBe(true);
});
test('names and codes typed with different Unicode forms are the same subject', () => {
  const stored = [subject({ id: 'a', name: 'Toán rời rạc'.normalize('NFD'), code: 'ĐS01'.normalize('NFD') })];
  const plan = planImport(stored, [input({ name: 'Toán rời rạc'.normalize('NFC'), code: '' })]);
  expect(plan.add).toHaveLength(0);
  const byCode = planImport(stored, [input({ name: 'Khác', code: 'ĐS01'.normalize('NFC') })]);
  expect(byCode.add).toHaveLength(0);
});
test('imported text is stored in the composed form', () => {
  const plan = planImport([], [input({ name: 'Toán'.normalize('NFD'), code: 'ĐS'.normalize('NFD') })]);
  expect(plan.add[0]).toMatchObject({ name: 'Toán'.normalize('NFC'), code: 'ĐS'.normalize('NFC') });
});
test('a file can turn final only off', () => {
  const stored = [subject({ id: 'a', code: 'M01', credits: 3, final: 9, finalOnly: true })];
  const plan = planImport(stored, [input({ midterm: 7, final: 9, finalOnly: false })]);
  expect(plan.update[0]).toMatchObject({ id: 'a', midterm: 7, finalOnly: false });
});
