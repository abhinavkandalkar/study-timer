import { Clock, FakeClock, SystemClock } from './clock';

describe('Clock', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('SystemClock', () => {
    it('implements Clock and returns Date.now()', () => {
      const clock = new SystemClock();
      vi.spyOn(Date, 'now').mockReturnValue(1_733_060_000_000);

      expect(clock).toBeInstanceOf(Clock);
      expect(clock.now()).toBe(1_733_060_000_000);
    });
  });

  describe('FakeClock', () => {
    it('implements Clock and initializes to the given epoch timestamp', () => {
      const clock = new FakeClock(1_733_000_000_000);

      expect(clock).toBeInstanceOf(Clock);
      expect(clock.now()).toBe(1_733_000_000_000);
    });

    it('sets the current timestamp via setNow', () => {
      const clock = new FakeClock(1_000);

      clock.setNow(5_500);

      expect(clock.now()).toBe(5_500);
    });

    it('advances the current timestamp cumulatively via advanceBy', () => {
      const clock = new FakeClock(10_000);

      clock.advanceBy(1_500);
      clock.advanceBy(60_000);

      expect(clock.now()).toBe(71_500);
    });
  });
});
