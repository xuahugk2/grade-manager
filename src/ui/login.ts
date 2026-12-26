import { dial } from './dial';
import { h } from './dom';
import { T } from './text';

export function loginScreen(signIn: () => Promise<void>): HTMLElement {
  const error = h('p', { class: 'error', role: 'alert' });
  const art = dial(7.5, 9, T.appName);
  art.setAttribute('aria-hidden', 'true');
  return h('main', { class: 'login' },
    h('div', { class: 'dial' }, art),
    h('h1', {}, T.appName),
    h('p', {}, T.signInHint),
    error,
    h('button', { class: 'accent', onclick: () => {
      error.textContent = '';
      signIn().catch((e) => { console.error(e); error.textContent = T.signInFailed; });
    } }, T.signIn));
}
