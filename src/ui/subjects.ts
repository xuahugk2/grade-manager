import { filterSubjects, NO_FILTER, type Filter } from '../core/filter';
import { formatNum, PASS_SCORE, subjectScore } from '../core/grades';
import { semesterSummaries } from '../core/summary';
import type { Settings, Subject } from '../core/types';
import type { Store } from '../data/store';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

// Kept per signed-in store so the choices survive redraws and a visit to a subject.
const filters = new WeakMap<Store, Filter>();

function row(s: Subject, settings: Settings): HTMLElement {
  const score = subjectScore(s, settings.midtermWeight);
  const failed = score !== null && score < PASS_SCORE;
  const fill = h('i', {});
  fill.style.width = `${(score ?? 0) * 10}%`;
  return h('a', { class: `subject ${failed ? 'failed' : ''}`, href: `#/subjects/${s.id}` },
    h('span', { class: 'between' },
      h('span', { class: 'name' }, s.name, s.code ? h('small', { class: 'code' }, s.code) : null),
      score === null ? h('small', {}, T.noScore)
        : h('span', { class: 'mark' },
          failed ? h('small', { class: 'flag' }, T.notMet) : null,
          h('b', { class: failed ? 'fail' : '' }, formatNum(score, 1)))),
    h('span', { class: 'under' }, h('small', {}, T.creditCount(s.credits)),
      h('span', { class: 'meter' }, fill)));
}

export const subjectsScreen: Screen = ({ store, state }) => {
  const { subjects, settings } = state;
  // Semester GPA always covers the whole semester, whatever is filtered out.
  const groups = semesterSummaries(subjects, settings);
  const filter = { ...NO_FILTER, ...filters.get(store) };
  const semesters = groups.map((g) => String(g.semester ?? 'none'));
  if (!semesters.includes(filter.semester)) filter.semester = '';

  const list = h('div', { class: 'list' });
  const found = h('span', { role: 'status' });
  const clear = h('button', { class: 'clear', type: 'button' }, T.clearFilter);
  const summary = h('div', { class: 'between found' }, found, clear);

  const show = () => {
    filters.set(store, filter);
    const matches = filterSubjects(subjects, filter, settings.midtermWeight);
    const narrowed = Boolean(filter.query.trim() || filter.semester || filter.status);
    summary.hidden = !narrowed;
    found.textContent = matches.length ? T.found(matches.length) : T.noMatch;
    list.replaceChildren(...groups.flatMap((group) => {
      const rows = matches.filter((s) => s.semester === group.semester);
      if (!rows.length) return [];
      return [h('section', {},
        h('h2', { class: 'between' },
          h('span', {}, group.semester === null ? T.noSemester : T.semester(group.semester)),
          h('span', {}, group.semester === null ? ''
            : group.complete ? `GPA ${formatNum(group.gpa, 2)}` : T.incomplete)),
        h('div', { class: 'card' }, ...rows.map((s) => row(s, settings))))];
    }));
  };

  const search = h('input', { type: 'search', name: 'query', value: filter.query, autocomplete: 'off',
    placeholder: T.search, 'aria-label': T.search });
  search.addEventListener('input', () => { filter.query = search.value; show(); });

  const choice = <K extends 'semester' | 'status' | 'sort'>(key: K, label: string, options: [Filter[K], string][]) => {
    const select = h('select', { name: key, 'aria-label': label },
      ...options.map(([value, text]) => h('option', { value }, text)));
    select.value = filter[key];
    select.addEventListener('change', () => { filter[key] = select.value as Filter[K]; show(); });
    return select;
  };
  const controls = [
    choice('semester', T.filterSemester, [['', T.allSemesters],
      ...groups.map((g): [string, string] => [String(g.semester ?? 'none'),
        g.semester === null ? T.noSemester : T.semester(g.semester)])]),
    choice('status', T.filterStatus, [['', T.allStatuses], ['passed', T.met], ['failed', T.notMet], ['noScore', T.noScore]]),
    choice('sort', T.sortBy, [['name', T.byName], ['credits', T.byCredits], ['score', T.byScore]]),
  ];
  clear.addEventListener('click', () => {
    Object.assign(filter, NO_FILTER, { sort: filter.sort });
    search.value = '';
    controls[0].value = '';
    controls[1].value = '';
    show();
  });
  show();

  return h('main', {},
    h('header', { class: 'top between' }, h('h1', {}, T.tabs.subjects),
      h('a', { class: 'accent', href: '#/subjects/new' }, T.addSubject)),
    h('div', { class: 'body' },
      ...(subjects.length
        ? [h('div', { class: 'filters' }, search, ...controls), summary, list]
        : [h('p', {}, T.empty), h('a', { class: 'secondary', href: '#/settings' }, T.importBackup)])),
  );
};
