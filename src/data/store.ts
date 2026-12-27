import type { ImportPlan, SubjectInput } from '../core/backup';
import type { Settings, Subject } from '../core/types';
import type { SyncStatus } from './syncStatus';

export type State = { subjects: Subject[]; settings: Settings; sync?: SyncStatus };

/** Writes return nothing on purpose: offline, a Firestore write does not settle. */
export interface Store {
  watch(onState: (state: State) => void, onDenied: () => void): () => void;
  /** Adds a new subject. */
  saveSubject(subject: SubjectInput): void;
  /** Writes only `changes`, and never brings a deleted subject back. */
  updateSubject(id: string, changes: Partial<SubjectInput>): void;
  deleteSubject(id: string): void;
  saveSettings(changes: Partial<Settings>): void;
  applyImport(plan: ImportPlan, settings?: Settings): void;
}
