import {
  formatClockDuration,
  formatHours,
  getWeekRange,
  getWeekStartMs,
  shiftWeekStartMs,
} from './week-utils';

describe('week-utils', () => {
  describe('getWeekStartMs', () => {
    it('returns Monday 00:00:00.000 local time for a mid-week timestamp', () => {
      // Tuesday Dec 1, 2026 15:23:30.450 -> Monday Nov 30, 2026 00:00:00.000
      const tuesday = new Date(2026, 11, 1, 15, 23, 30, 450).getTime();
      const expectedMonday = new Date(2026, 10, 30, 0, 0, 0, 0).getTime();

      expect(getWeekStartMs(tuesday)).toBe(expectedMonday);
    });

    it('keeps Monday timestamps on the same Monday at 00:00:00.000', () => {
      const mondayMorning = new Date(2026, 10, 30, 8, 15, 0, 0).getTime();
      const expectedMonday = new Date(2026, 10, 30, 0, 0, 0, 0).getTime();

      expect(getWeekStartMs(mondayMorning)).toBe(expectedMonday);
    });

    it('maps Sunday 23:59:59.999 to the Monday of that same week (not next week)', () => {
      // Sunday Dec 6, 2026 23:59:59.999 -> Monday Nov 30, 2026 00:00:00.000
      const sundayLate = new Date(2026, 11, 6, 23, 59, 59, 999).getTime();
      const expectedMonday = new Date(2026, 10, 30, 0, 0, 0, 0).getTime();

      expect(getWeekStartMs(sundayLate)).toBe(expectedMonday);
    });
  });

  describe('getWeekRange', () => {
    it('computes Monday start, Sunday end, exclusive next-Monday end, and isCurrentWeek', () => {
      const mondayStart = new Date(2026, 10, 30, 0, 0, 0, 0).getTime();
      const nowInSameWeek = new Date(2026, 11, 3, 12, 0, 0, 0).getTime();

      const range = getWeekRange(mondayStart, nowInSameWeek);

      expect(range).toEqual({
        weekStartMs: mondayStart,
        weekEndMs: new Date(2026, 11, 6, 23, 59, 59, 999).getTime(),
        weekEndExclusiveMs: new Date(2026, 11, 7, 0, 0, 0, 0).getTime(),
        isCurrentWeek: true,
      });
    });

    it('sets isCurrentWeek to false for previous weeks', () => {
      const previousMonday = new Date(2026, 10, 23, 0, 0, 0, 0).getTime();
      const nowInCurrentWeek = new Date(2026, 11, 1, 10, 0, 0, 0).getTime();

      const range = getWeekRange(previousMonday, nowInCurrentWeek);

      expect(range.isCurrentWeek).toBe(false);
    });
  });

  describe('shiftWeekStartMs', () => {
    it('shifts forward and backward by exact local calendar weeks across month and year boundaries', () => {
      const dec28 = new Date(2026, 11, 28, 0, 0, 0, 0).getTime(); // Monday Dec 28, 2026
      const jan4 = new Date(2027, 0, 4, 0, 0, 0, 0).getTime(); // Monday Jan 4, 2027
      const dec21 = new Date(2026, 11, 21, 0, 0, 0, 0).getTime(); // Monday Dec 21, 2026

      expect(shiftWeekStartMs(dec28, 1)).toBe(jan4);
      expect(shiftWeekStartMs(dec28, -1)).toBe(dec21);
    });

    it('preserves local midnight on Monday across spring/fall calendar transitions', () => {
      const march2 = new Date(2026, 2, 2, 0, 0, 0, 0).getTime(); // Monday Mar 2, 2026
      const shifted = shiftWeekStartMs(march2, 1);
      const shiftedDate = new Date(shifted);

      expect(shiftedDate.getFullYear()).toBe(2026);
      expect(shiftedDate.getMonth()).toBe(2);
      expect(shiftedDate.getDate()).toBe(9);
      expect(shiftedDate.getDay()).toBe(1);
      expect(shiftedDate.getHours()).toBe(0);
      expect(shiftedDate.getMinutes()).toBe(0);
    });
  });

  describe('formatClockDuration', () => {
    it('formats durations as zero-padded HH:MM:SS', () => {
      expect(formatClockDuration(0)).toBe('00:00:00');
      expect(formatClockDuration(5_999)).toBe('00:00:05');
      expect(formatClockDuration(65_000)).toBe('00:01:05');
      expect(formatClockDuration(3_661_000)).toBe('01:01:01');
    });

    it('clamps negative durations to 00:00:00', () => {
      expect(formatClockDuration(-5_000)).toBe('00:00:00');
    });
  });

  describe('formatHours', () => {
    it('formats durations in hours with two decimal places', () => {
      expect(formatHours(0)).toBe('0.00 hrs');
      expect(formatHours(60_000)).toBe('0.02 hrs');
      expect(formatHours(900_000)).toBe('0.25 hrs');
      expect(formatHours(5_400_000)).toBe('1.50 hrs');
    });
  });
});
