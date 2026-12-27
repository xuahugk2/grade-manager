import { expect, test } from 'vitest';
import { memoryStore } from '../src/data/memoryStore';
import { DEFAULT_SETTINGS } from '../src/core/types';
import { subject } from './helpers';

test('save, edit, delete and import notify watchers', () => {
  const store = memoryStore();
  let seen = { subjects: [subject()], settings: DEFAULT_SETTINGS };
  store.watch((s) => { seen = s; }, () => {});
  expect(seen.subjects).toEqual([]);
  const { id: _, updatedAt: __, ...input } = subject({ name: 'A' });
  store.saveSubject(input);
  const id = seen.subjects[0].id;
  expect(id).toBeTruthy();
  store.updateSubject(id, { name: 'B' });
  store.updateSubject('gone', { name: 'Z' });
  expect(seen.subjects.map((s) => s.name)).toEqual(['B']);
  store.applyImport({ add: [{ ...input, name: 'C' }], update: [{ ...seen.subjects[0], name: 'D' }] },
    { ...DEFAULT_SETTINGS, targetGpa: 9 });
  expect(seen.subjects.map((s) => s.name)).toEqual(['D', 'C']);
  expect(seen.settings.targetGpa).toBe(9);
  store.deleteSubject(id);
  expect(seen.subjects.map((s) => s.name)).toEqual(['C']);
});

test('a settings change keeps the other settings and semester targets', () => {
  const store = memoryStore({ settings: { targetGpa: 9, midtermWeight: 30, semesterTargets: { '1': 7 } } });
  let seen = DEFAULT_SETTINGS;
  store.watch((s) => { seen = s.settings; }, () => {});
  store.saveSettings({ semesterTargets: { '2': 8.5 } });
  expect(seen).toEqual({ targetGpa: 9, midtermWeight: 30, semesterTargets: { '1': 7, '2': 8.5 } });
});
