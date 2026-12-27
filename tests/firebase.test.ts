import { beforeEach, expect, test, vi } from 'vitest';

const calls = vi.hoisted(() => ({ setDoc: vi.fn(), updateDoc: vi.fn() }));
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({}), GoogleAuthProvider: class {} }));
vi.mock('firebase/firestore', () => ({
  initializeFirestore: () => ({}),
  persistentLocalCache: () => ({}),
  persistentMultipleTabManager: () => ({}),
  collection: (_: unknown, ...path: string[]) => path.join('/'),
  doc: (base: unknown, ...path: string[]) => [base, ...path].filter((p) => typeof p === 'string').join('/') || 'new',
  waitForPendingWrites: () => Promise.resolve(),
  setDoc: calls.setDoc,
  updateDoc: calls.updateDoc,
}));

const { initFirebase } = await import('../src/data/firebase');
const store = () => initFirebase().firestoreStore('me');

beforeEach(() => {
  calls.setDoc.mockReset().mockResolvedValue(undefined);
  calls.updateDoc.mockReset().mockResolvedValue(undefined);
});

// updateDoc fails on a missing document, so a subject deleted on another device stays deleted.
test('an edit sends only the changed fields with updateDoc', () => {
  store().updateSubject('x', { final: 9 });
  expect(calls.updateDoc).toHaveBeenCalledWith('users/me/subjects/x', { final: 9, updatedAt: expect.any(Number) });
  expect(calls.setDoc).not.toHaveBeenCalled();
});
test('a settings change is merged into the saved settings', () => {
  store().saveSettings({ semesterTargets: { '2': 8 } });
  expect(calls.setDoc).toHaveBeenCalledWith('users/me/meta/settings', { semesterTargets: { '2': 8 } }, { merge: true });
});
