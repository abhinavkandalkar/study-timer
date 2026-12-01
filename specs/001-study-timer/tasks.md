# Tasks: Study Timer

**Input**: Design documents from `specs/001-study-timer/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/services.md`, `quickstart.md`

**Tests**: TDD is REQUIRED across all tasks. Every module and component task is paired with an explicit **write failing test first** step (`*.spec.ts` co-located beside its source file) verified with `npx ng test --watch=false` before its implementation step.

**Organization**: Ordered strictly so **pure domain logic comes first** (`models`, `Clock`, `week-utils`, `StorageService`, `SessionService`, `SummaryService`) and **standalone UI components come last** (`TimerPanelComponent`, `WeeklySummaryComponent`, `RecoveryBannerComponent`, `App`), while preserving `[US1]`, `[US2]`, and `[US3]` story traceability.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story traceability (`[US1]` Session Timing, `[US2]` Weekly Summary, `[US3]` Mid-Session Recovery)
- Exact file paths are included in every task description.

---

## Phase 1: Setup & Baseline Verification

**Purpose**: Verify the existing Angular 22 + Vitest test runner before writing domain tests and logic.

- [ ] T001 Verify baseline Vitest runner execution with `npx ng test --watch=false` against existing `src/app/app.spec.ts`

---

## Phase 2: Foundational Pure Logic (Models, Clock, Week Utils, StorageService)

**Purpose**: Core types, deterministic time abstraction, Monday–Sunday calendar math, and safe `localStorage` persistence wrapper. **CRITICAL**: Must complete before `SessionService`, `SummaryService`, or any UI work.

### 2.1 Domain Models & Constants (`src/app/core/models.ts`)

- [ ] T002 Write failing unit tests first for domain constants (`MIN_SESSION_DURATION_MS = 60_000`, `DEFAULT_SUBJECTS`, `STORAGE_KEYS`) and `normalizeSubject` / `normalizeSubjectKey` helpers in `src/app/core/models.spec.ts`
- [ ] T003 Implement `StudySession`, `ActiveSessionSnapshot`, `TimerStatus`, `SessionFeedback`, `StopResult`, `SubjectTotal`, `WeekRange`, `WeeklySummary`, constants, and subject normalization helpers in `src/app/core/models.ts` (make T002 pass)

### 2.2 Clock Abstraction (`src/app/core/clock.ts`)

- [ ] T004 Write failing unit tests first for `SystemClock.now()` and `FakeClock` (`setNow`, `advanceBy`) in `src/app/core/clock.spec.ts`
- [ ] T005 Implement abstract `Clock`, `SystemClock`, and `FakeClock` test helper in `src/app/core/clock.ts` (make T004 pass)

### 2.3 Monday–Sunday Week & Duration Utilities (`src/app/core/week-utils.ts`)

- [ ] T006 Write failing unit tests first for `getWeekStartMs` (Mon–Sun alignment, Sunday edge), `getWeekRange`, `shiftWeekStartMs` (DST-safe +/- week shifting), `formatClockDuration` (`HH:MM:SS`), and `formatHours` in `src/app/core/week-utils.spec.ts`
- [ ] T007 Implement pure local-calendar Monday–Sunday utilities and duration/hours formatters in `src/app/core/week-utils.ts` (make T006 pass)

### 2.4 Storage Wrapper (`src/app/services/storage.service.ts`)

- [ ] T008 Write failing unit tests first for `StorageService` (`getItem`, `setItem`, `removeItem`, malformed JSON fallback, missing/throwing storage safety, in-memory `STORAGE_BACKEND` stub) in `src/app/services/storage.service.spec.ts`
- [ ] T009 Implement `STORAGE_BACKEND` injection token and `StorageService` wrapper around browser `localStorage` in `src/app/services/storage.service.ts` (make T008 pass)

**Checkpoint**: All foundational pure modules (`models`, `Clock`, `week-utils`, `StorageService`) are tested and passing via `npx ng test --watch=false`.

---

## Phase 3: Pure Logic — `SessionService` (US1 Core Timing & US3 Mid-Session Recovery)

**Purpose**: Complete session lifecycle, validation, 1-minute threshold, subject persistence, periodic heartbeat, and Save/Resume/Discard recovery using injected `Clock` and `StorageService`.

### 3.1 Core Session Start, Stop, Validation & Single-Session Guard (US1)

**Goal**: Enforce non-empty subjects, single active session, 1-second elapsed clock tracking, and >= 60-second logging threshold.  
**Independent Test**: Verified in `src/app/services/session.service.spec.ts` using `FakeClock`, Vitest fake timers, and an in-memory `STORAGE_BACKEND`.

