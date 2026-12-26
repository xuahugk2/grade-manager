import { DEFAULT_SETTINGS } from '../core/types';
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
      const saved = { ...input, id: input.id ?? `local-${nextId++}`, updatedAt: Date.now() };
      const exists = state.subjects.some((s) => s.id === saved.id);
      set({ subjects: exists ? state.subjects.map((s) => (s.id === saved.id ? saved : s)) : [...state.subjects, saved] });
    },
    deleteSubject(id) {
      set({ subjects: state.subjects.filter((s) => s.id !== id) });
    },
    saveSettings(settings) {
      set({ settings });
    },
    applyImport(plan, settings) {
      plan.update.forEach((s) => store.saveSubject(s));
      plan.add.forEach((s) => store.saveSubject(s));
      if (settings) set({ settings });
    },
  };
  return store;
}
