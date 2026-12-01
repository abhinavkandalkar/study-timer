# Feature Specification: Study Timer

**Feature Branch**: `001-study-timer`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Build a Study Timer for a student. The user picks or types a subject (e.g. Math, Physics) and presses Start to begin a timed session; a running clock is shown. Pressing Stop ends the session and logs it with subject, start time, and duration. Only one session can run at a time. A Weekly Summary shows total hours per subject for the current week (Monday–Sunday), and the user can view previous weeks. Edge cases: (1) If the app is closed mid-session, the partial time must not be lost. On reopening, the user is told an unfinished session was found and can Save it (time counted up to when the app was last active), Resume it, or Discard it. (2) A session crossing midnight or a week boundary counts toward the day it started. (3) Sessions shorter than 1 minute are not logged. (4) Starting a session without a subject is not allowed. (5) An empty week shows a friendly "no sessions yet" message."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Timed Study Session Tracking (Priority: P1)

As a student, I want to choose or enter a study subject, start a timer, watch the elapsed time run, and stop the timer when I am done so that my completed study session is recorded accurately.

**Why this priority**: Tracking live study sessions and recording them is the core purpose of the Study Timer. Without this flow, no study data exists to summarize or recover.

**Independent Test**: Can be fully tested by entering or selecting a subject, starting the timer, waiting at least one minute, pressing Stop, and verifying that one session is recorded with the chosen subject, start timestamp, and measured duration.

**Acceptance Scenarios**:

1. **Given** no study session is active and no subject is selected or entered, **When** the student attempts to start a session, **Then** the session does not start and the student is prompted to pick or type a subject first.
2. **Given** no study session is active and the student picks an existing subject or types a new subject (e.g., "Math"), **When** the student presses Start, **Then** a running clock begins counting up from zero and displays the active subject.
3. **Given** a study session is currently running, **When** the student attempts to start another session or switch subjects to launch a second timer, **Then** the application prevents starting a second concurrent session while the active session is running.
4. **Given** a study session has been running for 1 minute or longer, **When** the student presses Stop, **Then** the running clock stops and the session is logged with its subject, start date/time, and duration.
5. **Given** a study session has been running for less than 1 minute, **When** the student presses Stop, **Then** the session ends without being logged and the student is informed that sessions shorter than 1 minute are not recorded.

---

### User Story 2 - Weekly Study Summary & History Navigation (Priority: P2)

As a student, I want to view a Weekly Summary showing total hours studied per subject for the current Monday–Sunday week and navigate to previous weeks so that I can review how my study time is distributed across subjects over time.

**Why this priority**: Seeing weekly totals by subject transforms raw timer logs into actionable study insight, enabling the student to balance effort across courses.

**Independent Test**: Can be fully tested by having logged sessions across multiple subjects and weeks, viewing the current week's Monday–Sunday totals per subject, and navigating backward and forward across weeks including an empty week.

**Acceptance Scenarios**:

1. **Given** the student opens the Weekly Summary with logged sessions in the current Monday–Sunday week, **When** the summary is displayed, **Then** each subject studied in that week appears with its total hours studied for that week.
2. **Given** the student is viewing the current week in the Weekly Summary, **When** the student navigates to a previous week, **Then** the summary updates to show the date range (Monday–Sunday) and total hours per subject for that selected week.
3. **Given** the student is viewing a previous week, **When** the student navigates forward, **Then** they can return step-by-step up to the current week, and cannot navigate into future weeks beyond the current week.
4. **Given** a selected week (current or previous) has zero logged sessions, **When** that week is displayed in the Weekly Summary, **Then** a friendly "no sessions yet" message is shown instead of empty data rows.
5. **Given** a study session starts on Sunday night (before Monday 00:00) and ends on Monday morning (after 00:00), **When** the Weekly Summary calculates totals, **Then** the entire session duration counts toward the Sunday day and week in which the session started.

---

### User Story 3 - Mid-Session Interruption Recovery (Priority: P3)

As a student, if the application is closed unexpectedly or intentionally while a timer is running, I want my partial study time preserved so that when I reopen the application I can choose to Save, Resume, or Discard the unfinished session.

