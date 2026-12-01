import { Component, computed, inject } from '@angular/core';
import { formatHours } from '../../core/week-utils';
import { SummaryService } from '../../services/summary.service';

const MONTH_DAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

@Component({
  selector: 'app-weekly-summary',
  templateUrl: './weekly-summary.component.html',
  styleUrl: './weekly-summary.component.css',
})
export class WeeklySummaryComponent {
  protected readonly summaryService = inject(SummaryService);
  protected readonly summary = this.summaryService.weeklySummary;

  protected readonly weekRangeLabel = computed(() => {
    const { weekStartMs, weekEndMs } = this.summary().week;
    const start = new Date(weekStartMs);
    const end = new Date(weekEndMs);
    const startLabel = MONTH_DAY_FORMATTER.format(start);
    const endLabel = MONTH_DAY_FORMATTER.format(end);

    if (start.getFullYear() === end.getFullYear()) {
      return `${startLabel} – ${endLabel}, ${end.getFullYear()}`;
    }
    return `${startLabel}, ${start.getFullYear()} – ${endLabel}, ${end.getFullYear()}`;
  });

  protected formatDurationHours(durationMs: number): string {
    return formatHours(durationMs);
  }
}
