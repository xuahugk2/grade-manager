import { PASS_SCORE, rankOf, subjectScore, type Rank } from './grades';
import { DEFAULT_SEMESTER_TARGET, type Settings, type Subject } from './types';

export type RequiredAverage =
  | { kind: 'need'; value: number; remaining: number }
  | { kind: 'impossible' }
  | { kind: 'done' };

export type SemesterSummary = {
  semester: number | null;
  subjects: Subject[];
  gpa: number | null;
  complete: boolean;
  rank: Rank | null;
  target: number | null;
  met: boolean | null;
};

/** Sums in tenths of a point so that no floating error builds up. */
function totals(subjects: Subject[], weight: number, passedOnly = false) {
  let tenths = 0;
  let credits = 0;
  for (const s of subjects) {
    const score = subjectScore(s, weight);
    if (score === null || s.credits === null || (passedOnly && score < PASS_SCORE)) continue;
    tenths += Math.round(score * 10) * s.credits;
    credits += s.credits;
  }
  return { tenths, credits };
}

export function gpa(subjects: Subject[], weight: number): number | null {
  const { tenths, credits } = totals(subjects, weight);
  return credits ? Math.floor((tenths * 20 + credits) / (2 * credits)) / 100 : null;
}

export function completedCredits(subjects: Subject[], weight: number): number {
  return totals(subjects, weight, true).credits;
}

/** Every listed subject has to be completed. */
export function requiredCredits(subjects: Subject[]): number {
  return subjects.reduce((sum, s) => sum + (s.credits ?? 0), 0);
}

export function requiredAverage(subjects: Subject[], settings: Settings): RequiredAverage {
  const { tenths, credits } = totals(subjects, settings.midtermWeight, true);
  const required = requiredCredits(subjects);
  const remaining = required - credits;
  if (remaining <= 0) return { kind: 'done' };
  // Hundredths of a point, in integers, so that exactly 10 is not mistaken for more.
  const points = Math.round(settings.targetGpa * 100) * required - tenths * 10;
  if (points > 1000 * remaining) return { kind: 'impossible' };
  return { kind: 'need', remaining, value: Math.max(0, Math.round(points / remaining)) / 100 };
}

export function semesterSummaries(subjects: Subject[], settings: Settings): SemesterSummary[] {
  const groups = new Map<number | null, Subject[]>();
  for (const s of subjects) groups.set(s.semester, [...(groups.get(s.semester) ?? []), s]);
  return [...groups]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([semester, list]) => {
      const average = gpa(list, settings.midtermWeight);
      const complete = list.every((s) => subjectScore(s, settings.midtermWeight) !== null);
      const target = semester === null ? null : settings.semesterTargets[semester] ?? DEFAULT_SEMESTER_TARGET;
      const judged = semester !== null && complete && average !== null;
      return {
        semester, subjects: list, gpa: average, complete, target,
        rank: judged ? rankOf(average) : null,
        met: judged && target !== null ? average >= target : null,
      };
    });
}
