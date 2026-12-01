# Quickstart & Validation Guide: Study Timer

**Feature**: `001-study-timer`  
**Date**: 2026-12-01

## Prerequisites

- Node.js & npm installed
- Dependencies installed in repository root:
  ```bash
  npm install
  ```

## Automated Test Verification

Run the Vitest unit and component test suite once (non-watch mode):

```bash
npx ng test --watch=false
```

Expected: All co-located `*.spec.ts` suites pass with 0 failures (`Clock`, `StorageService`, `week-utils`, `SessionService`, `SummaryService`, UI components, and `App`).

## Run Application Locally

```bash
npm start
```

Open the served URL (default `http://localhost:4200/`) in a browser.

## End-to-End Validation Scenarios

1. **Blank Subject Validation (FR-002 / Edge Case 4)**:
   - Leave the subject field empty (or type spaces) and click **Start**.
   - Verify no timer starts and a clear validation message asks for a subject.
2. **Start, Live Clock & Single-Session Guard (FR-001, FR-003, FR-004)**:
   - Pick `"Math"` (or type `"Physics"`) and click **Start**.
   - Verify the running clock increments every second (`00:00:01`, `00:00:02`, ...), and starting a second session is disabled/blocked while active.
3. **Under-1-Minute Discard Rule (FR-007 / Edge Case 3)**:
   - Stop a running session before `00:01:00` (60 seconds).
   - Verify it does not appear in the Weekly Summary and a message notes sessions under 1 minute are not logged.
4. **Session Logging & Weekly Summary (FR-006, FR-014, FR-015, Edge Case 5)**:
   - Complete a session of at least 1 minute and click **Stop**.
   - Verify the Weekly Summary for the current Monday–Sunday week immediately displays the subject and updated total hours.
   - Click **Previous Week** to navigate to a prior week with no logs and verify the friendly `"no sessions yet"` message appears; verify **Next Week** returns up to the current week and cannot advance into future weeks.
5. **Mid-Session Interruption Recovery (FR-008..FR-012 / Edge Case 1)**:
   - Start a session, let it run past 1 minute (or past the heartbeat interval), then close/refresh the browser tab without pressing Stop.
   - Reopen the app and verify the recovery banner displays the unfinished session's subject, start time, and elapsed time up to last activity with **Save**, **Resume**, and **Discard** actions.
   - Verify **Save** logs the partial duration (if `>= 1 min`), **Resume** continues counting upward from the preserved duration without counting closed time, and **Discard** clears the session without logging.
6. **Midnight / Week-Boundary Attribution (FR-013 / Edge Case 2)**:
   - Covered deterministically in `SummaryService` and `week-utils` unit tests using `FakeClock`: a session starting Sunday `23:50` and ending Monday `00:25` counts entirely toward the Sunday week in which it started.

For entity details and service interfaces, see [data-model.md](./data-model.md) and [contracts/services.md](./contracts/services.md).
