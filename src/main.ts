import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/700.css';
import { firebaseConfig } from './data/firebaseConfig';
import { memoryStore } from './data/memoryStore';
import { mountApp } from './ui/app';
import { h } from './ui/dom';
import { loginScreen } from './ui/login';
import { T } from './ui/text';
import './ui/styles.css';

const root = document.getElementById('app')!;
const message = (text: string) => root.replaceChildren(h('main', { class: 'center' }, h('p', {}, text)));

async function start() {
  if (!firebaseConfig.apiKey) {
    // Local try-out without Firebase: data lives only until the page is reloaded.
    if (import.meta.env.DEV) mountApp(root, memoryStore(), { signOut: () => location.reload() });
    else message(T.notConfigured);
    return;
  }
  message(T.loading);
  const { initFirebase } = await import('./data/firebase');
  const firebase = initFirebase();
  let dispose = () => {};
  firebase.onUser((uid) => {
    dispose();
    dispose = () => {};
    if (!uid) {
      root.replaceChildren(loginScreen(firebase.signIn));
      return;
    }
    dispose = mountApp(root, firebase.firestoreStore(uid), {
      signOut: () => { void firebase.signOutAndClear(() => confirm(T.confirmUnsynced)); },
    });
  });
}

void start();
