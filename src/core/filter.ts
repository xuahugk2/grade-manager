import { PASS_SCORE, subjectScore } from './grades';
import type { Subject } from './types';

export type Filter = {
  query: string;
  /** '' for all, 'none' for unscheduled, otherwise the semester number. */
  semester: string;
  status: '' | 'passed' | 'failed' | 'noScore';
  sort: 'name' | 'credits' | 'score';
};

export const NO_FILTER: Filter = { query: '', semester: '', status: '', sort: 'name' };

/** So that "dai so" finds "Đại số". */
const plain = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi').replace(/đ/g, 'd').trim();

export function filterSubjects(subjects: Subject[], filter: Filter, midtermWeight: number): Subject[] {
  const query = plain(filter.query);
  const score = (s: Subject) => subjectScore(s, midtermWeight);
  const status = (s: Subject) => {
    const value = score(s);
    return value === null ? 'noScore' : value < PASS_SCORE ? 'failed' : 'passed';
  };
  const rank = (s: Subject) => (filter.sort === 'credits' ? s.credits : filter.sort === 'score' ? score(s) : null) ?? -1;
  return subjects
    .filter((s) => (!query || plain(s.name).includes(query) || plain(s.code).includes(query))
      && (!filter.semester || String(s.semester ?? 'none') === filter.semester)
      && (!filter.status || status(s) === filter.status))
    .sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name, 'vi'));
}
