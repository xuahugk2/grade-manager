import { version } from '../../package.json';
import { parseBackup, planImport, scoredWithoutCredits, toBackup } from '../core/backup';
import { formatNum, parseScore } from '../core/grades';
import { semesterSummaries } from '../core/summary';
import type { Settings } from '../core/types';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

// Survives the redraw that an import triggers.
let notice = '';

export const settingsScreen: Screen = ({ store, state, signOut }) => {
  const message = h('p', { class: 'message', role: 'status' }, notice);
  notice = '';
  const finalWeight = h('p', { class: 'hint' }, T.finalWeight(100 - state.settings.midtermWeight));

  /** `apply` returns the new settings, or null to refuse the value. */
  const field = (name: string, label: string, shown: () => string, mode: string,
    apply: (text: string) => Settings | null, error: string) => {
    const input = h('input', { name, inputmode: mode, value: shown(), autocomplete: 'off' });
    input.addEventListener('change', () => {
      const next = apply(input.value.trim());
      message.textContent = next ? '' : error;
      if (next) {
        state.settings = next;
        store.saveSettings(next);
      }
      input.value = shown();
      finalWeight.textContent = T.finalWeight(100 - state.settings.midtermWeight);
    });
    return h('label', { class: 'row setting' }, label, input);
  };

  const score = (text: string): number | null => {
    const v = parseScore(text);
    return typeof v === 'number' ? v : null;
  };
  const whole = (text: string, min: number, max: number): number | null =>
    /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max ? Number(text) : null;

  const semesters = semesterSummaries(state.subjects, state.settings)
    .flatMap((s) => (s.semester === null ? [] : [s.semester]));

  const exportFile = () => {
    const backup = toBackup(state.subjects, state.settings, new Date());
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    h('a', { href: url, download: `grades-${new Date().toLocaleDateString('sv')}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const file = h('input', { type: 'file', name: 'file', accept: '.json,application/json', hidden: true });
  file.addEventListener('change', async () => {
    const picked = file.files?.[0];
    if (!picked) return;
    const result = parseBackup(await picked.text());
    file.value = '';
    if (!result.ok) {
      message.textContent = T.importErrors[result.error];
      return;
    }
    const plan = planImport(state.subjects, result.data.subjects);
    const broken = scoredWithoutCredits(plan);
    if (broken.length) {
      message.textContent = T.errNoCredits(broken.join(', '));
      return;
    }
    if (!confirm(T.confirmImport(plan.add.length, plan.update.length))) return;
    notice = message.textContent = T.imported;
    store.applyImport(plan, result.data.settings);
  });

  return h('main', {},
    h('header', { class: 'top' }, h('h1', {}, T.tabs.settings)),
    h('div', { class: 'body' },
    message,
    h('section', { class: 'card' },
      field('targetGpa', T.targetGpa, () => formatNum(state.settings.targetGpa, 2), 'decimal', (text) => {
        const v = score(text);
        return v === null ? null : { ...state.settings, targetGpa: v };
      }, T.errScore),
      field('midtermWeight', T.midtermWeight, () => String(state.settings.midtermWeight), 'numeric', (text) => {
        const v = whole(text, 0, 100);
        if (v === null) return null;
        return v === state.settings.midtermWeight || !confirm(T.confirmWeight)
          ? state.settings : { ...state.settings, midtermWeight: v };
      }, T.errWeight),
      finalWeight),
    semesters.length ? h('section', { class: 'card' }, h('h2', {}, T.semesterTargets),
      ...semesters.map((n) => field(`semester-${n}`, T.semester(n),
        () => formatNum(state.settings.semesterTargets[n] ?? 8, 2), 'decimal', (text) => {
          const v = score(text);
          return v === null ? null
            : { ...state.settings, semesterTargets: { ...state.settings.semesterTargets, [n]: v } };
        }, T.errScore))) : null,
    h('div', { class: 'two' },
      h('button', { class: 'secondary', onclick: exportFile }, T.exportBackup),
      h('button', { class: 'secondary', onclick: () => file.click() }, T.importBackup)),
    file,
    h('button', { class: 'danger', onclick: signOut }, T.signOut),
    h('p', { class: 'version' }, T.version(version))),
  );
};
