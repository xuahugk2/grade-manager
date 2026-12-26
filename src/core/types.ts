export type Subject = {
  id: string;
  name: string;
  code: string;
  semester: number | null;
  credits: number | null;
  midterm: number | null;
  final: number | null;
  finalOnly: boolean;
  updatedAt: number;
};

export type Settings = {
  targetGpa: number;
  /** Percent, 0..100. The final exam gets the rest. */
  midtermWeight: number;
  semesterTargets: Record<string, number>;
};

export const DEFAULT_SEMESTER_TARGET = 8;
export const DEFAULT_SETTINGS: Settings = {
  targetGpa: 8, midtermWeight: 40, semesterTargets: {},
};
