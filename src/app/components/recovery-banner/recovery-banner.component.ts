import { Component, inject } from '@angular/core';
import { formatClockDuration } from '../../core/week-utils';
import { SessionService } from '../../services/session.service';

const START_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

@Component({
  selector: 'app-recovery-banner',
  templateUrl: './recovery-banner.component.html',
  styleUrl: './recovery-banner.component.css',
})
export class RecoveryBannerComponent {
  protected readonly session = inject(SessionService);

  protected formatStartTime(startTimeMs: number): string {
    return START_TIME_FORMATTER.format(new Date(startTimeMs));
  }

  protected formatElapsed(durationMs: number): string {
    return formatClockDuration(durationMs);
  }
}
