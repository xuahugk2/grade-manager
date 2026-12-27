import { expect, test } from 'vitest';
import { filterSubjects, NO_FILTER } from '../src/core/filter';
import { scored, subject } from './helpers';

const list = [
  subject({ id: 'a', name: 'Đại số', code: 'MA01', semester: 1, credits: 2, midterm: 8, final: 8 }),
  subject({ id: 'b', name: 'Toán rời rạc'.normalize('NFD'), code: 'TR02', semester: 2, credits: 4, midterm: 3, final: 3 }),
  subject({ id: 'c', name: 'Cơ sở dữ liệu', code: 'DB03', semester: null, credits: 3 }),
];
const ids = (patch: Partial<typeof NO_FILTER>) => filterSubjects(list, { ...NO_FILTER, ...patch }, 40).map((s) => s.id);

test('searches name and code without needing Vietnamese marks', () => {
  expect(ids({ query: 'dai so' })).toEqual(['a']);
  expect(ids({ query: ' TOÁN ' })).toEqual(['b']);
  expect(ids({ query: 'db0' })).toEqual(['c']);
  expect(ids({ query: 'xyz' })).toEqual([]);
});
test('filters by semester, including unscheduled', () => {
  expect(ids({ semester: '2' })).toEqual(['b']);
  expect(ids({ semester: 'none' })).toEqual(['c']);
});
test('filters by result', () => {
  expect(ids({ status: 'passed' })).toEqual(['a']);
  expect(ids({ status: 'failed' })).toEqual(['b']);
  expect(ids({ status: 'noScore' })).toEqual(['c']);
});
test('sorts by name, or by credits or score from high to low with missing scores last', () => {
  expect(ids({})).toEqual(['c', 'a', 'b']);
  expect(ids({ sort: 'credits' })).toEqual(['b', 'c', 'a']);
  expect(ids({ sort: 'score' })).toEqual(['a', 'b', 'c']);
  expect(filterSubjects([scored(0, 1, 1, 'zero'), scored(null, 1, 1, 'none')], { ...NO_FILTER, sort: 'score' }, 40)
    .map((s) => s.id)).toEqual(['zero', 'none']);
});
