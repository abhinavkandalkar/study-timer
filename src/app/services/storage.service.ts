import { inject, Injectable, InjectionToken } from '@angular/core';

/** Injectable storage backend defaulting to browser `localStorage` when available. */
export const STORAGE_BACKEND = new InjectionToken<Storage | null>('STORAGE_BACKEND', {
  providedIn: 'root',
  factory: () => {
    try {
      return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;
    } catch {
      return null;
    }
  },
});

/** Safe JSON persistence wrapper around `Storage` (`localStorage` in production). */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly backend = inject(STORAGE_BACKEND, { optional: true }) ?? null;

  getItem<T>(key: string, fallback: T): T {
    if (!this.backend) {
      return fallback;
    }
    try {
      const raw = this.backend.getItem(key);
      if (raw === null) {
        return fallback;
      }
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  setItem<T>(key: string, value: T): void {
    if (!this.backend) {
      return;
    }
    try {
      this.backend.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or security errors so timer workflows remain non-blocking.
    }
  }

  removeItem(key: string): void {
    if (!this.backend) {
      return;
    }
    try {
      this.backend.removeItem(key);
    } catch {
      // Ignore storage security errors.
    }
  }
}
