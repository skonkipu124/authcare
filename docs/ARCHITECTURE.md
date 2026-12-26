# Architecture

AuthCare is a static single-page app. State is saved in the browser's local storage, so a reload carries on. An hour after the last change the demo starts over. **Reset demo** clears it.

```
src/
  App.jsx              Root. Remounts the workspace on reset.
  Workspace.jsx        Layout, panel sizing, timers and actions
  theme.js             Color tokens, fonts and global CSS
  context.js           Shares workspace state with components
  components/          One file per panel or surface, plus shared controls in ui.jsx
  data/fixtures.js     Synthetic faxes, voicemail and email
  data/patients.js     Synthetic patients: chart, medications and notes
  data/requests.js     Synthetic prior authorizations, each tied to one patient and medication
  state/reducer.js     Workflow states, evidence checks and the audit log
  lib/worklist.js      Next step, deadlines, follow-ups and renewals for each request
  lib/appeal.js        Rejected criteria, signatures waiting, enclosures and the drafted letter
  lib/records.js       Record types, links between records, validation and search
  lib/storage.js       Saves and loads the demo in this browser
  lib/fhir.js          Turns records and requests into FHIR R4 JSON
  lib/guide.js         Works out the current guide step from the current case
  lib/history.js       Builds a patient's history from the chart, faxes and request
  lib/labels.js        Readable names and tones for status codes
  lib/time.js          Demo clock and date helpers
e2e/                   Browser tests
```

## State

State is `{ queue, records, cases, audit }`. Changes go through the reducer in `src/state/reducer.js`. Components send actions and do not edit data.

```
DRAFT → MISSING_DOCS → READY_TO_SUBMIT → SUBMITTED → PENDING_PAYER → APPROVED
                                                                   → DENIED → APPEAL → APPROVED
                                                                                     → DENIED (final)
```

The `FSM` table lists the allowed moves, and any other move is ignored. `bindBlocker` returns the reason a document cannot be used as evidence, or `null` when it can. Every state change adds a row to the audit log.

A signature takes two people. `SEND_TO_SIGN` puts a request or an appeal letter in the provider's list, and `ATTEST` and `SIGN_APPEAL` are ignored without it. `RETURN` sends it back with a reason. `SEND_APPEAL` needs a signed letter and at least one record. `view` in `Workspace.jsx` switches between the specialist and `ProviderView`.

A request either `rejects` one of its criteria when denied, or `adds` the one the payer now asks for (id `c5`, `added: true`), so never assume there are four. `cites` ties words in the appeal letter to rules that find the record behind them. A unit test denies every request and checks that the reason points to a criterion with proof, and that the letter encloses what it cites. A new request needs these fields to pass.

`metCount` leaves out the criterion in `rejected` after a denial, so use it instead of counting criteria. `decisionDue` gives the expected decision date, and the latest logged call overrides it.

## Records

`records` is one flat map of every patient, medication, order, test, condition, allergy, visit and insurance plan. Each has an `id`, a `type` and a `pid` (the patient). `TYPES` in `lib/records.js` describes the fields of each type, and the form, validation and record page are all built from it, so a new field needs one entry there.

A requirement holds a rule (`link`), not a copy of the evidence. After every change, `syncRequests` checks the rules of each unsent request against the records. If a signed request loses its proof, it returns to `MISSING_DOCS` and needs a new signature. Requests that were sent are left alone.

If the shape of the state changes, raise `VERSION` in `lib/storage.js` so old saved demos are ignored.

## Demo clock

The app always opens on 2026-12-08 at 09:41 and runs in real time from there. A fixed date keeps lab ages, refill dates and deadlines consistent. If you change a date in `src/data`, the unit tests check that the fill history still adds up.

## Layout

At 960 px and wider, the patient area is the main software, with faxes on its left and prior authorization on its right. Each side panel has a full-height arrow bar on its inner edge (`ArrowBar` in `Sidecar.jsx`). The whole bar is the button: a click closes the panel to a strip with its counts, its name and a tall striped arrow area, and a click anywhere on the strip opens it again. Dragging the bar, or pressing the left and right arrow keys on it, resizes an open panel from 26% to 38%. A panel the app opens closes the other one: opening a patient shows prior authorization and closes faxes. `goTo` hands the work from one panel to the other, `reveal` only makes sure a panel can be seen, and `goBoth` keeps both open so a reply can be compared with its criterion (`comparing`, when the side panels use the `split` widths and the patient list becomes `ShortList`), and `requestOfFax` finds the prior authorization a fax belongs to. A panel the user opens with its arrow bar leaves the other open, and two open panels are capped at 35% each. `patientId` is the open patient and `requestId` the request shown, always one of that patient's own. Both are `null` at the start, and `requestId` is `null` for a patient with no requests, so check `cs` before using it. `relevantRequest` picks the request to show first. Below 960 px, the three areas become tabs. The app fills the window; at 960 px and wider it needs at least 560 px of height.

## Styling

Text does most of the work. Body text is 14 px, secondary text 13 px and page titles 20 px. Only step labels, tab bar labels, counts and code use 12 px. Do not go smaller, except on the drawn fax pages. Only main, demo and destructive buttons carry an icon. On touch screens, rows and buttons are at least 40 px tall and fields use 16 px text.

Tailwind handles layout and spacing. Colors come from `THEME` in `theme.js` through inline styles. The app is light only and built on five colors: charcoal for headers and text, deep blue for main actions, cream for the guide and avatars, green for done and orange for needs work, plus red for urgent only. `LEVELS` in `lib/worklist.js` ties each level of work to its color, and `requestStatus` gives every list the same color and words. Status text uses a dark shade of the same hue. Always pair a status color with words or an icon. The charcoal top bar uses the `bar` tokens through `BarTheme`. The patient area is white. Faxes are tinted pale blue and prior authorization pale green: `SideTheme` swaps in the `SIDE` tokens for everything inside a side panel, so use `raised` for a white control on a tint. Inter is used throughout, except for the section names on closed panels, which use Barlow Semi Condensed. Both fonts are open source (SIL Open Font License). Keep text contrast at 4.5:1 or higher.
