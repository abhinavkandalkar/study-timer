import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { Clock, SystemClock } from './core/clock';
import { STORAGE_BACKEND } from './services/storage.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: Clock, useClass: SystemClock },
    {
      provide: STORAGE_BACKEND,
      useFactory: () => (typeof window !== 'undefined' ? window.localStorage : null),
    },
  ],
};
