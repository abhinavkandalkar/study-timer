# Service & Component Contracts: Study Timer

**Feature**: `001-study-timer`  
**Date**: 2026-12-01

All domain logic lives in injectable Angular services decoupled from UI components. Components bind to read-only signals and invoke service methods.

## 1. `Clock` Abstraction (`src/app/core/clock.ts`)

```ts
export abstract class Clock {
  abstract now(): number;
}
```

- **Production provider**: `SystemClock` returning `Date.now()`.
- **Test provider**: `FakeClock` exposing `setNow(epochMs: number)` and `advanceBy(ms: number)` for deterministic unit tests.

---

## 2. `StorageService` (`src/app/services/storage.service.ts`)

Wraps browser `localStorage` behind an injectable `STORAGE_BACKEND` token (defaulting to `window.localStorage`).

### Public Contract
- `getItem<T>(key: string, fallback: T): T` — Reads and JSON-parses key; returns `fallback` when missing, inaccessible, or malformed JSON.
- `setItem<T>(key: string, value: T): void` — JSON-stringifies and writes value safely.
- `removeItem(key: string): void` — Removes key safely.

### Well-Known Storage Keys
- `STORAGE_KEYS.SESSIONS = 'study-timer:v1:sessions'`
- `STORAGE_KEYS.ACTIVE_SESSION = 'study-timer:v1:active-session'`
- `STORAGE_KEYS.SUBJECTS = 'study-timer:v1:subjects'`

---

## 3. `SessionService` (`src/app/services/session.service.ts`)

Owns active timer state, 1-second live elapsed calculation, heartbeat persistence, minimum-duration enforcement, subject list management, and mid-session recovery.

### Reactive State (Read-Only Signals)
- `status: Signal<'idle' | 'running' | 'recovery-pending'>`
- `activeSubject: Signal<string | null>`
- `startTimeMs: Signal<number | null>`
- `elapsedMs: Signal<number>` — Live elapsed time while running, or recovered elapsed time while `recovery-pending`
- `pendingRecovery: Signal<ActiveSessionSnapshot | null>` — Non-null when an unfinished session was found on initialization
- `sessions: Signal<readonly StudySession[]>` — Persisted completed sessions
- `subjects: Signal<readonly string[]>` — Merged starter + user-used subjects (deduplicated case-insensitively)
- `feedback: Signal<SessionFeedback | null>` — User-facing validation or status message (e.g., empty subject error, `< 1 minute` not logged notice, saved confirmation)

### Action Methods & Behavioral Guarantees
- `start(rawSubject: string): boolean`
  - Rejects and sets error feedback if `status() !== 'idle'`.
  - Trims `rawSubject`; if empty, rejects and sets validation feedback (`"Please select or enter a subject before starting."`).
  - Persists `ActiveSessionSnapshot` immediately, updates `status` to `'running'`, starts 1s display tick and periodic heartbeat (e.g., every 5s), and adds subject to known subjects if new.
  - Returns `true` if started, `false` otherwise.
- `stop(): StopResult`
  - No-op if `status() !== 'running'`.
  - Computes `durationMs = Math.max(0, clock.now() - runSegmentStartMs + accumulatedBeforeRunMs)`.
  - Clears intervals and removes active snapshot from `StorageService`.
  - If `durationMs < 60_000`: sets informational feedback (`"Sessions shorter than 1 minute are not logged."`), returns `{ logged: false, durationMs }`.
  - If `durationMs >= 60_000`: appends new `StudySession` to `sessions` and persists it; sets confirmation feedback, returns `{ logged: true, session }`.
  - Sets `status` to `'idle'`.
- `flushHeartbeat(): void`
  - If `status() === 'running'`, computes current `accumulatedElapsedMs` and persists updated `ActiveSessionSnapshot` with `lastActiveAtMs = clock.now()`.
  - Called periodically by the heartbeat timer and on browser lifecycle events (`visibilitychange` when hidden, `pagehide`, `beforeunload`).
