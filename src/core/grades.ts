import type { Subject } from './types';

export const PASS_SCORE = 4;
export type Rank = 'excellent' | 'veryGood' | 'good' | 'average' | 'weak' | 'poor';

export function parseScore(text: string): number | null | 'invalid' {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (!/^\d{1,2}([.,]\d{1,2})?$/.test(trimmed)) return 'invalid';
  const value = Number(trimmed.replace(',', '.'));
  return value <= 10 ? value : 'invalid';
}

export function formatNum(n: number | null, digits: number): string {
  return n === null ? '—' : n.toFixed(digits).replace('.', ',');
}

/** Integer arithmetic so that exact halves such as 7.45 round up. */
export function subjectScore(s: Subject, midtermWeight: number): number | null {
  if (s.final === null) return null;
  const final = Math.round(s.final * 100);
  if (s.finalOnly) return Math.floor((final + 5) / 10) / 10;
  if (s.midterm === null) return null;
  const midterm = Math.round(s.midterm * 100);
  return Math.floor((midterm * midtermWeight + final * (100 - midtermWeight) + 500) / 1000) / 10;
}

export function rankOf(gpa: number): Rank {
  if (gpa >= 9) return 'excellent';
  if (gpa >= 8) return 'veryGood';
  if (gpa >= 7) return 'good';
  if (gpa >= 5) return 'average';
  if (gpa >= 4) return 'weak';
  return 'poor';
}