- [x] T010 [US1] Write failing unit tests first for `SessionService` start/stop flows (reject blank/whitespace subject, block second concurrent session, track live `elapsedMs` with `FakeClock`, discard `< 60_000 ms` with notice, log `>= 60_000 ms` with `subject`, `subjectKey`, `startTimeMs`, `durationMs`, persist and deduplicate subjects case-insensitively) in `src/app/services/session.service.spec.ts`
- [x] T011 [US1] Implement `SessionService` core signals (`status`, `activeSubject`, `startTimeMs`, `elapsedMs`, `sessions`, `subjects`, `feedback`) and `start()`, `stop()`, `clearFeedback()`, `ngOnDestroy()` in `src/app/services/session.service.ts` (make T010 pass)

### 3.2 Mid-Session Heartbeat & Save / Resume / Discard Recovery (US3)

**Goal**: Preserve partial elapsed time across unexpected/intentional app closure and allow Save, Resume (without counting closed downtime), or Discard upon reopen while blocking new sessions until resolved.  
**Independent Test**: Verified in `src/app/services/session.service.spec.ts` by pre-populating an `ActiveSessionSnapshot` in storage or advancing heartbeat timers before re-instantiating `SessionService`.

- [x] T012 [US3] Write failing unit tests first for heartbeat persistence (`flushHeartbeat()`), `recovery-pending` detection on service boot, blocking `start()` while `recovery-pending`, `recoverSave()` (`>= 1 min` logged with original `startTimeMs` and last-active elapsed time; `< 1 min` not logged with notice), `recoverResume()` (continues from preserved elapsed time without counting closed downtime), and `recoverDiscard()` in `src/app/services/session.service.spec.ts`
- [x] T013 [US3] Implement periodic heartbeat, `flushHeartbeat()`, boot-time recovery detection, `pendingRecovery` signal, `recoverSave()`, `recoverResume()`, and `recoverDiscard()` in `src/app/services/session.service.ts` (make T012 pass)

**Checkpoint**: `SessionService` fully satisfies US1 and US3 requirements in pure TypeScript tests without any UI dependencies.

---

## Phase 4: Pure Logic — `SummaryService` (US2 Weekly Summary & History Navigation)

**Purpose**: Aggregate total hours per subject per Monday–Sunday week based strictly on session start timestamp, support previous/next week navigation up to the current week, and report empty weeks.

**Goal**: Provide reactive `weeklySummary` and week navigation signals decoupled from UI rendering.  
**Independent Test**: Verified in `src/app/services/summary.service.spec.ts` using `FakeClock` and controlled session logs covering multi-subject totals, Sunday 23:50 → Monday 00:25 boundary sessions, midnight crossings, empty weeks, and forward-navigation bounds.

- [x] T014 [US2] Write failing unit tests first for `SummaryService` (current Monday–Sunday week default, per-subject hour totals with case-insensitive grouping, midnight & Sunday-to-Monday start-time attribution, `previousWeek()` / `nextWeek()` / `goToCurrentWeek()`, `canGoNext` guard against future weeks, and `isEmpty: true` on weeks with zero sessions) in `src/app/services/summary.service.spec.ts`
- [x] T015 [US2] Implement `SummaryService` (`selectedWeekStartMs`, `canGoNext`, `weeklySummary`, `previousWeek()`, `nextWeek()`, `goToCurrentWeek()`) in `src/app/services/summary.service.ts` (make T014 pass)

**Checkpoint**: All pure domain logic (`models`, `Clock`, `week-utils`, `StorageService`, `SessionService`, `SummaryService`) is complete and verified via `npx ng test --watch=false`.

---

## Phase 5: Standalone UI Components & Application Shell

**Purpose**: Thin, accessible standalone Angular components bound to `SessionService` and `SummaryService`, DI provider configuration, and browser lifecycle (`visibilitychange`, `pagehide`, `beforeunload`) integration.

### 5.1 Timer Panel Component (`src/app/components/timer-panel/`) — US1

- [ ] T016 [P] [US1] Write failing component tests first for `TimerPanelComponent` (subject quick-pick & custom text input, blank-subject validation feedback, live `HH:MM:SS` running clock display, disabling Start / subject changes while running or recovery-pending, Stop button logging / `< 1 min` notice) in `src/app/components/timer-panel/timer-panel.component.spec.ts`
- [ ] T017 [US1] Implement `TimerPanelComponent` standalone component, template, and styles in `src/app/components/timer-panel/timer-panel.component.ts`, `src/app/components/timer-panel/timer-panel.component.html`, and `src/app/components/timer-panel/timer-panel.component.css` (make T016 pass)

### 5.2 Weekly Summary Component (`src/app/components/weekly-summary/`) — US2

- [ ] T018 [P] [US2] Write failing component tests first for `WeeklySummaryComponent` (Monday–Sunday date range header, per-subject hours list, Previous/Next/Current week buttons with Next disabled on current week, and friendly `"no sessions yet"` message when empty) in `src/app/components/weekly-summary/weekly-summary.component.spec.ts`
- [ ] T019 [US2] Implement `WeeklySummaryComponent` standalone component, template, and styles in `src/app/components/weekly-summary/weekly-summary.component.ts`, `src/app/components/weekly-summary/weekly-summary.component.html`, and `src/app/components/weekly-summary/weekly-summary.component.css` (make T018 pass)