**Why this priority**: Students frequently close tabs, laptops, or apps mid-study; preserving partial time prevents frustrating data loss while avoiding inflated timers that count idle closed time.

**Independent Test**: Can be fully tested by starting a session, letting it run, closing the application without pressing Stop, reopening it, and verifying each recovery choice (Save, Resume, Discard) produces the expected outcome.

**Acceptance Scenarios**:

1. **Given** a session was running when the application closed, **When** the student reopens the application, **Then** the student is notified that an unfinished session was found, showing its subject, start time, and elapsed time counted up to when the application was last active, with options to Save, Resume, or Discard.
2. **Given** the unfinished-session recovery prompt is shown and the saved partial duration is at least 1 minute, **When** the student chooses Save, **Then** the session is logged with the subject, original start time, and duration up to when the application was last active, the recovery prompt closes, and the Weekly Summary updates accordingly.
3. **Given** the unfinished-session recovery prompt is shown and the saved partial duration is less than 1 minute, **When** the student chooses Save, **Then** the session is not logged (consistent with the 1-minute minimum rule), the student is informed why it was not logged, and the unfinished session is cleared.
4. **Given** the unfinished-session recovery prompt is shown, **When** the student chooses Resume, **Then** the timer becomes active again for the same subject and start time, continuing to count upward from the elapsed time preserved at last activity without counting the time the application was closed.
5. **Given** the unfinished-session recovery prompt is shown, **When** the student chooses Discard, **Then** the unfinished session is permanently removed without logging any time and the timer returns to the ready state.
6. **Given** the unfinished-session recovery prompt is displayed, **When** the student has not yet chosen Save, Resume, or Discard, **Then** starting a new study session is blocked until the unfinished session is resolved (maintaining the one-session-at-a-time rule).

---

### Edge Cases

- **Whitespace-only or blank subject**: Entering spaces only is treated the same as an empty subject and cannot start a timer.
- **Subject name consistency**: Typing an existing subject name with leading/trailing spaces or different letter casing (e.g., `" math "` vs `"Math"`) should not create duplicate subject entries in suggestions or weekly totals.
- **Midnight and week-boundary rollover**: A session starting at 23:45 on Tuesday and ending at 00:30 on Wednesday counts fully toward Tuesday; a session starting at 23:50 on Sunday and ending at 00:25 on Monday counts fully toward the week ending on that Sunday.
- **Session under 1 minute**: Stopping (or attempting to save upon recovery) a session with duration strictly less than 60 seconds does not add an entry to the session log or weekly totals.
- **Clock/duration continuity on recovery**: When the app closes mid-session, elapsed time is preserved up to the most recent recorded activity heartbeat while the app was open, preventing offline/sleep hours from being counted on Resume or Save.
- **Empty week navigation**: Viewing either the current week before any study occurs or an older week with no recorded study sessions shows the friendly "no sessions yet" message.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow the student to pick an existing/suggested subject or type a custom subject name before starting a session.
- **FR-002**: System MUST prevent starting a session when the subject input is empty or contains only whitespace, and MUST display a clear validation message explaining that a subject is required.
- **FR-003**: System MUST provide a Start control that begins a timed session for the chosen subject and displays a live running clock showing elapsed time.
- **FR-004**: System MUST enforce that at most one session can be active (or pending recovery) at any time; while a session is running, starting another session MUST be prevented.
- **FR-005**: System MUST provide a Stop control on an active session that halts the running clock and evaluates the total elapsed duration.
- **FR-006**: System MUST log a stopped session with its subject, start timestamp, and duration whenever the total elapsed duration is 1 minute (60 seconds) or longer.
- **FR-007**: System MUST discard without logging any stopped session whose total elapsed duration is less than 1 minute (60 seconds), and notify the student that sessions under 1 minute are not logged.
- **FR-008**: System MUST continuously persist active session state (subject, start timestamp, and elapsed duration up to last active timestamp) while a session is running so partial progress survives unexpected or intentional application closure.
- **FR-009**: Upon reopening when an unfinished session exists, the system MUST notify the student that an unfinished session was found (displaying subject, start time, and elapsed time up to last activity) and present three choices: Save, Resume, and Discard.
- **FR-010**: Selecting **Save** on an unfinished session MUST log the session using the duration counted up to when the app was last active (applying the 1-minute minimum rule from FR-006 and FR-007) and clear the unfinished state.
- **FR-011**: Selecting **Resume** on an unfinished session MUST restore the active running session from the elapsed time preserved at last activity, continuing to count upward while active, and preserving the original start timestamp.
- **FR-012**: Selecting **Discard** on an unfinished session MUST clear the unfinished session without creating a log entry and return the timer to an idle state.
- **FR-013**: System MUST assign every logged session to the calendar day and Monday–Sunday week in which the session started, even if the session ends after midnight or in the following week.
- **FR-014**: System MUST display a Weekly Summary showing the selected week's Monday–Sunday date range and the total study hours per subject for all sessions belonging to that week.
- **FR-015**: System MUST default the Weekly Summary to the current Monday–Sunday week and allow the student to navigate backward to previous weeks and forward back to the current week (without navigating into future weeks).
- **FR-016**: System MUST display a friendly "no sessions yet" message in the Weekly Summary whenever the currently viewed week contains zero logged sessions.
- **FR-017**: System MUST persist logged sessions and known subjects across application restarts so historical weekly summaries and subject options remain available.

