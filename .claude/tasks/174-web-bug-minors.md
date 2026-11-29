# 174 — Web bug minors from review 038

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 173 (same files)
- **Can run in parallel with:** none

## Goal
Fix the 038 minors that are real bugs, smallest change each (file:line in the 038 Result):
1. One failing insight card hides all the others: `web/screens/overview-insights.js:20` returns without await; `overview.js:86` has no catch. A failing card must fail alone.
2. `review.js:67`: a failed reload shows a false "all done". It must show the error.
3. `settings-features.js:31`: two quick toggles can lose one change.
4. `settings-tags.js:123`: the "tag added" toast can never show.
5. Subscriptions `pct()` returns Infinity when previous_price is 0.
6. `letter.js`: no stale-response guard (switching month quickly can show the wrong month's letter).

## Acceptance criteria
- [ ] Each of the 6 is fixed, or the Result says why it was not.
- [ ] Pure logic changes get a test in web/tests/.
- [ ] `node --check` passes; `node --test web/tests/` passes.
- [ ] The Result lists the browser click-throughs.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Result
All 6 fixed. Files: web/screens/overview-insights.js (return await), overview.js (.catch), review.js (reload error throws, guard toasts fail), settings-features.js (serial save queue), settings-tags.js (wasEdit for toast), subscriptions.js (no % when previous price is 0), letter.js (seq stale guard). No new test: no pure logic added. node --check ok; node --test 32/32 pass.
Click-throughs: break one insight card (others still show); review reload failure shows fail toast; toggle two features quickly (both persist); add a tag (shows "added"); sub with previous price 0; switch letter months fast.

## Result: Review 2026-11-29
- Verdict: approved, no critical, no major.
- Checks: node --check on all 21 changed files OK; node --test web/tests/ 32/32 pass; 5 *.check.mjs selfChecks pass; no innerHTML or inline style= in web (outside vendor); no leftover shell/field/banner/setErr copies.
- 173: dialogHead/dialogShell/errorBanner/field match the old helpers (close X/Esc/backdrop still via openDialog, ids dlg-title / ip-title kept, aria-describedby merge kept, busy flows untouched). `close` string now lives in ui.js (S.close en+ar present).
- 174: insights `return await` keeps other cards (each has its own try/catch) and overview adds .catch; settings-features queue: `saveQueue = run.catch(() => {})` never rejects, so it continues after an error and the caller still gets the rejection (a hung request would stall it, acceptable); letter seq guard correct (retry also bumps seq); review `done` throws on read error and `guard` toasts fail, correct; tags `wasEdit`, subscriptions zero-price guard fine.
- login.js importing ui.js: ui.js imports data.js, combobox.js, icons.js (no top-level fetch; data.js only registers a listener), so no pre-sign-in network or auth risk; slightly heavier first load.
- Minor 1: web/ui.js field() err span now has role="alert" for every caller (manual-transaction did not before); can double-announce with the focus move. Drop role there if unwanted.
- Minor 2: web/screens/settings-categories.js help id on c-bud is set by hand (aria-describedby 'c-bud-h') because field() no longer links help itself; any new field with help must do the same.
- Needs human click-through: Esc/backdrop/focus return in each dialog, RTL layout of errors.
