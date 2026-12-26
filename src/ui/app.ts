import type { State, Store } from '../data/store';
import { h } from './dom';
import { editScreen } from './edit';
import { overviewScreen } from './overview';
import type { Screen } from './screen';
import { settingsScreen } from './settings';
import { subjectsScreen } from './subjects';
import { T } from './text';

const TABS = [
  ['#/', T.tabs.overview, 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  ['#/subjects', T.tabs.subjects, 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11'],
  ['#/settings', T.tabs.settings, 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6'],
];
let dispose = () => {};

function icon(d: string): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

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
  let dismissed = 0;

  // Lives outside the screens so it can change while a form is being typed in.
  const syncText = h('span', {});
  const dismiss = h('button', { type: 'button', onclick: () => {
    dismissed = state?.sync?.failures ?? 0;
    showSync();
  } }, T.dismiss);
  const banner = h('div', { class: 'sync', role: 'status', hidden: true }, syncText, dismiss);
  const showSync = () => {
    const failed = (state?.sync?.failures ?? 0) > dismissed;
    const pending = state?.sync?.pending ?? false;
    banner.hidden = !failed && !pending;
    banner.classList.toggle('failed', failed);
    syncText.textContent = failed ? T.syncFailed : pending ? T.syncPending : '';
    dismiss.hidden = !failed;
  };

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
      nodes.push(h('nav', {}, ...TABS.map(([href, label, path]) =>
        h('a', href === tab ? { href, 'aria-current': 'page' } : { href }, icon(path), label))));
    }
    showSync();
    root.replaceChildren(banner, ...nodes);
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
      else showSync();
    },
    () => { denied = true; render(); },
  );
  dispose = () => { stop(); window.removeEventListener('hashchange', onHash); };
  return dispose;
}
