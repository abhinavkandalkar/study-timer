# TDD Log: Study Timer

## T010 — RED

```text
X [ERROR] Could not resolve "./session.service"
    src/app/services/session.service.spec.ts:4:31:
      4 │ import { SessionService } from './session.service';
X [ERROR] TS2307: Cannot find module './session.service' or its corresponding type declarations.
```

## T011 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 22ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 32ms
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 34ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 114ms
 ✓  study-timer  src/app/services/session.service.spec.ts (8 tests) 141ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 261ms

 Test Files  6 passed (6)
      Tests  37 passed (37)
```

## T012 — RED

Command: `npx ng test --watch=false`

```text
Application bundle generation failed.
X [ERROR] TS2339: Property 'flushHeartbeat' does not exist on type 'SessionService'.
X [ERROR] TS2339: Property 'pendingRecovery' does not exist on type 'SessionService'.
X [ERROR] TS2339: Property 'recoverSave' does not exist on type 'SessionService'.
X [ERROR] TS2339: Property 'recoverResume' does not exist on type 'SessionService'.
X [ERROR] TS2339: Property 'recoverDiscard' does not exist on type 'SessionService'.
```

## T013 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 13ms
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 10ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 8ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 33ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 94ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 52ms

 Test Files  6 passed (6)
      Tests  43 passed (43)
```

## T014 — RED

Command: `npx ng test --watch=false`

```text
Application bundle generation failed.
X [ERROR] Could not resolve "./summary.service"
    src/app/services/summary.service.spec.ts:7:31
X [ERROR] TS2307: Cannot find module './summary.service' or its corresponding type declarations.
```

## T015 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 12ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 12ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 43ms
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 14ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 129ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 56ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 83ms

 Test Files  7 passed (7)
      Tests  48 passed (48)
```

## T016 — RED

Command: `npx ng test --watch=false`

```text
Application bundle generation failed.
X [ERROR] Could not resolve "./timer-panel.component"
    src/app/components/timer-panel/timer-panel.component.spec.ts:6:36
X [ERROR] TS2307: Cannot find module './timer-panel.component' or its corresponding type declarations.
```

## T017 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 7ms
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 8ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 13ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 48ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 52ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 110ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 82ms
 ✓  study-timer  src/app/components/timer-panel/timer-panel.component.spec.ts (6 tests) 162ms

 Test Files  8 passed (8)
      Tests  54 passed (54)
```

## T018 — RED

Command: `npx ng test --watch=false`

```text
Application bundle generation failed.
X [ERROR] Could not resolve "./weekly-summary.component"
    src/app/components/weekly-summary/weekly-summary.component.spec.ts:6:39
X [ERROR] TS2307: Cannot find module './weekly-summary.component' or its corresponding type declarations.
```

## T019 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 11ms
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 11ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 9ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 46ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 89ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 110ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 44ms
 ✓  study-timer  src/app/components/timer-panel/timer-panel.component.spec.ts (6 tests) 153ms
 ✓  study-timer  src/app/components/weekly-summary/weekly-summary.component.spec.ts (3 tests) 79ms

 Test Files  9 passed (9)
      Tests  57 passed (57)
```

## T020 — RED

Command: `npx ng test --watch=false`

```text
Application bundle generation failed.
X [ERROR] Could not resolve "./recovery-banner.component"
    src/app/components/recovery-banner/recovery-banner.component.spec.ts:6:40
X [ERROR] TS2307: Cannot find module './recovery-banner.component' or its corresponding type declarations.
```

## T021 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 14ms
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 12ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 12ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 147ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 61ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 48ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 95ms
 ✓  study-timer  src/app/components/timer-panel/timer-panel.component.spec.ts (6 tests) 182ms
 ✓  study-timer  src/app/components/weekly-summary/weekly-summary.component.spec.ts (3 tests) 125ms
 ✓  study-timer  src/app/components/recovery-banner/recovery-banner.component.spec.ts (5 tests) 134ms

 Test Files  10 passed (10)
      Tests  62 passed (62)
```

## T022 — RED

Command: `npx ng test --watch=false`

```text
 ❯  study-timer  src/app/app.config.spec.ts (2 tests | 2 failed)
   × provides SystemClock for Clock and browser localStorage for STORAGE_BACKEND
     ɵNotFound: NG0201: No provider found for `Clock`.
   × allows SessionService and SummaryService to be instantiated from appConfig providers
     ɵNotFound: NG0201: No provider found for `Clock`.

 Test Files  1 failed | 10 passed (11)
      Tests  2 failed | 62 passed (64)
```

