import type { Subject } from '../src/core/types';

export const subject = (patch: Partial<Subject> = {}): Subject => ({
  id: '1', name: 'Sample', code: '', semester: 1, credits: 2,
  midterm: null, final: null, finalOnly: false, updatedAt: 0, ...patch,
});
export const scored = (score: number | null, credits: number | null, semester: number | null = 1, id = `${Math.random()}`) =>
  subject({ id, final: score, credits, semester, finalOnly: true });
