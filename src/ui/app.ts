import type { State, Store } from '../data/store';
import { h } from './dom';
import { editScreen } from './edit';
import { overviewScreen } from './overview';
import type { Screen } from './screen';
import { settingsScreen } from './settings';
import { subjectsScreen } from './subjects';
import { T } from './text';

const TABS = [['#/', T.tabs.overview], ['#/subjects', T.tabs.subjects], ['#/settings', T.tabs.settings]];
let dispose = () => {};

function route(hash: string): { screen: Screen; tab: string | null } {
  if (hash === '#/subjects') return { screen: subjectsScreen, tab: '#/subjects' };
  if (hash === '#/settings') return { screen: settingsScreen, tab: '#/settings' };
  const id = /^#\/subjects\/(.+)$/.exec(hash)?.[1];
  if (id) return { screen: editScreen(id === 'new' ? null : id), tab: null };
  return { screen: overviewScreen, tab: '#/' };
}

export function mountApp(root: HTMLElement, store: Store, options: { signOut(): void }): () => void {
  dispose();
  let state: State | null = null;
  let shown: string | null = null;
  let denied = false;

  const render = () => {
    if (denied) {
      root.replaceChildren(h('main', { class: 'center' }, h('p', {}, T.denied),
        h('button', { class: 'primary', onclick: options.signOut }, T.signOut)));
      return;
    }
    if (!state) {
      root.replaceChildren(h('main', { class: 'center' }, h('p', {}, T.loading)));
      return;
    }
    shown = location.hash;
    const { screen, tab } = route(location.hash);
    const go = (hash: string) => { location.hash = hash; render(); };
    const nodes = [screen({ store, state, go, signOut: options.signOut })];
    if (tab) {
      nodes.push(h('nav', {}, ...TABS.map(([href, label]) =>
        h('a', href === tab ? { href, 'aria-current': 'page' } : { href }, label))));
    }
    root.replaceChildren(...nodes);
  };

  const onHash = () => { if (location.hash !== shown) render(); };
  /** A sync from another device must not wipe what is being typed. */
  const busy = () => root.querySelector('form') !== null
    || (document.activeElement instanceof HTMLInputElement && root.contains(document.activeElement));

  window.addEventListener('hashchange', onHash);
  render();
  const stop = store.watch(
    (next) => {
      const first = state === null;
      const current = state;
      if (current) Object.assign(current, next);
      else state = { ...next };
      if (first || !busy()) render();
    },
    () => { denied = true; render(); },
  );
  dispose = () => { stop(); window.removeEventListener('hashchange', onHash); };
  return dispose;
}
