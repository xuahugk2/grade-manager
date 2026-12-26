import { formatNum } from '../core/grades';
import { completedCredits, gpa, requiredAverage, requiredCredits, semesterSummaries } from '../core/summary';
import { dial } from './dial';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

const stat = (value: string, label: string) =>
  h('div', { class: 'stat' }, h('b', {}, value), h('span', {}, label));

export const overviewScreen: Screen = ({ state }) => {
  const { subjects, settings } = state;
  const total = gpa(subjects, settings.midtermWeight);
  const done = completedCredits(subjects, settings.midtermWeight);
  const need = requiredAverage(subjects, settings);
  const target = formatNum(settings.targetGpa, 2);
  const reached = total !== null && total >= settings.targetGpa;
  const status = total === null ? '' : reached ? 'met' : 'below';
  const sentence = total === null ? T.targetIs(target)
    : reached ? T.reached(target) : T.toGo(formatNum(settings.targetGpa - total, 2), target);

  return h('main', {},
    h('section', { class: `top gpa ${status}` },
      h('div', { class: 'dial' },
        dial(total, settings.targetGpa, T.dialLabel(formatNum(total, 2), target)),
        h('div', { class: 'dial-center' },
          h('span', {}, formatNum(total, 2)),
          h('h1', {}, T.totalGpa))),
      h('p', {}, sentence),
    ),
    h('div', { class: 'body' },
      h('div', { class: 'stats' },
        stat(String(done), T.creditsDone),
        stat(String(requiredCredits(subjects) - done), T.creditsLeft),
        need.kind === 'need' ? stat(formatNum(need.value, 2), T.needAverage) : null),
      need.kind === 'impossible' ? h('p', { class: 'bad' }, T.impossible) : null,
      h('section', {}, ...semesterSummaries(subjects, settings)
        .filter((s) => s.semester !== null)
        .map((s) => {
          const judged = s.complete && s.met !== null;
          const tone = !judged ? '' : s.met ? 'good' : 'bad';
          return h('div', { class: `semester ${tone}` },
            h('div', {}, T.semester(s.semester!), s.rank ? h('small', {}, T.ranks[s.rank]) : null),
            h('div', {},
              h('b', {}, s.gpa === null ? '' : formatNum(s.gpa, 2)),
              h('small', { class: 'status' }, !judged ? T.incomplete : s.met ? T.met : T.notMet)));
        })),
    ),
  );
};
