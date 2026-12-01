import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { RecoveryBannerComponent } from './components/recovery-banner/recovery-banner.component';
import { TimerPanelComponent } from './components/timer-panel/timer-panel.component';
import { WeeklySummaryComponent } from './components/weekly-summary/weekly-summary.component';
import { SessionService } from './services/session.service';

@Component({
  selector: 'app-root',
  imports: [RecoveryBannerComponent, TimerPanelComponent, WeeklySummaryComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly session = inject(SessionService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    const onVisibilityChange = () => {
      if (this.doc.visibilityState === 'hidden') {
        this.session.flushHeartbeat();
      }
    };
    const onUnload = () => {
      this.session.flushHeartbeat();
    };

    this.doc.addEventListener('visibilitychange', onVisibilityChange);
    const win = this.doc.defaultView;
    win?.addEventListener('pagehide', onUnload);
    win?.addEventListener('beforeunload', onUnload);

    this.destroyRef.onDestroy(() => {
      this.doc.removeEventListener('visibilitychange', onVisibilityChange);
      win?.removeEventListener('pagehide', onUnload);
      win?.removeEventListener('beforeunload', onUnload);
    });
  }
}
