import { Injectable } from '@angular/core';

/** Time provider abstraction allowing deterministic time control in tests. */
export abstract class Clock {
  abstract now(): number;
}

/** Production clock backed by the system wall clock. */
@Injectable()
export class SystemClock extends Clock {
  override now(): number {
    return Date.now();
  }
}

/** Deterministic in-memory clock for unit and component tests. */
export class FakeClock extends Clock {
  constructor(private currentMs = 0) {
    super();
  }

  override now(): number {
    return this.currentMs;
  }

  setNow(epochMs: number): void {
    this.currentMs = epochMs;
  }

  advanceBy(ms: number): void {
    this.currentMs += ms;
  }
}
