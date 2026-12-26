import type { ImportPlan, SubjectInput } from '../core/backup';
import type { Settings, Subject } from '../core/types';
import type { SyncStatus } from './syncStatus';

export type State = { subjects: Subject[]; settings: Settings; sync?: SyncStatus };

/** Writes return nothing on purpose: offline, a Firestore write does not settle. */
export interface Store {
  watch(onState: (state: State) => void, onDenied: () => void): () => void;
  saveSubject(subject: SubjectInput & { id?: string }): void;
  deleteSubject(id: string): void;
  saveSettings(settings: Settings): void;
  applyImport(plan: ImportPlan, settings?: Settings): void;
}
