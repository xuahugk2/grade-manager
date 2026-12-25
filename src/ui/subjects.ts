import { formatNum, PASS_SCORE, subjectScore } from '../core/grades';
import { semesterSummaries } from '../core/summary';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

export const subjectsScreen: Screen = ({ state }) => {
  const { subjects, settings } = state;
  const groups = semesterSummaries(subjects, settings).map((group) =>
    h('section', { class: 'ledger' },
      h('h2', { class: 'between' },
        h('span', {}, group.semester === null ? T.noSemester : T.semester(group.semester)),
        h('span', {}, group.semester === null ? ''
          : group.complete ? `GPA ${formatNum(group.gpa, 2)}` : T.incomplete)),
      ...[...group.subjects].sort((a, b) => a.name.localeCompare(b.name, 'vi')).map((s) => {
        const score = subjectScore(s, settings.midtermWeight);
        return h('a', { class: 'row subject', href: `#/subjects/${s.id}` },
          h('span', {}, s.name, h('small', {}, T.creditCount(s.credits))),
          score === null ? h('small', {}, T.noScore)
            : h('b', { class: score < PASS_SCORE ? 'fail' : '' }, formatNum(score, 1)));
      })));

  return h('main', {},
    h('header', { class: 'between' }, h('h1', {}, T.tabs.subjects),
      h('a', { class: 'primary', href: '#/subjects/new' }, T.addSubject)),
    ...(groups.length ? groups : [h('p', {}, T.empty), h('a', { class: 'secondary', href: '#/settings' }, T.importBackup)]),
  );
};
