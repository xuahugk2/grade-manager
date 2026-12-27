import type { SubjectInput } from '../core/backup';
import { formatNum, parseScore, PASS_SCORE, subjectScore } from '../core/grades';
import { h } from './dom';
import type { Screen } from './screen';
import { T } from './text';

const parseCount = (text: string): number | null | 'invalid' => {
  const t = text.trim();
  if (!t) return null;
  return /^\d+$/.test(t) && Number(t) >= 1 ? Number(t) : 'invalid';
};
const sameCode = (code: string) => code.trim().toLocaleLowerCase('vi');
const num = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));

export function editScreen(id: string | null): Screen {
  return ({ store, state, go }) => {
    const current = state.subjects.find((s) => s.id === id);
    if (id && !current) {
      return h('main', {},
        h('header', { class: 'top' }, h('a', { class: 'back', href: '#/subjects' }, T.back)),
        h('div', { class: 'body' }, h('p', {}, T.notFound)));
    }

    const errors = new Map<string, HTMLElement>();
    const inputs = new Map<string, HTMLInputElement>();
    const field = (name: string, label: string, value: string, attrs: Record<string, string> = {}) => {
      const input = h('input', { name, value, autocomplete: 'off', ...attrs });
      const error = h('span', { class: 'error', role: 'alert' });
      inputs.set(name, input);
      errors.set(name, error);
      return h('label', { class: 'field' }, label, input, error);
    };
    const value = (name: string) => inputs.get(name)!.value;
    const finalOnly = h('input', { type: 'checkbox', name: 'finalOnly' });
    finalOnly.checked = current?.finalOnly ?? false;

    const nameField = field('name', T.name, current?.name ?? '');
    const midtermField = field('midterm', T.midterm, num(current?.midterm ?? null), { inputmode: 'decimal', class: 'big' });
    const finalField = field('final', T.final, num(current?.final ?? null), { inputmode: 'decimal', class: 'big' });
    const preview = h('b', {});
    const flag = h('small', {});

    const read = (): SubjectInput => {
      const score = (name: string) => {
        const v = parseScore(value(name));
        return v === 'invalid' ? null : v;
      };
      const count = (name: string) => {
        const v = parseCount(value(name));
        return v === 'invalid' ? null : v;
      };
      return {
        name: value('name').trim(), code: value('code').trim(),
        semester: count('semester'), credits: count('credits'),
        midterm: finalOnly.checked ? null : score('midterm'), final: score('final'),
        finalOnly: finalOnly.checked,
      };
    };

    const update = () => {
      midtermField.hidden = finalOnly.checked;
      const score = subjectScore({ ...read(), id: '', updatedAt: 0 }, state.settings.midtermWeight);
      preview.textContent = formatNum(score, 1);
      const failed = score !== null && score < PASS_SCORE;
      preview.className = failed ? 'fail' : '';
      flag.textContent = failed ? T.notMet : '';
    };

    const save = (event: Event) => {
      event.preventDefault();
      errors.forEach((e) => { e.textContent = ''; });
      let ok = true;
      const fail = (name: string, message: string) => { errors.get(name)!.textContent = message; ok = false; };
      if (!value('name').trim()) fail('name', T.errName);
      const scoreNames = finalOnly.checked ? ['final'] : ['midterm', 'final'];
      scoreNames.forEach((n) => { if (parseScore(value(n)) === 'invalid') fail(n, T.errScore); });
      const hasScore = scoreNames.some((n) => value(n).trim() !== '');
      for (const n of ['semester', 'credits']) {
        const v = parseCount(value(n));
        if (v === 'invalid' || (v === null && hasScore)) fail(n, T.errCount);
      }
      // Only a new or changed code is checked, so older duplicates stay editable.
      const code = sameCode(value('code'));
      if (code && code !== sameCode(current?.code ?? '')) {
        const taken = state.subjects.find((s) => s.id !== current?.id && sameCode(s.code) === code);
        if (taken) fail('code', T.errCodeUsed(taken.name));
      }
      if (!ok) return;
      if (!current) {
        store.saveSubject(read());
      } else {
        if (!state.subjects.some((s) => s.id === current.id)) {
          gone.textContent = T.errGone;
          return;
        }
        const changes = changedFields(read());
        if (Object.keys(changes).length) store.updateSubject(current.id, changes);
      }
      go('#/subjects');
    };

    const gone = h('p', { class: 'error', role: 'alert' });
    const form = h('form', { novalidate: true, onsubmit: save, oninput: update, onchange: update },
      nameField,
      h('div', { class: 'three' },
        field('code', T.code, current?.code ?? ''),
        field('semester', T.semesterField, num(current?.semester ?? null), { inputmode: 'numeric' }),
        field('credits', T.creditsField, num(current?.credits ?? null), { inputmode: 'numeric' })),
      h('label', { class: 'check' }, finalOnly, T.finalOnly),
      h('div', { class: 'two' }, midtermField, finalField),
      h('div', { class: 'result' }, h('span', {}, T.score), h('span', { class: 'mark' }, flag, preview)),
      gone,
      h('button', { class: 'primary', type: 'submit' }, T.save),
      current ? h('button', {
        class: 'danger', type: 'button',
        onclick: () => {
          if (!confirm(T.confirmRemove)) return;
          store.deleteSubject(current.id);
          go('#/subjects');
        },
      }, T.remove) : null,
    );
    update();
    const opened = current ? read() : null;
    /** Only these are written, so edits made on another device to other fields survive. */
    function changedFields(typed: SubjectInput): Partial<SubjectInput> {
      return Object.fromEntries(Object.entries(typed)
        .filter(([key, v]) => v !== opened![key as keyof SubjectInput]));
    }
    return h('main', {},
      h('header', { class: 'top' },
        h('a', { class: 'back', href: '#/subjects' }, T.back),
        h('h1', {}, current ? T.editSubject : T.addSubject)),
      form);
  };
}
