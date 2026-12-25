import type { Settings, Subject } from './types';

export type SubjectInput = Omit<Subject, 'id' | 'updatedAt'>;
export type Backup = { version: 1; exportedAt: string; subjects: SubjectInput[]; settings?: Settings };
export type BackupError = 'invalidJson' | 'unsupportedVersion' | 'invalidSubject' | 'invalidSettings';
export type ImportPlan = { add: SubjectInput[]; update: Subject[] };

const stripIds = ({ name, code, semester, credits, midterm, final, finalOnly }: SubjectInput): SubjectInput =>
  ({ name, code, semester, credits, midterm, final, finalOnly });

export function toBackup(subjects: Subject[], settings: Settings, now: Date): Backup {
  return { version: 1, exportedAt: now.toISOString(), subjects: subjects.map(stripIds), settings };
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isScore = (v: unknown) => v === null || (typeof v === 'number' && v >= 0 && v <= 10);
const isCount = (v: unknown) => v === null || (Number.isInteger(v) && (v as number) >= 1);

const isSubject = (s: unknown): boolean =>
  isObject(s) && typeof s.name === 'string' && s.name.trim() !== '' && typeof s.code === 'string'
  && isCount(s.semester) && isCount(s.credits) && isScore(s.midterm) && isScore(s.final)
  && typeof s.finalOnly === 'boolean';

const isSettings = (s: unknown): boolean =>
  isObject(s) && typeof s.targetGpa === 'number' && isScore(s.targetGpa)
  && typeof s.requiredCredits === 'number' && isCount(s.requiredCredits)
  && Number.isInteger(s.midtermWeight) && (s.midtermWeight as number) >= 0 && (s.midtermWeight as number) <= 100
  && isObject(s.semesterTargets)
  && Object.values(s.semesterTargets).every((t) => typeof t === 'number' && isScore(t));

export function parseBackup(text: string): { ok: true; data: Backup } | { ok: false; error: BackupError } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalidJson' };
  }
  if (!isObject(data) || data.version !== 1) return { ok: false, error: 'unsupportedVersion' };
  if (!Array.isArray(data.subjects) || !data.subjects.every(isSubject)) return { ok: false, error: 'invalidSubject' };
  if (data.settings !== undefined && !isSettings(data.settings)) return { ok: false, error: 'invalidSettings' };
  const backup = data as unknown as Backup;
  return { ok: true, data: { ...backup, subjects: backup.subjects.map(stripIds) } };
}

const norm = (text: string) => text.trim().toLocaleLowerCase('vi');

function isSame(a: SubjectInput, b: SubjectInput): boolean {
  if (norm(a.code) && norm(b.code)) return norm(a.code) === norm(b.code);
  if (norm(a.name) !== norm(b.name)) return false;
  return a.semester === null || b.semester === null || a.semester === b.semester;
}

/** Empty values in `next` keep what `base` already has. */
function merge<T extends SubjectInput>(base: T, next: SubjectInput): T {
  return {
    ...base,
    name: next.name.trim(),
    code: next.code.trim() || base.code,
    semester: next.semester ?? base.semester,
    credits: next.credits ?? base.credits,
    midterm: next.midterm ?? base.midterm,
    final: next.final ?? base.final,
    finalOnly: next.finalOnly || base.finalOnly,
  };
}

export function planImport(existing: Subject[], incoming: SubjectInput[]): ImportPlan {
  const add: SubjectInput[] = [];
  const updates = new Map<string, Subject>();
  for (const next of incoming) {
    const match = existing.find((s) => isSame(s, next));
    if (match) {
      updates.set(match.id, merge(updates.get(match.id) ?? match, next));
      continue;
    }
    const i = add.findIndex((s) => isSame(s, next));
    if (i >= 0) add[i] = merge(add[i], next);
    else add.push(merge(next, next));
  }
  const changed = [...updates.values()].filter((u) => {
    const before = existing.find((s) => s.id === u.id)!;
    return JSON.stringify(stripIds(u)) !== JSON.stringify(stripIds(before));
  });
  return { add, update: changed };
}
