import { h } from './dom';
import { T } from './text';

export function loginScreen(signIn: () => Promise<void>): HTMLElement {
  const error = h('p', { class: 'error', role: 'alert' });
  return h('main', { class: 'login' },
    h('h1', {}, T.appName),
    h('p', {}, T.signInHint),
    error,
    h('button', { class: 'primary', onclick: () => {
      error.textContent = '';
      signIn().catch((e) => { console.error(e); error.textContent = T.signInFailed; });
    } }, T.signIn));
}
