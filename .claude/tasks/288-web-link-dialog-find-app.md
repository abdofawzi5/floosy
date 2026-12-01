# 288 — Web: "Find app" button and results in the subscription-link dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 286 (owner-approved design), 287 (module)
- **Can run in parallel with:** 289
- **Files:** `web/dialogs/subscription-link.js`. A shared component (`web/ui.js` or `web/combobox.js`) only if the approved design names an option to add.

## Goal
Build the approved design. The owner presses Find app, sees results, and picks one. Name and App website are then filled.

## Context (read only these)
- `docs/design/find-app/DESIGN.md` and prototype
- `web/dialogs/subscription-link.js` (fields L52-58, `paint` L70-75, save validation L98-110)
- `web/brand-search.js` (from 287)
- `web/ui.js` `listRow`, `avatar`, `field`; `web/combobox.js` if the design uses it

## Acceptance criteria
- [ ] The button is shown only when `BRANDFETCH_CLIENT_ID` is not empty. Nothing calls Brandfetch until the button is pressed.
- [ ] The request uses `searchQuery(fName.input.value)`. An empty query sends nothing and shows the design's empty-name state.
- [ ] Every state in the design is built: searching, results, none, network, rate, timeout. All of them keep the form usable by hand.
- [ ] Picking a result sets Name and App website, updates the logo-preview letter (`paint()`), and closes the list. Nothing is saved until the owner presses Save.
- [ ] Results go into the DOM only through `h()`, `textContent` or `value` (no `innerHTML`). There is no inline style.
- [ ] A second press while a search runs does not start a parallel request. A stale reply never overwrites a newer one.
- [ ] The privacy note and all new strings are in EN and AR. RTL works.
- [ ] Uses shared components only (no forked list or picker).
- [ ] `node --test web/tests/` passes.

## Out of scope
- Review screen rows (289). Saving any logo. Mac sync.

## Result
Files: `web/dialogs/subscription-link.js`, `web/style.css` (`.findpanel`, `.findlist`). No shared component changed.
- Button only when `BRANDFETCH_CLIENT_ID` set; sends only on press. Empty name -> field error. Run counter drops stale replies and double presses (button disabled).
- All states use shared `notice`, `stateLoading`, `stateEmpty`, `listRow`, `avatar`; Try again + Close in error states (notice used for network too since `stateError` has no Close).
- Pick overwrites Name + App website, fires `input` (paint, closes panel), toast + live region. Typing closes panel. Esc in panel closes only panel.
- Checked: `node --test web/tests/` 284 pass. Not browser-tested. Brandfetch attribution terms still unchecked (design open question 1).
- Review fixes (291): Find app button, privacy hint, panel and live region now go through `field(..., { extra })` as one `.field` (no nested field); panel uses `aria-labelledby="sl-find-t"` instead of `aria-label`. Side effect: the name error message now renders after the results panel, not right under the input. `node --test web/tests/`: 292 pass.
- Fix (after review 291): `field()` gets an `after` option (renders after `err`); Name passes the Find app block via `after`, so the error shows right under the input again. `node --test web/tests/`: 292 pass.
