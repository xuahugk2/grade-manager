import { expect, test } from 'vitest';
import { completedCredits, gpa, requiredAverage, requiredCredits, semesterSummaries } from '../src/core/summary';
import { DEFAULT_SETTINGS } from '../src/core/types';
import { scored } from './helpers';

const list = [scored(8, 3, 1), scored(3, 3, 1), scored(9, 2, 2), scored(null, 2, 2)];

test('gpa is credit weighted and counts failed subjects', () => {
  expect(gpa(list, 40)).toBe(6.38);
  expect(gpa([], 40)).toBeNull();
});
test('completed credits exclude failed subjects', () => {
  expect(completedCredits(list, 40)).toBe(5);
});
test('required credits are summed from every subject that has credits', () => {
  expect(requiredCredits(list)).toBe(10);
  expect(requiredCredits([...list, scored(null, null)])).toBe(10);
  expect(requiredCredits([])).toBe(0);
});
test('required average over remaining credits', () => {
  expect(requiredAverage(list, DEFAULT_SETTINGS)).toEqual({ kind: 'need', remaining: 5, value: 7.6 });
  expect(requiredAverage([scored(null, 3)], { ...DEFAULT_SETTINGS, targetGpa: 11 }).kind).toBe('impossible');
  expect(requiredAverage([scored(9, 3)], DEFAULT_SETTINGS).kind).toBe('done');
});
test('semester summaries', () => {
  const [k1, k2, none] = semesterSummaries([...list, scored(null, 2, null)], DEFAULT_SETTINGS);
  expect(k1).toMatchObject({ semester: 1, gpa: 5.5, rank: 'average', target: 8, met: false, complete: true });
  expect(k2).toMatchObject({ complete: false, rank: null, met: null });
  expect(none).toMatchObject({ semester: null, target: null, rank: null, met: null });
});

test('a required average of exactly 10 is still possible', () => {
  expect(requiredAverage([scored(4.3, 46), scored(null, 46)], { ...DEFAULT_SETTINGS, targetGpa: 7.15 }))
    .toEqual({ kind: 'need', remaining: 46, value: 10 });
});
