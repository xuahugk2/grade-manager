import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  clearIndexedDbPersistence, collection, deleteDoc, doc, initializeFirestore, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, setDoc, terminate, updateDoc, waitForPendingWrites, writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SETTINGS, type Settings, type Subject } from '../core/types';
import { firebaseConfig } from './firebaseConfig';
import type { Store } from './store';
import { syncTracker } from './syncStatus';

export function initFirebase() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });

  function firestoreStore(uid: string): Store {
    const subjects = collection(db, 'users', uid, 'subjects');
    const settingsDoc = doc(db, 'users', uid, 'meta', 'settings');
    let denied = () => {};
    let changed = () => {};
    const sync = syncTracker(() => waitForPendingWrites(db), () => changed());
    const report = (error: { code?: string }) => {
      if (error.code === 'permission-denied') denied();
      else {
        console.error(error);
        sync.fail();
      }
    };
    return {
      watch(onState, onDenied) {
        denied = onDenied;
        let list: Subject[] | undefined;
        let settings: Settings | undefined;
        // Emit only once both have arrived, so defaults never stand in for saved settings.
        const emit = () => { if (list && settings) onState({ subjects: list, settings, sync: sync.status() }); };
        changed = emit;
        sync.track();
        const stopSubjects = onSnapshot(subjects, (snap) => {
          list = snap.docs.map((d) => ({ ...(d.data() as Omit<Subject, 'id'>), id: d.id }));
          emit();
        }, report);
        const stopSettings = onSnapshot(settingsDoc, (snap) => {
          settings = { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<Settings> | undefined) };
          emit();
        }, report);
        return () => { changed = () => {}; stopSubjects(); stopSettings(); };
      },
      saveSubject(subject) {
        setDoc(doc(subjects), { ...subject, updatedAt: Date.now() }).catch(report);
        sync.track();
      },
      updateSubject(id, changes) {
        updateDoc(doc(subjects, id), { ...changes, updatedAt: Date.now() }).catch(report);
        sync.track();
      },
      deleteSubject(id) {
        deleteDoc(doc(subjects, id)).catch(report);
        sync.track();
      },
      saveSettings(changes) {
        setDoc(settingsDoc, changes, { merge: true }).catch(report);
        sync.track();
      },
      applyImport(plan, settings) {
        const writes = [
          ...plan.update.map(({ id, ...data }) => ({ ref: doc(subjects, id), data })),
          ...plan.add.map((data) => ({ ref: doc(subjects), data })),
        ];
        // A batch holds at most 500 writes.
        for (let i = 0; i < writes.length; i += 400) {
          const batch = writeBatch(db);
          writes.slice(i, i + 400).forEach((w) => batch.set(w.ref, { ...w.data, updatedAt: Date.now() }));
          batch.commit().catch(report);
        }
        if (settings) setDoc(settingsDoc, settings).catch(report);
        sync.track();
      },
    };
  }

  return {
    firestoreStore,
    onUser: (cb: (uid: string | null) => void) => onAuthStateChanged(auth, (user) => cb(user?.uid ?? null)),
    signIn: async () => { await signInWithPopup(auth, new GoogleAuthProvider()); },
    /** Clears the offline copy so the next person on this device cannot read it. */
    async signOutAndClear(confirmLoss: () => boolean) {
      const synced = await Promise.race([
        waitForPendingWrites(db).then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
      ]);
      if (!synced && !confirmLoss()) return;
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(console.error);
      location.reload();
    },
  };
}
