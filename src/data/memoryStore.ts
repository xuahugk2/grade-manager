import { applySettings, DEFAULT_SETTINGS } from '../core/types';
import type { State, Store } from './store';

export function memoryStore(initial: Partial<State> = {}): Store {
  let state: State = { subjects: initial.subjects ?? [], settings: initial.settings ?? DEFAULT_SETTINGS };
  let listener: ((s: State) => void) | null = null;
  let nextId = 1;
  const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    listener?.(state);
  };
  const store: Store = {
    watch(onState) {
      listener = onState;
      onState(state);
      return () => { listener = null; };
    },
    saveSubject(input) {
      set({ subjects: [...state.subjects, { ...input, id: `local-${nextId++}`, updatedAt: Date.now() }] });
    },
    updateSubject(id, changes) {
      set({ subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...changes, updatedAt: Date.now() } : s)) });
    },
    deleteSubject(id) {
      set({ subjects: state.subjects.filter((s) => s.id !== id) });
    },
    saveSettings(changes) {
      set({ settings: applySettings(state.settings, changes) });
    },
    applyImport(plan, settings) {
      plan.update.forEach(({ id, ...changes }) => store.updateSubject(id, changes));
      plan.add.forEach((s) => store.saveSubject(s));
      if (settings) set({ settings });
    },
  };
  return store;
}
