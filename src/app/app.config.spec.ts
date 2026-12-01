import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { Clock, SystemClock } from './core/clock';
import { SessionService } from './services/session.service';
import { STORAGE_BACKEND } from './services/storage.service';
import { SummaryService } from './services/summary.service';

describe('appConfig', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('provides SystemClock for Clock and browser localStorage for STORAGE_BACKEND', () => {
    TestBed.configureTestingModule({
      providers: [...(appConfig.providers ?? [])],
    });

    const injector = TestBed.inject(EnvironmentInjector);
    const clock = injector.get(Clock);
    const storageBackend = injector.get(STORAGE_BACKEND);

    expect(clock).toBeInstanceOf(SystemClock);
    expect(storageBackend).toBe(window.localStorage);
  });

  it('allows SessionService and SummaryService to be instantiated from appConfig providers', () => {
    TestBed.configureTestingModule({
      providers: [...(appConfig.providers ?? [])],
    });

    const injector = TestBed.inject(EnvironmentInjector);
    runInInjectionContext(injector, () => {
      expect(injector.get(SessionService)).toBeTruthy();
      expect(injector.get(SummaryService)).toBeTruthy();
    });
  });
});
