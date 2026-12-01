import { WeekRange } from './models';

const MS_PER_HOUR = 3_600_000;

/** Returns local Monday 00:00:00.000 epoch milliseconds for the week containing `epochMs`. */
export function getWeekStartMs(epochMs: number): number {
  const date = new Date(epochMs);
  const mondayOffset = (date.getDay() + 6) % 7;
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - mondayOffset,
    0,
    0,
    0,
    0,
  ).getTime();
}

/** Shifts a week-start timestamp by `deltaWeeks` using local calendar arithmetic (DST-safe). */
export function shiftWeekStartMs(weekStartMs: number, deltaWeeks: number): number {
  const date = new Date(weekStartMs);
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + deltaWeeks * 7,
    0,
    0,
    0,
    0,
  ).getTime();
}

/** Builds a Monday–Sunday `WeekRange` and indicates whether it matches `nowMs`'s current week. */
export function getWeekRange(weekStartMs: number, nowMs: number): WeekRange {
  const normalizedStart = getWeekStartMs(weekStartMs);
  const startDate = new Date(normalizedStart);
  const weekEndMs = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate() + 6,
    23,
    59,
    59,
    999,
  ).getTime();
  const weekEndExclusiveMs = shiftWeekStartMs(normalizedStart, 1);

  return {
    weekStartMs: normalizedStart,
    weekEndMs,
    weekEndExclusiveMs,
    isCurrentWeek: normalizedStart === getWeekStartMs(nowMs),
  };
}

/** Formats elapsed milliseconds as zero-padded `HH:MM:SS`. */
export function formatClockDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

/** Formats duration milliseconds in decimal hours with two decimal places. */
export function formatHours(durationMs: number): string {
  const safeHours = Math.max(0, durationMs) / MS_PER_HOUR;
  return `${safeHours.toFixed(2)} hrs`;
}
