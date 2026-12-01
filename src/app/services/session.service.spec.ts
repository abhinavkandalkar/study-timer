import { TestBed } from '@angular/core/testing';
import { Clock, FakeClock } from '../core/clock';
import {
  ActiveSessionSnapshot,
  DEFAULT_SUBJECTS,
  MIN_SESSION_DURATION_MS,
  STORAGE_KEYS,
  StudySession,
} from '../core/models';
import { SessionService } from './session.service';
import { STORAGE_BACKEND } from './storage.service';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

function setupSessionService(clock: FakeClock, storage: Storage): SessionService {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: Clock, useValue: clock },
      { provide: STORAGE_BACKEND, useValue: storage },
    ],
  });
  return TestBed.inject(SessionService);
}

describe('SessionService (core start/stop flows)', () => {
  let clock: FakeClock;
  let storage: Storage;

  beforeEach(() => {
    vi.useFakeTimers();
    clock = new FakeClock(1_733_060_000_000);
    storage = createMemoryStorage();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('initializes in idle state with default starter subjects and empty sessions', () => {
    const service = setupSessionService(clock, storage);

    expect(service.status()).toBe('idle');
    expect(service.activeSubject()).toBeNull();
    expect(service.startTimeMs()).toBeNull();
    expect(service.elapsedMs()).toBe(0);
    expect(service.sessions()).toEqual([]);
    expect(service.subjects()).toEqual([...DEFAULT_SUBJECTS]);
    expect(service.feedback()).toBeNull();
  });

  it('rejects empty or whitespace-only subjects when starting a session', () => {
    const service = setupSessionService(clock, storage);

    expect(service.start('')).toBe(false);
    expect(service.status()).toBe('idle');
    expect(service.feedback()?.type).toBe('error');
    expect(service.feedback()?.message).toMatch(/subject/i);

    service.clearFeedback();
    expect(service.feedback()).toBeNull();

    expect(service.start('   \t\n  ')).toBe(false);
    expect(service.status()).toBe('idle');
    expect(service.feedback()?.type).toBe('error');
  });

  it('starts a session with trimmed subject and updates elapsedMs every second', () => {
    const service = setupSessionService(clock, storage);

    const started = service.start('  Biology  ');

    expect(started).toBe(true);
    expect(service.status()).toBe('running');
    expect(service.activeSubject()).toBe('Biology');
    expect(service.startTimeMs()).toBe(1_733_060_000_000);
    expect(service.elapsedMs()).toBe(0);

    clock.advanceBy(1_000);
    vi.advanceTimersByTime(1_000);
    expect(service.elapsedMs()).toBe(1_000);

    clock.advanceBy(4_000);
    vi.advanceTimersByTime(4_000);
    expect(service.elapsedMs()).toBe(5_000);
  });

  it('prevents starting a second session while one is already running', () => {
    const service = setupSessionService(clock, storage);
    service.start('Math');

    const secondAttempt = service.start('Physics');

    expect(secondAttempt).toBe(false);
    expect(service.status()).toBe('running');
    expect(service.activeSubject()).toBe('Math');
    expect(service.feedback()?.type).toBe('error');
  });

  it('discards sessions shorter than 1 minute without logging and sets info feedback', () => {
    const service = setupSessionService(clock, storage);
    service.start('Math');

    clock.advanceBy(MIN_SESSION_DURATION_MS - 1);
    const result = service.stop();

    expect(result).toEqual({ logged: false, durationMs: MIN_SESSION_DURATION_MS - 1 });
    expect(service.status()).toBe('idle');
    expect(service.activeSubject()).toBeNull();
    expect(service.startTimeMs()).toBeNull();
    expect(service.elapsedMs()).toBe(0);
    expect(service.sessions()).toEqual([]);
    expect(storage.getItem(STORAGE_KEYS.SESSIONS)).toBeNull();
    expect(service.feedback()?.type).toBe('info');
    expect(service.feedback()?.message).toMatch(/1 minute/i);
  });

  it('logs sessions of 1 minute or longer with subject, subjectKey, startTimeMs, and durationMs', () => {
    const service = setupSessionService(clock, storage);
    const startMs = clock.now();
    service.start('  Organic Chemistry  ');

    clock.advanceBy(MIN_SESSION_DURATION_MS);
    const result = service.stop();

    expect(result.logged).toBe(true);
    if (result.logged) {
      expect(result.session.id).toBeTruthy();
      expect(result.session.subject).toBe('Organic Chemistry');
      expect(result.session.subjectKey).toBe('organic chemistry');
      expect(result.session.startTimeMs).toBe(startMs);
      expect(result.session.durationMs).toBe(MIN_SESSION_DURATION_MS);
    }
    expect(service.status()).toBe('idle');
    expect(service.elapsedMs()).toBe(0);
    expect(service.sessions()).toHaveLength(1);
    expect(service.feedback()?.type).toBe('success');

    const storedSessions = JSON.parse(
      storage.getItem(STORAGE_KEYS.SESSIONS) ?? '[]',
    ) as StudySession[];
    expect(storedSessions).toHaveLength(1);
    expect(storedSessions[0]?.subject).toBe('Organic Chemistry');
  });

  it('persists and deduplicates subjects case-insensitively', () => {
    const service = setupSessionService(clock, storage);

    service.start('Chemistry');
    clock.advanceBy(60_000);
    service.stop();

    service.start('chemistry');
    clock.advanceBy(60_000);
    service.stop();

    service.start('  math  ');
    clock.advanceBy(60_000);
    service.stop();

    expect(service.subjects()).toEqual(['Math', 'Physics', 'Chemistry']);

    const reloaded = setupSessionService(clock, storage);
    expect(reloaded.subjects()).toEqual(['Math', 'Physics', 'Chemistry']);
    expect(reloaded.sessions()).toHaveLength(3);
  });

  it('cleans up timers safely on ngOnDestroy', () => {
    const service = setupSessionService(clock, storage);
    service.start('Physics');

    expect(() => service.ngOnDestroy()).not.toThrow();
  });
});

describe('SessionService (heartbeat & mid-session recovery)', () => {
  let clock: FakeClock;
  let storage: Storage;

  beforeEach(() => {
    vi.useFakeTimers();
    clock = new FakeClock(1_733_060_000_000);
    storage = createMemoryStorage();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('persists active session snapshot on start, periodic heartbeat, and flushHeartbeat, and clears on stop', () => {
    const service = setupSessionService(clock, storage);
    const startMs = clock.now();

    service.start('Physics');

    const initialSnapshot = JSON.parse(
      storage.getItem(STORAGE_KEYS.ACTIVE_SESSION) ?? 'null',
    ) as ActiveSessionSnapshot | null;
    expect(initialSnapshot).toEqual({
      subject: 'Physics',
      startTimeMs: startMs,
      accumulatedElapsedMs: 0,
      lastActiveAtMs: startMs,
    });

    clock.advanceBy(5_000);
    vi.advanceTimersByTime(5_000);

    const heartbeatSnapshot = JSON.parse(
      storage.getItem(STORAGE_KEYS.ACTIVE_SESSION) ?? 'null',
    ) as ActiveSessionSnapshot | null;
    expect(heartbeatSnapshot).toEqual({
      subject: 'Physics',
      startTimeMs: startMs,
      accumulatedElapsedMs: 5_000,
      lastActiveAtMs: startMs + 5_000,
    });

    clock.advanceBy(2_000);
    service.flushHeartbeat();

    const flushedSnapshot = JSON.parse(
      storage.getItem(STORAGE_KEYS.ACTIVE_SESSION) ?? 'null',
    ) as ActiveSessionSnapshot | null;
    expect(flushedSnapshot).toEqual({
      subject: 'Physics',
      startTimeMs: startMs,
      accumulatedElapsedMs: 7_000,
      lastActiveAtMs: startMs + 7_000,
    });

    service.stop();
    expect(storage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
  });

  it('detects unfinished session on boot, sets recovery-pending, and blocks starting a new session', () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Math',
      startTimeMs: 1_733_050_000_000,
      accumulatedElapsedMs: 120_000,
      lastActiveAtMs: 1_733_050_120_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const service = setupSessionService(clock, storage);

    expect(service.status()).toBe('recovery-pending');
    expect(service.pendingRecovery()).toEqual(snapshot);
    expect(service.activeSubject()).toBe('Math');
    expect(service.startTimeMs()).toBe(1_733_050_000_000);
    expect(service.elapsedMs()).toBe(120_000);

    const blockedStart = service.start('Physics');
    expect(blockedStart).toBe(false);
    expect(service.status()).toBe('recovery-pending');
    expect(service.feedback()?.type).toBe('error');
  });

  it('saves an unfinished session >= 1 minute with original startTimeMs and last-active elapsed time', () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'History',
      startTimeMs: 1_733_050_000_000,
      accumulatedElapsedMs: 185_000,
      lastActiveAtMs: 1_733_050_185_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const service = setupSessionService(clock, storage);
    const result = service.recoverSave();

    expect(result.logged).toBe(true);
    if (result.logged) {
      expect(result.session.subject).toBe('History');
      expect(result.session.subjectKey).toBe('history');
      expect(result.session.startTimeMs).toBe(1_733_050_000_000);
      expect(result.session.durationMs).toBe(185_000);
    }
    expect(service.status()).toBe('idle');
    expect(service.pendingRecovery()).toBeNull();
    expect(service.elapsedMs()).toBe(0);
    expect(storage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
    expect(service.sessions()).toHaveLength(1);
    expect(service.subjects()).toContain('History');
    expect(service.feedback()?.type).toBe('success');
  });

  it('does not log a saved unfinished session shorter than 1 minute and clears recovery state', () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Math',
      startTimeMs: 1_733_050_000_000,
      accumulatedElapsedMs: 45_000,
      lastActiveAtMs: 1_733_050_045_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const service = setupSessionService(clock, storage);
    const result = service.recoverSave();

    expect(result).toEqual({ logged: false, durationMs: 45_000 });
    expect(service.status()).toBe('idle');
    expect(service.pendingRecovery()).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
    expect(service.sessions()).toEqual([]);
    expect(service.feedback()?.type).toBe('info');
    expect(service.feedback()?.message).toMatch(/1 minute/i);
  });

  it('resumes an unfinished session from preserved elapsed time without counting closed downtime', () => {
    const originalStartMs = 1_733_050_000_000;
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Physics',
      startTimeMs: originalStartMs,
      accumulatedElapsedMs: 90_000,
      lastActiveAtMs: originalStartMs + 90_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    // Reopen 2 hours later
    clock.setNow(originalStartMs + 90_000 + 2 * 3_600_000);
    const service = setupSessionService(clock, storage);

    service.recoverResume();

    expect(service.status()).toBe('running');
    expect(service.pendingRecovery()).toBeNull();
    expect(service.activeSubject()).toBe('Physics');
    expect(service.startTimeMs()).toBe(originalStartMs);
    expect(service.elapsedMs()).toBe(90_000);

    clock.advanceBy(15_000);
    vi.advanceTimersByTime(15_000);
    expect(service.elapsedMs()).toBe(105_000);

    const stopResult = service.stop();
    expect(stopResult.logged).toBe(true);
    if (stopResult.logged) {
      expect(stopResult.session.startTimeMs).toBe(originalStartMs);
      expect(stopResult.session.durationMs).toBe(105_000);
    }
    expect(storage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
  });

  it('discards an unfinished session without logging and allows starting a new session', () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Math',
      startTimeMs: 1_733_050_000_000,
      accumulatedElapsedMs: 120_000,
      lastActiveAtMs: 1_733_050_120_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const service = setupSessionService(clock, storage);
    service.recoverDiscard();

    expect(service.status()).toBe('idle');
    expect(service.pendingRecovery()).toBeNull();
    expect(service.activeSubject()).toBeNull();
    expect(service.startTimeMs()).toBeNull();
    expect(service.elapsedMs()).toBe(0);
    expect(service.sessions()).toEqual([]);
    expect(storage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();

    expect(service.start('Biology')).toBe(true);
    expect(service.status()).toBe('running');
  });
});
