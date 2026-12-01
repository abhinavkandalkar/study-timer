import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { Clock, FakeClock } from './core/clock';
import { ActiveSessionSnapshot, STORAGE_KEYS } from './core/models';
import { SessionService } from './services/session.service';
import { STORAGE_BACKEND } from './services/storage.service';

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

describe('App (Study Timer shell & lifecycle integration)', () => {
  let clock: FakeClock;
  let storage: Storage;
  let originalVisibilityDescriptor: PropertyDescriptor | undefined;

  const tuesdayNoonMs = new Date(2026, 11, 1, 12, 0, 0, 0).getTime();

  beforeEach(() => {
    vi.useFakeTimers();
    clock = new FakeClock(tuesdayNoonMs);
    storage = createMemoryStorage();
    originalVisibilityDescriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState');
  });

  afterEach(() => {
    if (originalVisibilityDescriptor) {
      Object.defineProperty(document, 'visibilityState', originalVisibilityDescriptor);
    }
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function createApp(): Promise<{
    fixture: ComponentFixture<App>;
    el: HTMLElement;
    session: SessionService;
  }> {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: Clock, useValue: clock },
        { provide: STORAGE_BACKEND, useValue: storage },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const session = TestBed.inject(SessionService);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, session };
  }

  it('renders the Study Timer title, timer panel, and weekly summary without starter welcome text', async () => {
    const { el } = await createApp();

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Study Timer');
    expect(el.textContent).not.toContain('Congratulations! Your app is running.');
    expect(el.querySelector('app-recovery-banner')).not.toBeNull();
    expect(el.querySelector('app-timer-panel')).not.toBeNull();
    expect(el.querySelector('app-weekly-summary')).not.toBeNull();

    const childrenTags = Array.from(el.querySelectorAll('app-recovery-banner, app-timer-panel, app-weekly-summary')).map(
      (node) => node.tagName.toLowerCase(),
    );
    expect(childrenTags).toEqual(['app-recovery-banner', 'app-timer-panel', 'app-weekly-summary']);
  });

  it('logs a completed session from TimerPanel into WeeklySummary', async () => {
    const { fixture, el } = await createApp();

    const chips = el.querySelectorAll('[data-testid="subject-chip"]');
    (chips[0] as HTMLButtonElement).click(); // Math
    fixture.detectChanges();

    (el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).click();
    clock.advanceBy(900_000); // 15 minutes = 0.25 hrs
    vi.advanceTimersByTime(900_000);
    fixture.detectChanges();

    (el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'Math',
    );
    expect(el.querySelector('[data-testid="summary-subject-hours"]')?.textContent?.trim()).toBe(
      '0.25 hrs',
    );
  });

  it('flushes heartbeat snapshot on visibilitychange (hidden), pagehide, and beforeunload', async () => {
    const { el, session } = await createApp();
    const flushSpy = vi.spyOn(session, 'flushHeartbeat');

    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;
    input.value = 'Physics';
    input.dispatchEvent(new Event('input'));
    (el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).click();

    clock.advanceBy(12_000);
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(flushSpy).toHaveBeenCalledTimes(1);
    const afterHidden = JSON.parse(
      storage.getItem(STORAGE_KEYS.ACTIVE_SESSION) ?? 'null',
    ) as ActiveSessionSnapshot | null;
    expect(afterHidden?.accumulatedElapsedMs).toBe(12_000);

    clock.advanceBy(3_000);
    window.dispatchEvent(new Event('pagehide'));
    expect(flushSpy).toHaveBeenCalledTimes(2);
    const afterPagehide = JSON.parse(
      storage.getItem(STORAGE_KEYS.ACTIVE_SESSION) ?? 'null',
    ) as ActiveSessionSnapshot | null;
    expect(afterPagehide?.accumulatedElapsedMs).toBe(15_000);

    clock.advanceBy(4_000);
    window.dispatchEvent(new Event('beforeunload'));
    expect(flushSpy).toHaveBeenCalledTimes(3);
    const afterBeforeUnload = JSON.parse(
      storage.getItem(STORAGE_KEYS.ACTIVE_SESSION) ?? 'null',
    ) as ActiveSessionSnapshot | null;
    expect(afterBeforeUnload?.accumulatedElapsedMs).toBe(19_000);
  });

  it('displays recovery banner on boot with unfinished session and updates summary when saved', async () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Biology',
      startTimeMs: tuesdayNoonMs - 1_800_000,
      accumulatedElapsedMs: 1_800_000, // 0.50 hrs
      lastActiveAtMs: tuesdayNoonMs,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const { fixture, el } = await createApp();

    expect(el.querySelector('[data-testid="recovery-banner"]')).not.toBeNull();
    expect((el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).disabled).toBe(
      true,
    );

    (el.querySelector('[data-testid="recovery-save-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="recovery-banner"]')).toBeNull();
    expect((el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).disabled).toBe(
      false,
    );
    expect(el.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'Biology',
    );
    expect(el.querySelector('[data-testid="summary-subject-hours"]')?.textContent?.trim()).toBe(
      '0.50 hrs',
    );
  });

  it('attributes a resumed session crossing the Sunday-to-Monday week boundary to the week it started', async () => {
    // Started Sunday Dec 6, 2026 at 23:50 for 5 minutes (300_000 ms)
    const sundayStartMs = new Date(2026, 11, 6, 23, 50, 0, 0).getTime();
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Physics',
      startTimeMs: sundayStartMs,
      accumulatedElapsedMs: 300_000, // 5 mins
      lastActiveAtMs: sundayStartMs + 300_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    // Reopened Monday Dec 7, 2026 at 00:10 (new week!)
    const mondayReopenMs = new Date(2026, 11, 7, 0, 10, 0, 0).getTime();
    clock.setNow(mondayReopenMs);

    const { fixture, el } = await createApp();

    (el.querySelector('[data-testid="recovery-resume-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    // Study 10 more minutes (total 15 mins = 0.25 hrs) without counting the 15-min closed gap
    clock.advanceBy(600_000);
    vi.advanceTimersByTime(600_000);
    fixture.detectChanges();

    (el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    // New week (Dec 7 - Dec 13) should still have no sessions
    expect(el.querySelector('[data-testid="empty-week-message"]')?.textContent).toMatch(
      /no sessions yet/i,
    );

    // Navigating to previous week (Nov 30 - Dec 6) shows full 0.25 hrs under Physics
    (el.querySelector('[data-testid="prev-week-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'Physics',
    );
    expect(el.querySelector('[data-testid="summary-subject-hours"]')?.textContent?.trim()).toBe(
      '0.25 hrs',
    );
  });

  it('handles saving an under-1-minute unfinished session and rapid Start-Stop-Start without corrupting logs', async () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Math',
      startTimeMs: tuesdayNoonMs - 45_000,
      accumulatedElapsedMs: 45_000, // < 1 min
      lastActiveAtMs: tuesdayNoonMs,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const { fixture, el } = await createApp();

    // Save < 1 min unfinished session -> not logged, shows notice
    (el.querySelector('[data-testid="recovery-save-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="recovery-banner"]')).toBeNull();
    expect(el.querySelector('[data-testid="timer-feedback"]')?.textContent).toMatch(/1 minute/i);
    expect(el.querySelector('[data-testid="empty-week-message"]')).not.toBeNull();

    // Rapid Start -> Stop (< 1 min) -> Start (>= 1 min) with case-variant subject
    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;
    input.value = '  math ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    clock.advanceBy(20_000);
    (el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="empty-week-message"]')).not.toBeNull();

    (el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    clock.advanceBy(1_800_000); // 30 mins = 0.50 hrs
    (el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'math',
    );
    expect(el.querySelector('[data-testid="summary-subject-hours"]')?.textContent?.trim()).toBe(
      '0.50 hrs',
    );
  });
});
