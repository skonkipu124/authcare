# Architecture

AuthCare is a static single-page app. State lives in memory, and a reload or **Reset Demo** returns it to the start.

```
src/
  App.jsx              Root. Remounts the workspace on reset and keeps the theme.
  Workspace.jsx        Layout, panel sizing, timers and actions
  theme.js             Light and dark color tokens, fonts and global CSS
  context.js           Shares workspace state with components
  components/          One file per panel or surface, plus shared controls in ui.jsx
  data/fixtures.js     All synthetic patients, documents and codes
  state/reducer.js     Workflow states, evidence checks and the audit log
  lib/fhir.js          Builds the FHIR preview from the current case
  lib/guide.js         Works out the current guide step from the current case
  lib/labels.js        Readable names and tones for status codes
  lib/time.js          Demo clock and date helpers
e2e/                   Browser tests
```

## State

Changes to cases and documents go through the reducer in `src/state/reducer.js`. Components send actions and do not edit case data.

```
DRAFT → MISSING_DOCS → READY_TO_SUBMIT → SUBMITTED → PENDING_PAYER → APPROVED
                                                                   → DENIED → APPEAL
```

The `FSM` table lists the allowed moves, and any other move is ignored. `bindBlocker` returns the reason a document cannot be used as evidence, or `null` when it can. Every state change adds a row to the audit log.

## Demo clock

The app always opens on 2026-12-08 at 09:41 and runs in real time from there. A fixed date keeps lab ages, refill dates and deadlines consistent. If you change a date in `fixtures.js`, the unit tests check that the refill story still adds up.

## Layout

A dark sidebar switches between prior authorization, intake and the two cases; integration phases and tools sit under More. It shows labels from 1360 px and icons below that. At 960 px and wider, one work panel sits beside the chart at a time: moving to intake folds prior authorization to a rail, and the reverse. Expanding the rail by hand opens both when each is 35% or less. Panels resize from 26% to 38%. Only the criterion that needs work starts open. Below 960 px, the sidebar becomes a menu and the three areas become tabs. The app fills the window; at 960 px and wider it needs at least 560 px of height.

## Styling

Tailwind handles layout and spacing. Colors come from `THEMES` in `theme.js` through inline styles, so do not use Tailwind's `dark:` classes. Solid tags use the `fill` colors, which all keep white text above 4.5:1. The typeface is Montserrat, bundled with the app so it makes no font requests to other sites.
