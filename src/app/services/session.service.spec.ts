import { TestBed } from '@angular/core/testing';
import { Clock, FakeClock } from '../core/clock';
import { DEFAULT_SUBJECTS, MIN_SESSION_DURATION_MS, STORAGE_KEYS, StudySession } from '../core/models';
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
