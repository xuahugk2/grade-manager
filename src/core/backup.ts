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

/** Vietnamese letters can be typed composed or decomposed; both have to compare equal. */
const tidy = (text: string) => text.trim().normalize('NFC');
const norm = (text: string) => tidy(text).toLocaleLowerCase('vi');

function sameName(a: SubjectInput, b: SubjectInput): boolean {
  if (norm(a.name) !== norm(b.name)) return false;
  return a.semester === null || b.semester === null || a.semester === b.semester;
}

/** Codes used by differently named subjects, which therefore cannot identify one. */
function ambiguousCodes(...lists: SubjectInput[][]): Set<string> {
  const found = new Set<string>();
  for (const list of lists) {
    const names = new Map<string, string>();
    for (const s of list) {
      const code = norm(s.code);
      if (!code) continue;
      if (names.has(code) && names.get(code) !== norm(s.name)) found.add(code);
      names.set(code, norm(s.name));
    }
  }
  return found;
}

function findMatch<T extends SubjectInput>(list: T[], next: SubjectInput, ambiguous: Set<string>): number {
  const exact = list.findIndex((s) => sameName(s, next) && (!norm(s.code) || !norm(next.code) || norm(s.code) === norm(next.code)));
  if (exact >= 0) return exact;
  const code = norm(next.code);
  return code && !ambiguous.has(code) ? list.findIndex((s) => norm(s.code) === code) : -1;
}

/** Empty values in `next` keep what `base` already has. */
function merge<T extends SubjectInput>(base: T, next: SubjectInput): T {
  return {
    ...base,
    name: tidy(next.name),
    code: tidy(next.code) || base.code,
    semester: next.semester ?? base.semester,
    credits: next.credits ?? base.credits,
    midterm: next.midterm ?? base.midterm,
    final: next.final ?? base.final,
    finalOnly: next.finalOnly,
  };
}

/** Names of subjects the import would leave with a score but no credits, which GPA would silently skip. */
export function scoredWithoutCredits(plan: ImportPlan): string[] {
  return [...plan.add, ...plan.update]
    .filter((s) => s.credits === null && (s.midterm !== null || s.final !== null))
    .map((s) => s.name);
}

export function planImport(existing: Subject[], incoming: SubjectInput[]): ImportPlan {
  const add: SubjectInput[] = [];
  const updates = new Map<string, Subject>();
  const ambiguous = ambiguousCodes(existing, incoming);
  for (const next of incoming) {
    const match = existing[findMatch(existing, next, ambiguous)];
    if (match) {
      updates.set(match.id, merge(updates.get(match.id) ?? match, next));
      continue;
    }
    const i = findMatch(add, next, ambiguous);
    if (i >= 0) add[i] = merge(add[i], next);
    else add.push(merge(next, next));
  }
  const changed = [...updates.values()].filter((u) => {
    const before = existing.find((s) => s.id === u.id)!;
    return JSON.stringify(stripIds(u)) !== JSON.stringify(stripIds(before));
  });
  return { add, update: changed };
}
