# Research & Technical Decisions: Study Timer

**Feature**: `001-study-timer`  
**Date**: 2026-12-01

## 1. Clock Abstraction for Deterministic Testing

- **Decision**: Introduce an injectable `Clock` abstraction (abstract class / injection token) with `now(): number` (epoch milliseconds) backed by `Date.now()` in production, and inject it into `SessionService`, `SummaryService`, and pure date helpers.
- **Rationale**: Study timer behavior depends heavily on elapsed time, the 60-second logging threshold, heartbeat timestamps, midnight crossings, and Sunday-to-Monday week boundaries. Injecting `Clock` avoids brittle real-time waits or global `Date` monkeypatching in unit tests. Tests can provide a `FakeClock` with `setNow(ms)` and `advanceBy(ms)` alongside Vitest fake timers (`vi.useFakeTimers()`) for interval ticks.
- **Alternatives Considered**:
  - Relying solely on `vi.setSystemTime()` with global `Date.now()`: Works in Vitest, but couples tests to global timer state and makes component/service injection contracts implicit rather than explicit.
  - Passing `now` into every method manually: Adds boilerplate to UI callers and increases risk of inconsistent timestamps between components and services.

## 2. Local Persistence via `StorageService` Wrapper

- **Decision**: Wrap browser `localStorage` inside `StorageService` backed by an injectable `Storage` token (defaulting to `window.localStorage`). Store JSON-serialized, version-namespaced keys:
  - `study-timer:v1:sessions` — array of completed `StudySession` records
  - `study-timer:v1:active-session` — single `ActiveSessionSnapshot` or absent when idle
  - `study-timer:v1:subjects` — persisted list of custom/used subject display names
- **Rationale**: Centralizing `localStorage` access in `StorageService` keeps `SessionService` and `SummaryService` free of direct DOM/browser globals, handles malformed JSON or storage errors safely (falling back to empty defaults rather than crashing), and enables isolated unit tests using an in-memory `Storage` stub. Separating the active snapshot key from the completed sessions array avoids rewriting the entire session history on every heartbeat tick.
- **Alternatives Considered**:
  - IndexedDB: Asynchronous API adds complexity unnecessary for single-student local study logs (hundreds to low thousands of small objects fit comfortably within `localStorage`'s ~5 MB limit).
  - Single monolithic JSON blob in `localStorage`: Rewriting all historical sessions every few seconds on heartbeat risks unnecessary serialization work and partial-write fragility.

## 3. Mid-Session Heartbeat & Recovery Semantics

- **Decision**: While a session is running, `SessionService` tracks:
  - `startTimeMs`: original session start timestamp (never mutated on Resume; determines the day and week the session belongs to)
  - `accumulatedBeforeRunMs`: `0` for a newly started session, or the recovered `accumulatedElapsedMs` when resumed
  - `runSegmentStartMs`: `clock.now()` when started or resumed
  A 1-second UI tick updates the displayed elapsed time (`accumulatedBeforeRunMs + (clock.now() - runSegmentStartMs)`), and a periodic heartbeat (every 5 seconds) plus browser lifecycle hooks (`visibilitychange` to `hidden`, `pagehide`, `beforeunload`) call `flushHeartbeat()` to persist `{ subject, startTimeMs, accumulatedElapsedMs, lastActiveAtMs }` to `StorageService`.
- **Rationale**:
  - On **Save** after reopening: The session logs `durationMs = snapshot.accumulatedElapsedMs` (the time counted up to when the app was last active), subject to the 1-minute (`>= 60_000 ms`) minimum rule.
  - On **Resume** after reopening: The timer continues counting upward from `snapshot.accumulatedElapsedMs` starting from `clock.now()`, without counting the closed downtime while the app was not active.
  - On **Discard**: The snapshot is removed and no session is logged.
  - While an unfinished snapshot is pending recovery (`status === 'recovery-pending'`), starting a new session is blocked so the single-active-session invariant holds.
- **Alternatives Considered**:
  - Calculating recovery duration as `reopenTime - startTime`: Would falsely count hours or days when the browser/laptop was closed as study time.
  - Flushing `localStorage` every 1 second: Possible, though 5-second heartbeats combined with immediate lifecycle flush (`visibilitychange` / `pagehide` / `beforeunload`) minimize disk writes while keeping worst-case crash loss within a few seconds.

## 4. Monday–Sunday Calendar Week & Boundary Assignment

- **Decision**: Use pure local-calendar date utilities (operating on `Date` instances constructed from epoch ms) rather than fixed `7 * 86_400_000` ms arithmetic:
  - `getWeekStartMs(epochMs)`: Given any timestamp, convert to local `Date`, compute Monday offset `const dayOffset = (date.getDay() + 6) % 7` (where Monday=0 .. Sunday=6), construct `new Date(y, m, d - dayOffset, 0, 0, 0, 0).getTime()`.
  - `getWeekEndExclusiveMs(weekStartMs)`: Construct `new Date(y, m, d + 7, 0, 0, 0, 0).getTime()` from `weekStartMs`.
  - A `StudySession` belongs to a week if and only if `session.startTimeMs >= weekStartMs && session.startTimeMs < weekEndExclusiveMs`.
- **Rationale**:
  - Local calendar arithmetic handles Daylight Saving Time (23-hour or 25-hour days) accurately so Monday 00:00:00.000 never drifts to 23:00 or 01:00.
  - Filtering exclusively by `session.startTimeMs` satisfies Edge Case (2): any session starting on Sunday night and ending Monday morning counts entirely toward the Sunday day and week in which it started.
- **Alternatives Considered**:
  - Fixed millisecond week offsets (`+ 604_800_000`): Drifts by 1 hour across DST transitions.
  - Splitting cross-midnight sessions across two days/weeks: Explicitly contradicts requirement "(2) A session crossing midnight or a week boundary counts toward the day it started."

## 5. Subject Normalization & Minimum Duration Rule

- **Decision**:
  - Normalize subject strings on input by trimming leading/trailing whitespace (`subject.trim()`). Reject empty strings (prevent start with a validation message).
  - Compute `subjectKey = trimmed.toLowerCase()` for deduplication and weekly aggregation so `"math"` and `"Math"` merge under one subject entry, preserving the canonical display name.
  - Enforce `MIN_SESSION_DURATION_MS = 60_000` (60 seconds) in both `stop()` and `recoverSave()`. Any session with `durationMs < 60_000` is discarded without persisting to the session log, and `SessionService` exposes a user-facing feedback status explaining that sessions under 1 minute are not logged.
- **Rationale**: Prevents trivial typos/whitespace or accidental multi-casing from fragmenting weekly hours, and guarantees consistent enforcement of the 1-minute rule across both normal Stop and Recovery Save paths.

## 6. Angular Standalone Architecture & Vitest Runner

- **Decision**:
  - Use Angular 22 standalone components with Angular signals (`signal`, `computed`) in services and components, keeping business state and rules inside `SessionService`, `SummaryService`, and `StorageService`, and keeping components thin/presentational.
  - Co-locate unit and component tests alongside source files as `*.spec.ts`, executed via `npx ng test --watch=false` (`@angular/build:unit-test` with Vitest 5 + `jsdom`).
- **Rationale**: Matches the existing Angular 22 + Vitest project configuration in `package.json`, `angular.json`, and `tsconfig.spec.json`, requires zero extra dependencies, and provides fast, deterministic feedback.
