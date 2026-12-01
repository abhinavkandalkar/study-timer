import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Clock } from '../core/clock';
import {
  ActiveSessionSnapshot,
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
const HEARTBEAT_INTERVAL_MS = 5_000;

@Injectable({ providedIn: 'root' })
export class SessionService implements OnDestroy {
  private readonly clock = inject(Clock);
  private readonly storage = inject(StorageService);

  private readonly _status = signal<TimerStatus>('idle');
  private readonly _activeSubject = signal<string | null>(null);
  private readonly _startTimeMs = signal<number | null>(null);
  private readonly _elapsedMs = signal<number>(0);
  private readonly _pendingRecovery = signal<ActiveSessionSnapshot | null>(null);
  private readonly _sessions = signal<readonly StudySession[]>(this.loadSessions());
  private readonly _subjects = signal<readonly string[]>(this.loadSubjects());
  private readonly _feedback = signal<SessionFeedback | null>(null);

  readonly status = this._status.asReadonly();
  readonly activeSubject = this._activeSubject.asReadonly();
  readonly startTimeMs = this._startTimeMs.asReadonly();
  readonly elapsedMs = this._elapsedMs.asReadonly();
  readonly pendingRecovery = this._pendingRecovery.asReadonly();
  readonly sessions = this._sessions.asReadonly();
  readonly subjects = this._subjects.asReadonly();
  readonly feedback = this._feedback.asReadonly();

  private accumulatedBeforeRunMs = 0;
  private runSegmentStartMs: number | null = null;
  private tickTimerId: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimerId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    const snapshot = this.loadActiveSnapshot();
    if (snapshot) {
      this._pendingRecovery.set(snapshot);
      this._status.set('recovery-pending');
      this._activeSubject.set(snapshot.subject);
      this._startTimeMs.set(snapshot.startTimeMs);
      this._elapsedMs.set(snapshot.accumulatedElapsedMs);
    }
  }

  start(rawSubject: string): boolean {
    if (this._status() !== 'idle') {
      this._feedback.set({
        type: 'error',
        message:
          this._status() === 'recovery-pending'
            ? 'Resolve the unfinished session before starting a new one.'
            : 'A study session is already active. Finish it before starting another.',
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

    this.beginRunningSegment(subject, this.clock.now(), 0);
    return true;
  }

  stop(): StopResult {
    if (this._status() !== 'running') {
      return { logged: false, durationMs: 0 };
    }

    const durationMs = this.computeElapsedMs();
    const subject = this._activeSubject() ?? '';
    const startTimeMs = this._startTimeMs() ?? this.clock.now();

    return this.finalizeSession(subject, startTimeMs, durationMs);
  }

  flushHeartbeat(): void {
    this.persistActiveSnapshot();
  }

  private persistActiveSnapshot(): void {
    if (this._status() !== 'running') {
      return;
    }
    const subject = this._activeSubject();
    const startTimeMs = this._startTimeMs();
    if (!subject || startTimeMs === null) {
      return;
    }

    const snapshot: ActiveSessionSnapshot = {
      subject,
      startTimeMs,
      accumulatedElapsedMs: this.computeElapsedMs(),
      lastActiveAtMs: this.clock.now(),
    };
    this.storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, snapshot);
  }

  recoverSave(): StopResult {
    const snapshot = this._pendingRecovery();
    if (this._status() !== 'recovery-pending' || !snapshot) {
      return { logged: false, durationMs: 0 };
    }

    return this.finalizeSession(snapshot.subject, snapshot.startTimeMs, snapshot.accumulatedElapsedMs);
  }

  recoverResume(): void {
    const snapshot = this._pendingRecovery();
    if (this._status() !== 'recovery-pending' || !snapshot) {
      return;
    }

    this.beginRunningSegment(snapshot.subject, snapshot.startTimeMs, snapshot.accumulatedElapsedMs);
  }

  recoverDiscard(): void {
    if (this._status() !== 'recovery-pending') {
      return;
    }

    this.resetToIdle();
    this._feedback.set(null);
  }

  clearFeedback(): void {
    this._feedback.set(null);
  }

  ngOnDestroy(): void {
    this.stopTimers();
  }

  private beginRunningSegment(
    subject: string,
    startTimeMs: number,
    accumulatedElapsedMs: number,
  ): void {
    this.accumulatedBeforeRunMs = accumulatedElapsedMs;
    this.runSegmentStartMs = this.clock.now();

    this._pendingRecovery.set(null);
    this._activeSubject.set(subject);
    this._startTimeMs.set(startTimeMs);
    this._elapsedMs.set(accumulatedElapsedMs);
    this._status.set('running');
    this._feedback.set(null);

    this.registerSubject(subject);
    this.persistActiveSnapshot();
    this.startTimers();
  }

  private finalizeSession(subject: string, startTimeMs: number, durationMs: number): StopResult {
    this.resetToIdle();

    if (durationMs < MIN_SESSION_DURATION_MS) {
      this._feedback.set({
        type: 'info',
        message: 'Sessions shorter than 1 minute are not logged.',
      });
      return { logged: false, durationMs };
    }

    this.registerSubject(subject);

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

  private resetToIdle(): void {
    this.stopTimers();
    this.accumulatedBeforeRunMs = 0;
    this.runSegmentStartMs = null;

    this._pendingRecovery.set(null);
    this._status.set('idle');
    this._activeSubject.set(null);
    this._startTimeMs.set(null);
    this._elapsedMs.set(0);
    this.storage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
  }

  private computeElapsedMs(): number {
    if (this.runSegmentStartMs === null) {
      return this.accumulatedBeforeRunMs;
    }
    return Math.max(0, this.accumulatedBeforeRunMs + (this.clock.now() - this.runSegmentStartMs));
  }

  private startTimers(): void {
    this.stopTimers();
    this.tickTimerId = setInterval(() => {
      this._elapsedMs.set(this.computeElapsedMs());
    }, TICK_INTERVAL_MS);
    this.heartbeatTimerId = setInterval(() => {
      this.flushHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopTimers(): void {
    if (this.tickTimerId !== null) {
      clearInterval(this.tickTimerId);
      this.tickTimerId = null;
    }
    if (this.heartbeatTimerId !== null) {
      clearInterval(this.heartbeatTimerId);
      this.heartbeatTimerId = null;
    }
  }

  private loadActiveSnapshot(): ActiveSessionSnapshot | null {
    const raw = this.storage.getItem<unknown>(STORAGE_KEYS.ACTIVE_SESSION, null);
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const candidate = raw as Partial<ActiveSessionSnapshot>;
    const subject = typeof candidate.subject === 'string' ? normalizeSubject(candidate.subject) : '';
    if (
      !subject ||
      typeof candidate.startTimeMs !== 'number' ||
      typeof candidate.accumulatedElapsedMs !== 'number' ||
      typeof candidate.lastActiveAtMs !== 'number'
    ) {
      return null;
    }
    return {
      subject,
      startTimeMs: candidate.startTimeMs,
      accumulatedElapsedMs: Math.max(0, candidate.accumulatedElapsedMs),
      lastActiveAtMs: candidate.lastActiveAtMs,
    };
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
