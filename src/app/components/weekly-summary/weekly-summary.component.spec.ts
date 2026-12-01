import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clock, FakeClock } from '../../core/clock';
import { STORAGE_KEYS, StudySession } from '../../core/models';
import { STORAGE_BACKEND } from '../../services/storage.service';
import { SummaryService } from '../../services/summary.service';
import { WeeklySummaryComponent } from './weekly-summary.component';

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

describe('WeeklySummaryComponent', () => {
  let clock: FakeClock;
  let storage: Storage;

  // Tuesday Dec 1, 2026 12:00 (week: Mon Nov 30 – Sun Dec 6, 2026)
  const tuesdayNoonMs = new Date(2026, 11, 1, 12, 0, 0, 0).getTime();

  beforeEach(() => {
    clock = new FakeClock(tuesdayNoonMs);
    storage = createMemoryStorage();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function createComponent(): Promise<{
    fixture: ComponentFixture<WeeklySummaryComponent>;
    el: HTMLElement;
    summary: SummaryService;
  }> {
    await TestBed.configureTestingModule({
      imports: [WeeklySummaryComponent],
      providers: [
        { provide: Clock, useValue: clock },
        { provide: STORAGE_BACKEND, useValue: storage },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(WeeklySummaryComponent);
    const summary = TestBed.inject(SummaryService);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, summary };
  }

  it('displays the Monday-Sunday date range, disables Next on current week, and shows friendly empty message', async () => {
    const { el } = await createComponent();

    const rangeText = el.querySelector('[data-testid="week-range-label"]')?.textContent ?? '';
    const nextBtn = el.querySelector('[data-testid="next-week-btn"]') as HTMLButtonElement;
    const emptyMsg = el.querySelector('[data-testid="empty-week-message"]')?.textContent ?? '';

    expect(rangeText).toMatch(/Nov 30.*Dec 6.*2026/);
    expect(nextBtn.disabled).toBe(true);
    expect(emptyMsg).toMatch(/no sessions yet/i);
    expect(el.querySelectorAll('[data-testid="subject-summary-row"]')).toHaveLength(0);
  });

  it('renders per-subject hours and total hours for the active week', async () => {
    const sessions: StudySession[] = [
      {
        id: '1',
        subject: 'Physics',
        subjectKey: 'physics',
        startTimeMs: new Date(2026, 10, 30, 10, 0, 0, 0).getTime(), // Mon Nov 30
        durationMs: 5_400_000, // 1.50 hrs
      },
      {
        id: '2',
        subject: 'Math',
        subjectKey: 'math',
        startTimeMs: new Date(2026, 11, 1, 9, 0, 0, 0).getTime(), // Tue Dec 1
        durationMs: 900_000, // 0.25 hrs
      },
    ];
    storage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

    const { el } = await createComponent();

    const rows = Array.from(el.querySelectorAll('[data-testid="subject-summary-row"]'));
    expect(rows).toHaveLength(2);
    expect(rows[0]?.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'Physics',
    );
    expect(rows[0]?.querySelector('[data-testid="summary-subject-hours"]')?.textContent?.trim()).toBe(
      '1.50 hrs',
    );
    expect(rows[1]?.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'Math',
    );
    expect(rows[1]?.querySelector('[data-testid="summary-subject-hours"]')?.textContent?.trim()).toBe(
      '0.25 hrs',
    );
    expect(el.querySelector('[data-testid="weekly-total-hours"]')?.textContent?.trim()).toContain(
      '1.75 hrs',
    );
    expect(el.querySelector('[data-testid="empty-week-message"]')).toBeNull();
  });

  it('navigates to previous weeks, enables Next, and returns to current week', async () => {
    const sessions: StudySession[] = [
      {
        id: 'prev-1',
        subject: 'Chemistry',
        subjectKey: 'chemistry',
        startTimeMs: new Date(2026, 10, 24, 15, 0, 0, 0).getTime(), // Tue Nov 24 (prev week)
        durationMs: 3_600_000, // 1.00 hrs
      },
    ];
    storage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

    const { fixture, el } = await createComponent();

    // Current week is empty
    expect(el.querySelector('[data-testid="empty-week-message"]')?.textContent).toMatch(
      /no sessions yet/i,
    );

    const prevBtn = el.querySelector('[data-testid="prev-week-btn"]') as HTMLButtonElement;
    const nextBtn = el.querySelector('[data-testid="next-week-btn"]') as HTMLButtonElement;
    const currentBtn = el.querySelector('[data-testid="current-week-btn"]') as HTMLButtonElement;

    prevBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="week-range-label"]')?.textContent).toMatch(
      /Nov 23.*Nov 29.*2026/,
    );
    expect(nextBtn.disabled).toBe(false);
    expect(el.querySelectorAll('[data-testid="subject-summary-row"]')).toHaveLength(1);
    expect(el.querySelector('[data-testid="summary-subject-name"]')?.textContent?.trim()).toBe(
      'Chemistry',
    );

    currentBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="week-range-label"]')?.textContent).toMatch(
      /Nov 30.*Dec 6.*2026/,
    );
    expect(nextBtn.disabled).toBe(true);
  });
});
