import { computed, inject, Injectable, signal } from '@angular/core';
import { Clock } from '../core/clock';
import {
  normalizeSubject,
  normalizeSubjectKey,
  SubjectTotal,
  WeeklySummary,
} from '../core/models';
import { getWeekRange, getWeekStartMs, shiftWeekStartMs } from '../core/week-utils';
import { SessionService } from './session.service';

const MS_PER_HOUR = 3_600_000;

@Injectable({ providedIn: 'root' })
export class SummaryService {
  private readonly clock = inject(Clock);
  private readonly sessionService = inject(SessionService);

  private readonly _selectedWeekStartMs = signal<number>(getWeekStartMs(this.clock.now()));

  readonly selectedWeekStartMs = this._selectedWeekStartMs.asReadonly();

  readonly canGoNext = computed<boolean>(
    () => this._selectedWeekStartMs() < getWeekStartMs(this.clock.now()),
  );

  readonly weeklySummary = computed<WeeklySummary>(() =>
    this.buildWeeklySummary(this._selectedWeekStartMs()),
  );

  previousWeek(): void {
    this._selectedWeekStartMs.update((weekStart) => shiftWeekStartMs(weekStart, -1));
  }

  nextWeek(): void {
    if (!this.canGoNext()) {
      return;
    }
    const currentWeekStart = getWeekStartMs(this.clock.now());
    const nextWeekStart = shiftWeekStartMs(this._selectedWeekStartMs(), 1);
    this._selectedWeekStartMs.set(Math.min(nextWeekStart, currentWeekStart));
  }

  goToCurrentWeek(): void {
    this._selectedWeekStartMs.set(getWeekStartMs(this.clock.now()));
  }

  private buildWeeklySummary(weekStartMs: number): WeeklySummary {
    const week = getWeekRange(weekStartMs, this.clock.now());
    const grouped = new Map<string, { subject: string; totalDurationMs: number; sessionCount: number }>();
    let totalDurationMs = 0;

    for (const session of this.sessionService.sessions()) {
      if (session.startTimeMs < week.weekStartMs || session.startTimeMs >= week.weekEndExclusiveMs) {
        continue;
      }

      const subject = normalizeSubject(session.subject);
      const subjectKey = session.subjectKey || normalizeSubjectKey(subject);
      if (!subjectKey) {
        continue;
      }

      totalDurationMs += session.durationMs;
      const existing = grouped.get(subjectKey);
      if (existing) {
        existing.totalDurationMs += session.durationMs;
        existing.sessionCount += 1;
      } else {
        grouped.set(subjectKey, {
          subject,
          totalDurationMs: session.durationMs,
          sessionCount: 1,
        });
      }
    }

    const subjects: SubjectTotal[] = Array.from(grouped.entries())
      .map(([subjectKey, entry]) => ({
        subjectKey,
        subject: entry.subject,
        totalDurationMs: entry.totalDurationMs,
        totalHours: entry.totalDurationMs / MS_PER_HOUR,
        sessionCount: entry.sessionCount,
      }))
      .sort((a, b) => b.totalDurationMs - a.totalDurationMs || a.subject.localeCompare(b.subject));

    return {
      week,
      subjects,
      totalDurationMs,
      totalHours: totalDurationMs / MS_PER_HOUR,
      isEmpty: subjects.length === 0,
    };
  }
}
