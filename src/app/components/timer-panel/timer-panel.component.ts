import { Component, computed, inject, signal } from '@angular/core';
import { formatClockDuration } from '../../core/week-utils';
import { SessionService } from '../../services/session.service';

@Component({
  selector: 'app-timer-panel',
  templateUrl: './timer-panel.component.html',
  styleUrl: './timer-panel.component.css',
})
export class TimerPanelComponent {
  protected readonly session = inject(SessionService);
  protected readonly subjectInput = signal('');

  protected readonly formattedClock = computed(() =>
    formatClockDuration(this.session.elapsedMs()),
  );
  protected readonly isLocked = computed(() => this.session.status() !== 'idle');
  protected readonly isRunning = computed(() => this.session.status() === 'running');

  protected onSubjectInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.subjectInput.set(target.value);
  }

  protected selectSubject(subject: string): void {
    if (this.isLocked()) {
      return;
    }
    this.subjectInput.set(subject);
  }

  protected onStart(): void {
    this.session.start(this.subjectInput());
  }

  protected onStop(): void {
    this.session.stop();
  }
}
