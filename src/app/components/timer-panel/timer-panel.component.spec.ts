import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clock, FakeClock } from '../../core/clock';
import { ActiveSessionSnapshot, STORAGE_KEYS } from '../../core/models';
import { SessionService } from '../../services/session.service';
import { STORAGE_BACKEND } from '../../services/storage.service';
import { TimerPanelComponent } from './timer-panel.component';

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

describe('TimerPanelComponent', () => {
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

  async function createComponent(): Promise<{
    fixture: ComponentFixture<TimerPanelComponent>;
    el: HTMLElement;
    session: SessionService;
  }> {
    await TestBed.configureTestingModule({
      imports: [TimerPanelComponent],
      providers: [
        { provide: Clock, useValue: clock },
        { provide: STORAGE_BACKEND, useValue: storage },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TimerPanelComponent);
    const session = TestBed.inject(SessionService);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, session };
  }

  it('renders starter subjects, 00:00:00 clock, enabled Start, and disabled Stop when idle', async () => {
    const { el } = await createComponent();

    const chips = Array.from(el.querySelectorAll('[data-testid="subject-chip"]')).map((btn) =>
      btn.textContent?.trim(),
    );
    const clockText = el.querySelector('[data-testid="clock-display"]')?.textContent?.trim();
    const startBtn = el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement;
    const stopBtn = el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement;

    expect(chips).toEqual(['Math', 'Physics']);
    expect(clockText).toBe('00:00:00');
    expect(startBtn.disabled).toBe(false);
    expect(stopBtn.disabled).toBe(true);
  });

  it('shows validation feedback when Start is clicked with a blank subject', async () => {
    const { fixture, el, session } = await createComponent();

    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;
    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const startBtn = el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement;
    startBtn.click();
    fixture.detectChanges();

    expect(session.status()).toBe('idle');
    expect(el.querySelector('[data-testid="timer-feedback"]')?.textContent).toMatch(/subject/i);
  });

  it('starts from quick-pick or custom input, ticks live clock, and locks Start/subject while running', async () => {
    const { fixture, el, session } = await createComponent();

    const chips = el.querySelectorAll('[data-testid="subject-chip"]');
    (chips[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;
    expect(input.value).toBe('Math');

    const startBtn = el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement;
    const stopBtn = el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement;
    startBtn.click();
    fixture.detectChanges();

    expect(session.status()).toBe('running');
    expect(startBtn.disabled).toBe(true);
    expect(stopBtn.disabled).toBe(false);
    expect(input.disabled).toBe(true);

    clock.advanceBy(5_000);
    vi.advanceTimersByTime(5_000);
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="clock-display"]')?.textContent?.trim()).toBe('00:00:05');
  });

  it('shows under-1-minute notice when stopped early and does not log', async () => {
    const { fixture, el, session } = await createComponent();

    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;
    input.value = 'Biology';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).click();
    clock.advanceBy(30_000);
    vi.advanceTimersByTime(30_000);
    fixture.detectChanges();

    (el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(session.sessions()).toHaveLength(0);
    expect(session.status()).toBe('idle');
    expect(el.querySelector('[data-testid="timer-feedback"]')?.textContent).toMatch(/1 minute/i);
  });

  it('logs sessions >= 1 minute, resets clock, and adds custom subject to quick-pick list', async () => {
    const { fixture, el, session } = await createComponent();

    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;
    input.value = 'Biology';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement).click();
    clock.advanceBy(65_000);
    vi.advanceTimersByTime(65_000);
    fixture.detectChanges();

    (el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(session.sessions()).toHaveLength(1);
    expect(el.querySelector('[data-testid="clock-display"]')?.textContent?.trim()).toBe('00:00:00');
    const chips = Array.from(el.querySelectorAll('[data-testid="subject-chip"]')).map((btn) =>
      btn.textContent?.trim(),
    );
    expect(chips).toContain('Biology');
  });

  it('disables Start and subject input while an unfinished session is pending recovery', async () => {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Physics',
      startTimeMs: 1_733_050_000_000,
      accumulatedElapsedMs: 90_000,
      lastActiveAtMs: 1_733_050_090_000,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));

    const { el } = await createComponent();

    const startBtn = el.querySelector('[data-testid="start-btn"]') as HTMLButtonElement;
    const stopBtn = el.querySelector('[data-testid="stop-btn"]') as HTMLButtonElement;
    const input = el.querySelector('input[aria-label="Subject"]') as HTMLInputElement;

    expect(startBtn.disabled).toBe(true);
    expect(stopBtn.disabled).toBe(true);
    expect(input.disabled).toBe(true);
  });
});
