import { vi } from 'vitest';
import { memoryStore } from '../src/data/memoryStore';
import type { Settings, Subject } from '../src/core/types';
import { mountApp } from '../src/ui/app';

export function start(hash: string, subjects: Subject[] = [], settings?: Settings) {
  location.hash = hash;
  document.body.innerHTML = '';
  const root = document.body.appendChild(document.createElement('div'));
  const store = memoryStore({ subjects, settings });
  const save = vi.spyOn(store, 'saveSubject');
  const update = vi.spyOn(store, 'updateSubject');
  const remove = vi.spyOn(store, 'deleteSubject');
  const saveSettings = vi.spyOn(store, 'saveSettings');
  const applyImport = vi.spyOn(store, 'applyImport');
  mountApp(root, store, { signOut: () => {} });
  return { root, store, save, update, remove, saveSettings, applyImport, text: () => root.textContent! };
}
export const field = (root: HTMLElement, name: string) => root.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
export const type = (input: HTMLInputElement, value: string, event = 'input') => {
  input.value = value;
  input.dispatchEvent(new Event(event, { bubbles: true }));
};
export const click = (root: HTMLElement, label: string) =>
  [...root.querySelectorAll<HTMLElement>('button, a')].find((e) => e.textContent === label)!.click();
