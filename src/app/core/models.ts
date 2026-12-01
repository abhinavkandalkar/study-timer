export const MIN_SESSION_DURATION_MS = 60_000;

export const DEFAULT_SUBJECTS: readonly string[] = ['Math', 'Physics'];

export const STORAGE_KEYS = {
  SESSIONS: 'study-timer:v1:sessions',
  ACTIVE_SESSION: 'study-timer:v1:active-session',
  SUBJECTS: 'study-timer:v1:subjects',
} as const;

export type TimerStatus = 'idle' | 'running' | 'recovery-pending';

export interface StudySession {
  id: string;
  subject: string;
  subjectKey: string;
  startTimeMs: number;
  durationMs: number;
}

export interface ActiveSessionSnapshot {
  subject: string;
  startTimeMs: number;
  accumulatedElapsedMs: number;
  lastActiveAtMs: number;
}

export interface SessionFeedback {
  type: 'info' | 'success' | 'error';
  message: string;
}

export type StopResult =
  | { logged: true; session: StudySession }
  | { logged: false; durationMs: number };

export interface SubjectTotal {
  subjectKey: string;
  subject: string;
  totalDurationMs: number;
  totalHours: number;
  sessionCount: number;
}

export interface WeekRange {
  weekStartMs: number;
  weekEndMs: number;
  weekEndExclusiveMs: number;
  isCurrentWeek: boolean;
}

export interface WeeklySummary {
  week: WeekRange;
  subjects: SubjectTotal[];
  totalDurationMs: number;
  totalHours: number;
  isEmpty: boolean;
}

/** Trims surrounding whitespace from a subject name while preserving its display casing. */
export function normalizeSubject(rawSubject: string): string {
  return rawSubject.trim();
}

/** Normalizes a subject name into a trimmed, lowercase grouping key. */
export function normalizeSubjectKey(rawSubject: string): string {
  return rawSubject.trim().toLowerCase();
}
