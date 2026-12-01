# Data Model: Study Timer

**Feature**: `001-study-timer`  
**Date**: 2026-12-01

## Entities

### 1. `StudySession`
Represents a completed, logged study session persisted in `localStorage`.

| Field | Type | Constraints / Rules |
|-------|------|---------------------|
| `id` | `string` | Unique identifier for the logged session (non-empty) |
| `subject` | `string` | Trimmed display name of the subject (non-empty, e.g., `"Math"`) |
| `subjectKey` | `string` | Normalized grouping key (`subject.trim().toLowerCase()`) |
| `startTimeMs` | `number` | Epoch milliseconds when the session originally started; determines calendar day and Monday–Sunday week |
| `durationMs` | `number` | Logged duration in milliseconds; MUST be `>= 60_000` (at least 1 minute) |

**Validation & Invariants**:
- `subject.trim().length > 0`
- `durationMs >= 60_000` (sessions `< 60_000` are never persisted as `StudySession` records)
- `startTimeMs` is immutable once the session begins (even across mid-session recovery/resume).

---

### 2. `ActiveSessionSnapshot`
Represents an in-progress or interrupted study session persisted in `localStorage` so partial time is preserved if the app closes mid-session.

| Field | Type | Constraints / Rules |
|-------|------|---------------------|
| `subject` | `string` | Trimmed display name of the active subject |
| `startTimeMs` | `number` | Original epoch milliseconds when the session first started |
| `accumulatedElapsedMs` | `number` | Active elapsed duration in milliseconds counted up to `lastActiveAtMs` (`>= 0`) |
| `lastActiveAtMs` | `number` | Epoch milliseconds of the most recent active heartbeat or flush |

**Lifecycle**:
- Created immediately when a session starts.
- Updated on every heartbeat tick and browser visibility/unload flush while running.
- Deleted when the session is stopped, saved via recovery, or discarded via recovery.

---

### 3. `TimerState` (State Machine)

```text
           [app boot: no snapshot]
                     │
                     ▼
                 ┌────────┐   start(subject)    ┌─────────┐
                 │  idle  │ ──────────────────► │ running │
                 └────────┘                     └─────────┘
                     ▲                               │
                     │         stop()                │
                     └───────────────────────────────┤
                                                     │ [app closes mid-session]
                                                     ▼
           [app boot: snapshot found]      ┌──────────────────┐
           ──────────────────────────────► │ recovery-pending │
                                           └──────────────────┘
                                             │       │       │
                          recoverSave() ─────┘       │       └───── recoverDiscard()
                                │                    │                     │
                                ▼       recoverResume()                    ▼
                            ┌────────┐               │                 ┌────────┐
                            │  idle  │ ◄─────────────┴─── (to running) │  idle  │
                            └────────┘                                 └────────┘
```

**Invariants**:
- At most one session can be in `running` or `recovery-pending` at any time.
- Calling `start(subject)` while `status !== 'idle'` is rejected.

---

### 4. `SubjectTotal` & `WeeklySummary` (Derived Read Models)

`SubjectTotal` represents aggregated weekly study time for one subject within a Monday–Sunday week:

| Field | Type | Derivation |
|-------|------|------------|
| `subjectKey` | `string` | Normalized lowercase subject key |
| `subject` | `string` | Display name for the subject |
| `totalDurationMs` | `number` | Sum of `durationMs` for all `StudySession` records in the target week with matching `subjectKey` |
| `totalHours` | `number` | `totalDurationMs / 3_600_000` (exact hours float; UI formats cleanly) |
| `sessionCount` | `number` | Count of logged sessions for this subject in the target week |

`WeekRange` represents a calendar week from Monday 00:00:00.000 through Sunday 23:59:59.999 (local time):

| Field | Type | Derivation |
|-------|------|------------|
| `weekStartMs` | `number` | Local Monday `00:00:00.000` epoch ms |
| `weekEndMs` | `number` | Local Sunday `23:59:59.999` epoch ms (for display) |
| `weekEndExclusiveMs` | `number` | Next local Monday `00:00:00.000` epoch ms (for `[start, end)` filtering) |
| `isCurrentWeek` | `boolean` | True when `weekStartMs === getWeekStartMs(clock.now())` |

`WeeklySummary`:

| Field | Type | Derivation |
|-------|------|------------|
| `week` | `WeekRange` | Selected Monday–Sunday week |
| `subjects` | `SubjectTotal[]` | Per-subject totals sorted descending by `totalDurationMs` (then alphabetically) |
| `totalDurationMs` | `number` | Sum across all subjects in the week |
| `totalHours` | `number` | `totalDurationMs / 3_600_000` |
| `isEmpty` | `boolean` | `subjects.length === 0` (triggers the friendly `"no sessions yet"` message) |

---

### 5. Storage Keys (`localStorage`)

| Key | Value Schema | Purpose |
|-----|--------------|---------|
| `study-timer:v1:sessions` | `StudySession[]` | Persisted log of completed sessions (`>= 1 min`) |
| `study-timer:v1:active-session` | `ActiveSessionSnapshot` | Persisted active session for mid-session recovery |
| `study-timer:v1:subjects` | `string[]` | Saved/used subject display names merged with starter defaults (`["Math", "Physics"]`) |