### 5.3 Recovery Banner Component (`src/app/components/recovery-banner/`) — US3

- [ ] T020 [P] [US3] Write failing component tests first for `RecoveryBannerComponent` (hidden when `pendingRecovery` is null; displays unfinished session subject, start time, and last-active elapsed duration when present; triggers `recoverSave()`, `recoverResume()`, and `recoverDiscard()` actions) in `src/app/components/recovery-banner/recovery-banner.component.spec.ts`
- [ ] T021 [US3] Implement `RecoveryBannerComponent` standalone component, template, and styles in `src/app/components/recovery-banner/recovery-banner.component.ts`, `src/app/components/recovery-banner/recovery-banner.component.html`, and `src/app/components/recovery-banner/recovery-banner.component.css` (make T020 pass)

### 5.4 Application DI Providers & Root Shell (`src/app/`) — US1, US2, US3

- [ ] T022 [US1] Write failing DI provider tests first for `appConfig` resolving `Clock` (`SystemClock`) and `STORAGE_BACKEND` in `src/app/app.config.spec.ts`
- [ ] T023 [US1] Configure root providers for `Clock` (`SystemClock`) and `STORAGE_BACKEND` in `src/app/app.config.ts` (make T022 pass)
- [ ] T024 [US1] Write failing integration tests first for root `App` component rendering `RecoveryBannerComponent`, `TimerPanelComponent`, and `WeeklySummaryComponent` together and flushing heartbeat on `visibilitychange` / `pagehide` / `beforeunload` in `src/app/app.spec.ts`
- [ ] T025 [US1] Implement root `App` standalone component, layout template, global styles, and lifecycle heartbeat flush listeners in `src/app/app.ts`, `src/app/app.html`, `src/app/app.css`, and `src/styles.css` (make T024 pass)

**Checkpoint**: All user stories (US1, US2, US3) work end-to-end in the UI and pass component/integration tests.

---

## Phase 6: Polish & Final Verification

**Purpose**: Cross-cutting visual polish, regression verification, production build check, and `quickstart.md` scenario validation.

- [ ] T026 Write failing regression/edge-case test(s) if any uncovered edge case remains (e.g., rapid Start→Stop→Start across midnight + recovery persistence round-trip) in `src/app/app.spec.ts`, then verify full suite passes with `npx ng test --watch=false`
- [ ] T027 Run production build verification (`npx ng build`) and execute manual validation checklist from `specs/001-study-timer/quickstart.md`

---

## Dependencies & Execution Order

### Strict Layer Order (Per Architecture Plan)

```text
Phase 1 (Setup)
   │
   ▼
Phase 2 (Pure Foundation: models → Clock → week-utils → StorageService)
   │
   ▼
Phase 3 (Pure Logic: SessionService [US1 + US3])
   │
   ▼
Phase 4 (Pure Logic: SummaryService [US2])
   │
   ▼
Phase 5 (UI Components: TimerPanel [US1], WeeklySummary [US2], RecoveryBanner [US3] → App Config & Shell)
   │
   ▼
Phase 6 (Polish & Verification)
```

### Task-Level Dependencies & Parallel Opportunities

- **Within Phase 2**: `models` (`T002`–`T003`), `Clock` (`T004`–`T005`), `week-utils` (`T006`–`T007`), and `StorageService` (`T008`–`T009`) touch separate files and can be developed in sequence or parallel once `T001` passes (`T002`–`T003` first since `week-utils` uses `WeekRange` from `models.ts`).
- **Phase 3 (`SessionService`)** depends on Phase 2 (`models`, `Clock`, `StorageService`).
- **Phase 4 (`SummaryService`)** depends on Phase 2 (`models`, `Clock`, `week-utils`) and Phase 3 (`SessionService.sessions`).
- **Within Phase 5 (UI)**: Once Phases 3 & 4 are done, the three feature component test/implementation pairs (`TimerPanelComponent` `T016`–`T017`, `WeeklySummaryComponent` `T018`–`T019`, `RecoveryBannerComponent` `T020`–`T021`) operate on independent directories and can run in parallel before `app.config` (`T022`–`T023`) and `App` (`T024`–`T025`).

### Implementation Strategy

1. **Pure Logic First (Phases 2–4)**: Every business rule (subject validation, 1-minute minimum, single-session lock, heartbeat recovery, Monday–Sunday week math, midnight boundary attribution) is test-driven and proven in fast headless Vitest tests using `FakeClock` before touching any HTML/CSS.
2. **UI Last (Phase 5)**: Bind thin standalone components to verified service signals, test each component in isolation, and wire root lifecycle hooks in `App`.
3. **TDD Discipline**: Never write production code in `*.ts` until its corresponding `*.spec.ts` test is written and observed failing with `npx ng test --watch=false`.
