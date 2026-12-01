import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clock, FakeClock } from '../../core/clock';
import { ActiveSessionSnapshot, STORAGE_KEYS } from '../../core/models';
import { SessionService } from '../../services/session.service';
import { STORAGE_BACKEND } from '../../services/storage.service';
import { RecoveryBannerComponent } from './recovery-banner.component';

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

describe('RecoveryBannerComponent', () => {
  let clock: FakeClock;
  let storage: Storage;

  const baseStartMs = new Date(2026, 11, 1, 14, 15, 0, 0).getTime();

  beforeEach(() => {
    vi.useFakeTimers();
    clock = new FakeClock(baseStartMs + 3_600_000);
    storage = createMemoryStorage();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  async function createComponent(): Promise<{
    fixture: ComponentFixture<RecoveryBannerComponent>;
    el: HTMLElement;
    session: SessionService;
  }> {
    await TestBed.configureTestingModule({
      imports: [RecoveryBannerComponent],
      providers: [
        { provide: Clock, useValue: clock },
        { provide: STORAGE_BACKEND, useValue: storage },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RecoveryBannerComponent);
    const session = TestBed.inject(SessionService);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, session };
  }

  function seedPendingSession(accumulatedElapsedMs = 125_000): void {
    const snapshot: ActiveSessionSnapshot = {
      subject: 'Physics',
      startTimeMs: baseStartMs,
      accumulatedElapsedMs,
      lastActiveAtMs: baseStartMs + accumulatedElapsedMs,
    };
    storage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(snapshot));
  }

  it('is hidden when there is no pending recovery session', async () => {
    const { el } = await createComponent();

    expect(el.querySelector('[data-testid="recovery-banner"]')).toBeNull();
  });

  it('displays subject, start time, and last-active elapsed duration when an unfinished session exists', async () => {
    seedPendingSession(125_000); // 00:02:05
    const { el } = await createComponent();

    const banner = el.querySelector('[data-testid="recovery-banner"]');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toMatch(/unfinished session/i);
    expect(el.querySelector('[data-testid="recovery-subject"]')?.textContent?.trim()).toBe(
      'Physics',
    );
    expect(el.querySelector('[data-testid="recovery-start-time"]')?.textContent?.trim()).toBeTruthy();
    expect(el.querySelector('[data-testid="recovery-duration"]')?.textContent?.trim()).toBe(
      '00:02:05',
    );
  });

  it('saves the unfinished session and hides the banner when Save is clicked', async () => {
    seedPendingSession(125_000);
    const { fixture, el, session } = await createComponent();

    (el.querySelector('[data-testid="recovery-save-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(session.status()).toBe('idle');
    expect(session.sessions()).toHaveLength(1);
    expect(session.sessions()[0]?.durationMs).toBe(125_000);
    expect(el.querySelector('[data-testid="recovery-banner"]')).toBeNull();
  });

  it('resumes the unfinished session and hides the banner when Resume is clicked', async () => {
    seedPendingSession(125_000);
    const { fixture, el, session } = await createComponent();

    (el.querySelector('[data-testid="recovery-resume-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(session.status()).toBe('running');
    expect(session.elapsedMs()).toBe(125_000);
    expect(el.querySelector('[data-testid="recovery-banner"]')).toBeNull();
  });

  it('discards the unfinished session and hides the banner when Discard is clicked', async () => {
    seedPendingSession(125_000);
    const { fixture, el, session } = await createComponent();

    (el.querySelector('[data-testid="recovery-discard-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(session.status()).toBe('idle');
    expect(session.sessions()).toHaveLength(0);
    expect(el.querySelector('[data-testid="recovery-banner"]')).toBeNull();
  });
});