## T023 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 11ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 11ms
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 13ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 44ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 52ms
 ✓  study-timer  src/app/app.config.spec.ts (2 tests) 26ms
 ✓  study-timer  src/app/app.spec.ts (2 tests) 111ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 81ms
 ✓  study-timer  src/app/components/weekly-summary/weekly-summary.component.spec.ts (3 tests) 114ms
 ✓  study-timer  src/app/components/recovery-banner/recovery-banner.component.spec.ts (5 tests) 115ms
 ✓  study-timer  src/app/components/timer-panel/timer-panel.component.spec.ts (6 tests) 163ms

 Test Files  11 passed (11)
      Tests  64 passed (64)
```

## T024 — RED

Command: `npx ng test --watch=false`

```text
 ❯  study-timer  src/app/app.spec.ts (4 tests | 4 failed)
   × renders the Study Timer title, timer panel, and weekly summary without starter welcome text
   × logs a completed session from TimerPanel into WeeklySummary
   × flushes heartbeat snapshot on visibilitychange (hidden), pagehide, and beforeunload
   × displays recovery banner on boot with unfinished session and updates summary when saved

 Test Files  1 failed | 10 passed (11)
      Tests  4 failed | 62 passed (66)
```

## T025 — GREEN

Command: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/components/recovery-banner/recovery-banner.component.spec.ts (5 tests) 212ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 70ms
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 14ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 16ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 75ms
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 16ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 137ms
 ✓  study-timer  src/app/app.config.spec.ts (2 tests) 42ms
 ✓  study-timer  src/app/components/timer-panel/timer-panel.component.spec.ts (6 tests) 251ms
 ✓  study-timer  src/app/app.spec.ts (4 tests) 294ms
 ✓  study-timer  src/app/components/weekly-summary/weekly-summary.component.spec.ts (3 tests) 160ms

 Test Files  11 passed (11)
      Tests  66 passed (66)
```

## T026 — Edge-Case & Regression Audit

Added two end-to-end integration tests in `src/app/app.spec.ts` covering:
1. Resuming an interrupted session across the Sunday-to-Monday week boundary (`23:50` Sunday -> reopened `00:10` Monday) and verifying full attribution to the Sunday start week.
2. Saving an under-1-minute unfinished session from the recovery banner followed by rapid Start → Stop (`< 1 min`) → Start (`>= 1 min`) with whitespace/casing variations.

- Behavior was **already covered** in pure services; no production code changes were needed (first run caught a missing `fixture.detectChanges()` between Start and Stop clicks in the new test, corrected in `app.spec.ts`).
- Result: `11` test files passed, `68` tests passed.

## T027 — Final Test & Production Build Verification

Command 1: `npx ng test --watch=false`

```text
 ✓  study-timer  src/app/app.config.spec.ts (2 tests) 25ms
 ✓  study-timer  src/app/services/storage.service.spec.ts (6 tests) 31ms
 ✓  study-timer  src/app/core/models.spec.ts (7 tests) 6ms
 ✓  study-timer  src/app/core/clock.spec.ts (4 tests) 11ms
 ✓  study-timer  src/app/services/session.service.spec.ts (14 tests) 78ms
 ✓  study-timer  src/app/core/week-utils.spec.ts (10 tests) 9ms
 ✓  study-timer  src/app/services/summary.service.spec.ts (5 tests) 54ms
 ✓  study-timer  src/app/components/recovery-banner/recovery-banner.component.spec.ts (5 tests) 102ms
 ✓  study-timer  src/app/components/timer-panel/timer-panel.component.spec.ts (6 tests) 146ms
 ✓  study-timer  src/app/components/weekly-summary/weekly-summary.component.spec.ts (3 tests) 93ms
 ✓  study-timer  src/app/app.spec.ts (6 tests) 143ms

 Test Files  11 passed (11)
      Tests  68 passed (68)
```

Command 2: `npx ng build`

```text
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-V2OCFGB7.js    | main          | 138.81 kB |                40.36 kB
styles-GCF66ZBY.css | styles        | 259 bytes |               259 bytes

                    | Initial total | 139.07 kB |                40.62 kB

Application bundle generation complete. [3.086 seconds]
Output location: C:\Users\AbhinavKhandalkar\Downloads\Bolt\study-timer\dist\study-timer
```
