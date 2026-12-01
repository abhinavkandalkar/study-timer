import { TestBed } from '@angular/core/testing';
import { Clock, FakeClock } from '../core/clock';
import { STORAGE_KEYS, StudySession } from '../core/models';
import { getWeekStartMs } from '../core/week-utils';
import { SessionService } from './session.service';
import { STORAGE_BACKEND } from './storage.service';
import { SummaryService } from './summary.service';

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

function setupServices(clock: FakeClock, storage: Storage): {
  summary: SummaryService;
  session: SessionService;
} {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: Clock, useValue: clock },
      { provide: STORAGE_BACKEND, useValue: storage },
    ],
  });
  return {
    summary: TestBed.inject(SummaryService),
    session: TestBed.inject(SessionService),
  };
}

describe('SummaryService', () => {
  let clock: FakeClock;
  let storage: Storage;

  // Tuesday Dec 1, 2026 12:00:00 local time (Monday of week = Nov 30, 2026)
  const tuesdayNoonMs = new Date(2026, 11, 1, 12, 0, 0, 0).getTime();

  beforeEach(() => {
    vi.useFakeTimers();
    clock = new FakeClock(tuesdayNoonMs);
    storage = createMemoryStorage();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('defaults to the current Monday-Sunday week with empty state when no sessions exist', () => {
    const { summary } = setupServices(clock, storage);
    const expectedMonday = getWeekStartMs(tuesdayNoonMs);

    expect(summary.selectedWeekStartMs()).toBe(expectedMonday);
    expect(summary.canGoNext()).toBe(false);
    expect(summary.weeklySummary()).toEqual({
      week: {
        weekStartMs: expectedMonday,
        weekEndMs: new Date(2026, 11, 6, 23, 59, 59, 999).getTime(),
        weekEndExclusiveMs: new Date(2026, 11, 7, 0, 0, 0, 0).getTime(),
        isCurrentWeek: true,
      },
      subjects: [],
      totalDurationMs: 0,
      totalHours: 0,
      isEmpty: true,
    });
  });

  it('aggregates total hours per subject case-insensitively and sorts by duration descending', () => {
    const sessions: StudySession[] = [
      {
        id: '1',
        subject: 'Math',
        subjectKey: 'math',
        startTimeMs: new Date(2026, 10, 30, 9, 0, 0, 0).getTime(), // Mon
        durationMs: 3_600_000, // 1 hr
      },
      {
        id: '2',
        subject: 'math',
        subjectKey: 'math',
        startTimeMs: new Date(2026, 11, 1, 14, 0, 0, 0).getTime(), // Tue
        durationMs: 1_800_000, // 0.5 hr
      },
      {
        id: '3',
        subject: 'Physics',
        subjectKey: 'physics',
        startTimeMs: new Date(2026, 11, 2, 10, 0, 0, 0).getTime(), // Wed
        durationMs: 7_200_000, // 2 hrs
      },
      {
        id: '4',
        subject: 'Biology',
        subjectKey: 'biology',
        startTimeMs: new Date(2026, 10, 25, 10, 0, 0, 0).getTime(), // Previous week Wed
        durationMs: 3_600_000,
      },
    ];
    storage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

    const { summary } = setupServices(clock, storage);
    const result = summary.weeklySummary();

    expect(result.isEmpty).toBe(false);
    expect(result.totalDurationMs).toBe(12_600_000);
    expect(result.totalHours).toBeCloseTo(3.5, 5);
    expect(result.subjects).toEqual([
      {
        subjectKey: 'physics',
        subject: 'Physics',
        totalDurationMs: 7_200_000,
        totalHours: 2,
        sessionCount: 1,
      },
      {
        subjectKey: 'math',
        subject: 'Math',
        totalDurationMs: 5_400_000,
        totalHours: 1.5,
        sessionCount: 2,
      },
    ]);
  });

  it('attributes midnight and Sunday-to-Monday boundary sessions to the week they started', () => {
    // Current clock: Monday Dec 7, 2026 10:00 (new week)
    const nextMondayMorning = new Date(2026, 11, 7, 10, 0, 0, 0).getTime();
    clock.setNow(nextMondayMorning);

    const sessions: StudySession[] = [
      {
        id: 'sun-cross',
        subject: 'Physics',
        subjectKey: 'physics',
        // Started Sunday Dec 6, 2026 at 23:50 for 35 mins (ends Monday Dec 7 at 00:25)
        startTimeMs: new Date(2026, 11, 6, 23, 50, 0, 0).getTime(),
        durationMs: 35 * 60_000,
      },
      {
        id: 'tue-cross',
        subject: 'Math',
        subjectKey: 'math',
        // Started Tuesday Dec 1 at 23:45 for 45 mins (ends Wednesday Dec 2 at 00:30)
        startTimeMs: new Date(2026, 11, 1, 23, 45, 0, 0).getTime(),
        durationMs: 45 * 60_000,
      },
      {
        id: 'mon-exact',
        subject: 'Chemistry',
        subjectKey: 'chemistry',
        // Started Monday Dec 7 at 00:00:00.000
        startTimeMs: new Date(2026, 11, 7, 0, 0, 0, 0).getTime(),
        durationMs: 60 * 60_000,
      },
    ];
    storage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

    const { summary } = setupServices(clock, storage);

    // Current week (Dec 7 - Dec 13) should ONLY contain Chemistry, NOT Sunday's spillover
    expect(summary.weeklySummary().subjects.map((s) => s.subject)).toEqual(['Chemistry']);
    expect(summary.weeklySummary().totalHours).toBeCloseTo(1, 5);

    // Previous week (Nov 30 - Dec 6) should contain BOTH Math and Physics
    summary.previousWeek();
    const prev = summary.weeklySummary();
    expect(prev.week.isCurrentWeek).toBe(false);
    expect(prev.subjects.map((s) => s.subject)).toEqual(['Math', 'Physics']);
    expect(prev.totalDurationMs).toBe((45 + 35) * 60_000);
  });

  it('supports navigating to previous weeks, jumping to current week, and prevents future weeks', () => {
    const { summary } = setupServices(clock, storage);
    const currentMonday = getWeekStartMs(tuesdayNoonMs);

    // Guard against navigating past current week
    summary.nextWeek();
    expect(summary.selectedWeekStartMs()).toBe(currentMonday);
    expect(summary.canGoNext()).toBe(false);

    summary.previousWeek();
    summary.previousWeek();
    expect(summary.selectedWeekStartMs()).toBe(new Date(2026, 10, 16, 0, 0, 0, 0).getTime());
    expect(summary.canGoNext()).toBe(true);
    expect(summary.weeklySummary().isEmpty).toBe(true);

    summary.nextWeek();
    expect(summary.selectedWeekStartMs()).toBe(new Date(2026, 10, 23, 0, 0, 0, 0).getTime());
    expect(summary.canGoNext()).toBe(true);

    summary.goToCurrentWeek();
    expect(summary.selectedWeekStartMs()).toBe(currentMonday);
    expect(summary.canGoNext()).toBe(false);
  });

  it('updates weeklySummary reactively when a new session is logged via SessionService', () => {
    const { summary, session } = setupServices(clock, storage);
    expect(summary.weeklySummary().isEmpty).toBe(true);

    session.start('Math');
    clock.advanceBy(1_800_000); // 30 mins
    session.stop();

    const updated = summary.weeklySummary();
    expect(updated.isEmpty).toBe(false);
    expect(updated.totalHours).toBeCloseTo(0.5, 5);
    expect(updated.subjects[0]?.subject).toBe('Math');
  });
});