### Key Entities

- **Subject**: A study topic or course name (e.g., Math, Physics). Normalized to avoid duplicates differing only by leading/trailing whitespace or casing; retains display label and usage history for quick selection.
- **Study Session**: A completed, logged period of study containing:
  - Subject identifier/name
  - Start timestamp (determines the calendar day and Monday–Sunday week the session belongs to)
  - Elapsed duration (at least 60 seconds)
- **Active Session State**: A transient, persisted record representing an in-progress or interrupted session, containing:
  - Subject name
  - Original start timestamp
  - Accumulated active elapsed duration
  - Last-active timestamp (updated regularly while the session is running)
- **Weekly Summary View**: An aggregated view for a single Monday–Sunday calendar week containing the week's start/end dates and total hours per subject (plus empty-state indication when no sessions exist for that week).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A student can select or type a subject and start a timed session in under 5 seconds (single selection/input plus Start action).
- **SC-002**: The running clock updates visibly every second while a session is active, with elapsed duration remaining accurate within 1 second over a 60-minute session.
- **SC-003**: 100% of completed sessions lasting 1 minute or longer appear immediately in the Weekly Summary for the week of their start timestamp upon pressing Stop, and 0% of sessions under 1 minute are logged.
- **SC-004**: When the application is closed mid-session and reopened, 100% of active elapsed time up to the last persistence interval (within a few seconds of closure) is preserved and recoverable via Save, Resume, or Discard.
- **SC-005**: Navigating across weeks in the Weekly Summary updates the per-subject hour totals and empty-week messaging immediately with zero calculation discrepancies across midnight or Sunday-to-Monday boundaries.

## Assumptions

- **Local single-student usage**: The Study Timer is used by one student on their device; no multi-user accounts, authentication, or cloud synchronization are required for this feature.
- **Local time zone & calendar week**: Day boundaries (midnight) and week boundaries (Monday 00:00:00 through Sunday 23:59:59) follow the student's local device clock and time zone.
- **Default starter subjects & custom entry**: A small set of common starter subjects (e.g., Math, Physics) may be offered for convenience alongside any subjects previously used by the student, while always allowing free-text entry of new subjects.
- **Subject normalization**: Subject names are trimmed of leading/trailing whitespace and matched case-insensitively when aggregating weekly hours so accidental capitalization differences (e.g., "math" and "Math") combine cleanly.
- **Hours display**: Weekly totals per subject are presented in hours (for example, decimal hours or hours and minutes clearly labeled in hours) so students can easily read both short sessions (e.g., 15 minutes = 0.25 hrs) and multi-hour totals.
- **Last-active persistence granularity**: While a session is running, the last-active timestamp and accumulated duration are recorded periodically (e.g., every few seconds) and on lifecycle close events, meaning at most a few seconds of partial time could fall after the final heartbeat if the process terminates abruptly.
