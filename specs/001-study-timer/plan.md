# Implementation Plan: Study Timer

**Branch**: `001-study-timer` (`master`) | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-study-timer/spec.md`

## Summary

Build a client-side Study Timer single-page application in Angular 22 using standalone components, TypeScript, and `localStorage` persistence (no backend, no SSR). Pure domain logic is separated from UI components across `StorageService` (safe JSON wrapper around `localStorage`), `SessionService` (session start/stop, 60-second minimum rule, periodic heartbeat + unload persistence, and Save/Resume/Discard recovery), and `SummaryService` (Monday–Sunday weekly hours per subject, week history navigation, and start-time boundary attribution), all driven by an injectable `Clock` abstraction for deterministic Vitest testing.

## Technical Context

**Language/Version**: TypeScript `~6.0.2` (ES2022 target, strict compiler flags), Angular `^22.3.0` (standalone components, signals)  
**Primary Dependencies**: `@angular/core`, `@angular/common`, `@angular/forms`, `@angular/platform-browser`, `rxjs` `~7.8.0` (already installed; zero additional runtime packages required)  
**Storage**: Browser `localStorage` via `StorageService` (JSON-serialized, versioned keys; no backend, no SSR)  
**Testing**: Vitest `^5.0.0` via `@angular/build:unit-test` (`jsdom` `^31.0.0`), executed with `npx ng test --watch=false`; co-located `*.spec.ts` files  
**Target Platform**: Modern desktop and mobile web browsers (client-side SPA)  
**Project Type**: Single-project Angular web application (`study-timer`)  
**Performance Goals**: 1-second live timer display updates; instantaneous (<50ms) localStorage persistence and weekly summary recalculation  
**Constraints**: Pure client-side SPA (no backend, no SSR); single active/pending session at a time; minimum 60-second duration to log; sessions attributed to start timestamp's local day and Monday–Sunday week  
**Scale/Scope**: Single-student local storage (hundreds to thousands of sessions; 3 core services, 1 `Clock` abstraction, 1 date/week utility module, 3 feature standalone components + root `App`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Note: `.specify/memory/constitution.md` currently contains uncustomized template placeholders rather than project-specific ratified rules. Evaluating against standard engineering and feature constraints:

- **Pure Logic Separation**: All timing, validation, heartbeat/recovery, and weekly aggregation rules reside in `SessionService`, `SummaryService`, `StorageService`, and `week-utils.ts` — UI components contain presentation bindings only. **PASS**
- **Deterministic Testability**: Time-dependent logic injects `Clock` (`FakeClock` in tests) and storage injects `StorageService` / `STORAGE_BACKEND`, enabling fast, non-flaky Vitest runs via `npx ng test --watch=false`. **PASS**
- **Scope Discipline (YAGNI)**: Strictly client-side Angular + `localStorage` as requested; no backend, no SSR, no authentication, no unneeded external dependencies. **PASS**
- **Post-Design Re-Check**: Verified after Phase 1 (`research.md`, `data-model.md`, `contracts/services.md`, `quickstart.md`). All 17 functional requirements and 5 edge cases map cleanly to testable contracts with zero unjustified complexity. **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/001-study-timer/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   └── services.md      # Phase 1 output (/speckit-plan command)
└── checklists/
    └── requirements.md  # Spec quality checklist
```

### Source Code (repository root)

```text
src/
├── main.ts
├── index.html
├── styles.css
└── app/
    ├── app.ts
    ├── app.html
    ├── app.css
    ├── app.spec.ts
    ├── app.config.ts
    ├── core/
    │   ├── clock.ts                 # Clock abstraction + SystemClock + FakeClock test helper
    │   ├── clock.spec.ts
    │   ├── models.ts                # StudySession, ActiveSessionSnapshot, WeeklySummary, etc.
    │   ├── week-utils.ts            # Pure Monday–Sunday week math & hours formatting
    │   └── week-utils.spec.ts
    ├── services/
    │   ├── storage.service.ts       # localStorage wrapper + STORAGE_BACKEND token
    │   ├── storage.service.spec.ts
    │   ├── session.service.ts       # Start/stop, 1-min rule, heartbeat, Save/Resume/Discard recovery
    │   ├── session.service.spec.ts
    │   ├── summary.service.ts       # Weekly totals per subject & week navigation
    │   └── summary.service.spec.ts
    └── components/
        ├── recovery-banner/
        │   ├── recovery-banner.component.ts
        │   ├── recovery-banner.component.html
        │   ├── recovery-banner.component.css
        │   └── recovery-banner.component.spec.ts
        ├── timer-panel/
        │   ├── timer-panel.component.ts
        │   ├── timer-panel.component.html
        │   ├── timer-panel.component.css
        │   └── timer-panel.component.spec.ts
        └── weekly-summary/
            ├── weekly-summary.component.ts
            ├── weekly-summary.component.html
            ├── weekly-summary.component.css
            └── weekly-summary.component.spec.ts
```

**Structure Decision**: Single Angular 22 SPA under `src/app/` with `core/` (pure domain types, `Clock`, `week-utils`), `services/` (`StorageService`, `SessionService`, `SummaryService`), and `components/` (standalone UI components), with every `*.spec.ts` co-located beside its source file.

## Complexity Tracking

No constitution violations or extra structural complexity required.
