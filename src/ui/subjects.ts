import { formatNum, PASS_SCORE, subjectScore } from '../core/grades';
import { semesterSummaries } from '../core/summary';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

export const subjectsScreen: Screen = ({ state }) => {
  const { subjects, settings } = state;
  const groups = semesterSummaries(subjects, settings).map((group) =>
    h('section', {},
      h('h2', { class: 'between' },
        h('span', {}, group.semester === null ? T.noSemester : T.semester(group.semester)),
        h('span', {}, group.semester === null ? ''
          : group.complete ? `GPA ${formatNum(group.gpa, 2)}` : T.incomplete)),
      h('div', { class: 'card' },
        ...[...group.subjects].sort((a, b) => a.name.localeCompare(b.name, 'vi')).map((s) => {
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
        }))));

  return h('main', {},
    h('header', { class: 'top between' }, h('h1', {}, T.tabs.subjects),
      h('a', { class: 'accent', href: '#/subjects/new' }, T.addSubject)),
    h('div', { class: 'body' },
      ...(groups.length ? groups : [h('p', {}, T.empty), h('a', { class: 'secondary', href: '#/settings' }, T.importBackup)])),
  );
};
