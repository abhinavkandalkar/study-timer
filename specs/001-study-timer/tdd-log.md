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
