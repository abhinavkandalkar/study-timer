import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Clock } from '../core/clock';
import {
  DEFAULT_SUBJECTS,
  MIN_SESSION_DURATION_MS,
  normalizeSubject,
  normalizeSubjectKey,
  SessionFeedback,
  StopResult,
  STORAGE_KEYS,
  StudySession,
  TimerStatus,
} from '../core/models';
import { StorageService } from './storage.service';

const TICK_INTERVAL_MS = 1_000;

@Injectable({ providedIn: 'root' })
export class SessionService implements OnDestroy {
  private readonly clock = inject(Clock);
  private readonly storage = inject(StorageService);

  private readonly _status = signal<TimerStatus>('idle');
  private readonly _activeSubject = signal<string | null>(null);
  private readonly _startTimeMs = signal<number | null>(null);
  private readonly _elapsedMs = signal<number>(0);
  private readonly _sessions = signal<readonly StudySession[]>(this.loadSessions());
  private readonly _subjects = signal<readonly string[]>(this.loadSubjects());
  private readonly _feedback = signal<SessionFeedback | null>(null);

  readonly status = this._status.asReadonly();
  readonly activeSubject = this._activeSubject.asReadonly();
  readonly startTimeMs = this._startTimeMs.asReadonly();
  readonly elapsedMs = this._elapsedMs.asReadonly();
  readonly sessions = this._sessions.asReadonly();
  readonly subjects = this._subjects.asReadonly();
  readonly feedback = this._feedback.asReadonly();

  private accumulatedBeforeRunMs = 0;
  private runSegmentStartMs: number | null = null;
  private tickTimerId: ReturnType<typeof setInterval> | null = null;

  start(rawSubject: string): boolean {
    if (this._status() !== 'idle') {
      this._feedback.set({
        type: 'error',
        message: 'A study session is already active. Finish it before starting another.',
      });
      return false;
    }

    const subject = normalizeSubject(rawSubject);
    if (!subject) {
      this._feedback.set({
        type: 'error',
        message: 'Please select or enter a subject before starting.',
      });
      return false;
    }

    const now = this.clock.now();
    this.accumulatedBeforeRunMs = 0;
    this.runSegmentStartMs = now;

    this._activeSubject.set(subject);
    this._startTimeMs.set(now);
    this._elapsedMs.set(0);
    this._status.set('running');
    this._feedback.set(null);

    this.registerSubject(subject);
    this.startTickInterval();
    return true;
  }

  stop(): StopResult {
    if (this._status() !== 'running') {
      return { logged: false, durationMs: 0 };
    }

    const durationMs = this.computeElapsedMs();
    const subject = this._activeSubject() ?? '';
    const startTimeMs = this._startTimeMs() ?? this.clock.now();

    this.stopTickInterval();
    this.accumulatedBeforeRunMs = 0;
    this.runSegmentStartMs = null;

    this._status.set('idle');
    this._activeSubject.set(null);
    this._startTimeMs.set(null);
    this._elapsedMs.set(0);

    if (durationMs < MIN_SESSION_DURATION_MS) {
      this._feedback.set({
        type: 'info',
        message: 'Sessions shorter than 1 minute are not logged.',
      });
      return { logged: false, durationMs };
    }

    const session: StudySession = {
      id: this.createSessionId(startTimeMs),
      subject,
      subjectKey: normalizeSubjectKey(subject),
      startTimeMs,
      durationMs,
    };

    const updatedSessions = [...this._sessions(), session];
    this._sessions.set(updatedSessions);
    this.storage.setItem(STORAGE_KEYS.SESSIONS, updatedSessions);
    this._feedback.set({
      type: 'success',
      message: `Logged ${subject} study session.`,
    });

    return { logged: true, session };
  }

  clearFeedback(): void {
    this._feedback.set(null);
  }

  ngOnDestroy(): void {
    this.stopTickInterval();
  }

  private computeElapsedMs(): number {
    if (this.runSegmentStartMs === null) {
      return this.accumulatedBeforeRunMs;
    }
    return Math.max(0, this.accumulatedBeforeRunMs + (this.clock.now() - this.runSegmentStartMs));
  }

  private startTickInterval(): void {
    this.stopTickInterval();
    this.tickTimerId = setInterval(() => {
      this._elapsedMs.set(this.computeElapsedMs());
    }, TICK_INTERVAL_MS);
  }

  private stopTickInterval(): void {
    if (this.tickTimerId !== null) {
      clearInterval(this.tickTimerId);
      this.tickTimerId = null;
    }
  }

  private loadSessions(): StudySession[] {
    const stored = this.storage.getItem<unknown>(STORAGE_KEYS.SESSIONS, []);
    return Array.isArray(stored) ? (stored as StudySession[]) : [];
  }

  private loadSubjects(): string[] {
    const stored = this.storage.getItem<unknown>(STORAGE_KEYS.SUBJECTS, []);
    const customSubjects = Array.isArray(stored)
      ? stored.filter((item): item is string => typeof item === 'string')
      : [];
    return this.deduplicateSubjects([...DEFAULT_SUBJECTS, ...customSubjects]);
  }

  private registerSubject(subject: string): void {
    const updated = this.deduplicateSubjects([...this._subjects(), subject]);
    if (updated.length !== this._subjects().length) {
      this._subjects.set(updated);
      this.storage.setItem(STORAGE_KEYS.SUBJECTS, updated);
    }
  }

  private deduplicateSubjects(candidates: readonly string[]): string[] {
    const seenKeys = new Set<string>();
    const result: string[] = [];

    for (const candidate of candidates) {
      const cleaned = normalizeSubject(candidate);
      const key = normalizeSubjectKey(cleaned);
      if (!key || seenKeys.has(key)) {
        continue;
      }
      seenKeys.add(key);
      result.push(cleaned);
    }
    return result;
  }

  private createSessionId(startTimeMs: number): string {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    return `${startTimeMs}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
