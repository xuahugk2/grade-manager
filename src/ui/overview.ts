import { formatNum } from '../core/grades';
import { completedCredits, gpa, requiredAverage, requiredCredits, semesterSummaries } from '../core/summary';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

function circle(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 300 148');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M214 14C150 -4 20 14 6 70C-6 126 92 146 170 138C248 130 294 102 286 64C280 34 236 14 160 12');
  svg.append(path);
  return svg;
}

export const overviewScreen: Screen = ({ state }) => {
  const { subjects, settings } = state;
  const total = gpa(subjects, settings.midtermWeight);
  const done = completedCredits(subjects, settings.midtermWeight);
  const required = requiredCredits(subjects);
  const need = requiredAverage(subjects, settings);
  const reached = total !== null && total >= settings.targetGpa;
  const status = total === null ? '' : reached ? 'met' : 'below';
  const gap = total === null ? null
    : h('strong', {}, reached ? T.reached : T.short(formatNum(settings.targetGpa - total, 2)));
  const bar = h('div', { class: 'bar' }, h('div', {}));
  (bar.firstChild as HTMLElement).style.width = `${required ? (done / required) * 100 : 0}%`;

  return h('main', {},
    h('section', { class: `gpa ${status}` },
      h('h1', { class: 'small' }, T.totalGpa),
      h('div', { class: 'gpa-mark' }, h('span', {}, formatNum(total, 2)), total === null ? null : circle()),
      h('p', {}, `${T.target} ${formatNum(settings.targetGpa, 2)}${gap ? ', ' : ''}`, gap),
    ),
    h('section', {},
      h('div', { class: 'between' }, h('span', {}, T.credits), h('b', {}, `${done}/${required}`)),
      bar,
      need.kind === 'need' ? h('p', {}, T.need(formatNum(need.value, 2), need.remaining))
        : need.kind === 'impossible' ? h('p', { class: 'bad' }, T.impossible) : null,
    ),
    h('section', { class: 'ledger' }, ...semesterSummaries(subjects, settings)
      .filter((s) => s.semester !== null)
      .map((s) => h('div', { class: 'row semester' },
        h('span', {}, T.semester(s.semester!), s.rank ? h('small', {}, T.ranks[s.rank]) : null),
        h('b', {}, s.gpa === null ? '' : formatNum(s.gpa, 2)),
        !s.complete || s.met === null ? h('span', { class: 'status' }, T.incomplete)
          : h('span', { class: `status ${s.met ? 'good' : 'bad'}` }, s.met ? T.met : T.notMet),
      ))),
  );
};