- `recoverSave(): StopResult`
  - Valid only when `status() === 'recovery-pending'`.
  - Uses `snapshot.accumulatedElapsedMs` (time counted up to when the app was last active).
  - Applies the same `>= 60_000 ms` rule: logs `StudySession` with original `snapshot.startTimeMs` if `>= 1 minute`, otherwise discards with notice.
  - Clears `pendingRecovery` and active snapshot; returns `status` to `'idle'`.
- `recoverResume(): void`
  - Valid only when `status() === 'recovery-pending'`.
  - Transitions to `'running'` with original `snapshot.startTimeMs`, `accumulatedBeforeRunMs = snapshot.accumulatedElapsedMs`, and `runSegmentStartMs = clock.now()`.
  - Starts tick and heartbeat intervals; clears `pendingRecovery`.
- `recoverDiscard(): void`
  - Valid only when `status() === 'recovery-pending'`.
  - Removes active snapshot, clears `pendingRecovery`, sets `status` to `'idle'`.
- `clearFeedback(): void` — Clears `feedback` signal.
- `ngOnDestroy(): void` — Cleans up intervals/listeners.

---

## 4. `SummaryService` (`src/app/services/summary.service.ts`)

Computes Monday–Sunday weekly summaries from `SessionService.sessions()` and manages week navigation.

### Pure Date/Week Helpers (`src/app/core/week-utils.ts`)
- `getWeekStartMs(epochMs: number): number` — Local Monday `00:00:00.000`.
- `getWeekRange(weekStartMs: number, nowMs: number): WeekRange` — Local Monday–Sunday range + `isCurrentWeek`.
- `shiftWeekStartMs(weekStartMs: number, deltaWeeks: number): number` — DST-safe +/- week shifting.
- `formatHours(durationMs: number): string` — Consistent hours formatting (e.g., `"1.5 hrs"` or `"0.25 hrs"` / `"1h 30m (1.50 hrs)"`).

### Reactive State & Methods
- `selectedWeekStartMs: Signal<number>` — Defaults to `getWeekStartMs(clock.now())`.
- `canGoNext: Signal<boolean>` — True only when `selectedWeekStartMs() < getWeekStartMs(clock.now())` (prevents navigating into future weeks).
- `weeklySummary: Signal<WeeklySummary>` — Computed from `SessionService.sessions()` and `selectedWeekStartMs()`. Filters strictly by `session.startTimeMs >= weekStartMs && session.startTimeMs < weekEndExclusiveMs`, aggregates by `subjectKey`, and sets `isEmpty: subjects.length === 0`.
- `previousWeek(): void` — Shifts `selectedWeekStartMs` back by 1 week.
- `nextWeek(): void` — Shifts `selectedWeekStartMs` forward by 1 week if `canGoNext()`.
- `goToCurrentWeek(): void` — Resets `selectedWeekStartMs` to `getWeekStartMs(clock.now())`.

---

## 5. UI Components (`src/app/components/...`)

Standalone components with minimal presentation state only:
- `App` (`src/app/app.ts`) — Root shell coordinating `RecoveryBannerComponent`, `TimerPanelComponent`, and `WeeklySummaryComponent`, and wiring browser lifecycle unload/visibility listeners to `SessionService.flushHeartbeat()`.
- `RecoveryBannerComponent` — Shown when `SessionService.pendingRecovery()` is non-null; displays subject, start time, elapsed duration up to last active, and triggers `Save`, `Resume`, or `Discard`.
- `TimerPanelComponent` — Subject picker/input (datalist/quick-pick chips + custom text input), live running clock (`HH:MM:SS`), `Start` and `Stop` buttons, single-session lock state, and validation/status feedback.
- `WeeklySummaryComponent` — Displays Monday–Sunday week label, Previous / Current / Next week navigation, total hours per subject, and the `"No sessions yet"` empty-state message when `weeklySummary().isEmpty` is true.
