# 173 — One shared dialog shell, field and error banner (review 038 major)

- **Role:** executor
- **Complexity:** complex   → model: opus (cross-module refactor)
- **Status:** done (2026-11-29, executor opus)
- **Depends on:** 038
- **Can run in parallel with:** none (touches many web files)

## Goal
CLAUDE.md first code rule: one component per UI element. The dialog header/shell is built 7 times, the field helper 3 times, the error banner about 10 times (038 Result has file:line). Move `shell`/`field` from `web/screens/settings-common.js` into `web/ui.js` with one `errorBanner`, and switch every caller. Behaviour and look stay the same.

## Acceptance criteria
- [ ] Exactly one dialog shell, one field helper and one error banner, all in `web/ui.js`. Grep shows no other copies.
- [ ] Every caller listed in the 038 Result uses them, and no screen keeps its own copy.
- [ ] No innerHTML, no inline style; h()/ico() only. Existing CSS classes are kept, so nothing changes visually. CSS is append-only if needed, under `/* ---- 173 ---- */`.
- [ ] `node --check` passes on every changed file; `node --test web/tests/` passes; the selfChecks pass.
- [ ] The Result lists the browser click-throughs: every dialog opens, closes, keeps focus, Esc, RTL, dark.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Result
<!-- Filled by the agent when done. -->
Done 2026-11-29 (executor, opus).

**web/ui.js** now owns: `dialogHead(dlg, title, { titleId })`, `dialogShell(dlg, title, ...body)`, `errorBanner(msg, { action })`, `field(id, label, control, { help, extra })` returning `{ err, show(msg, target = control), node }`. The `show` logic is the old manual-transaction `setErr`: it keeps other `aria-describedby` ids.

**Callers switched, local copies deleted:** `dialogs/manual-transaction.js` (shell, field, setErr, banner), `dialogs/transaction-detail.js` (shell, banner), `dialogs/confirm-delete.js` (shell, banner; `L.close` dropped, the label now comes from ui.js), `dialogs/icon-picker.js` (dialogHead with `titleId: 'ip-title'`; its 2 retry banners use errorBanner with `action`), `screens/settings-common.js` (shell and field removed), `screens/settings-categories.js`, `screens/settings-tags.js`, `screens/settings-rates.js`, `screens/subscriptions.js` (local field is now a thin `text()` that builds the input and calls the shared field), `screens/letter.js`, `screens/regret.js`, `screens/cash-check.js`, `screens/checkin-prompt.js`, `screens/checkin.js` (adds `ci-err` to the shared banner), `login.js`, `app.js` (its copy of the error state now calls `stateError`; the strings were identical). Unused `close`/`errTitle`/`errBody`/`retry` keys were removed.

**Small markup differences (no visual change expected):**
- Field errors in manual-transaction now have `role="alert"`, as settings already did.
- Subscriptions field help/error are now `span` instead of `p`. `.field` is a grid, and `.field .err` is flex, so the layout stays the same.
- The categories budget input sets its own `aria-describedby="c-bud-h"`. The shared field no longer sets it.
- `aria-invalid="false"` replaces a removed attribute when a field is cleared.

**Checks:** `node --check` passes on all 17 changed files. `node --test web/tests/` passes 32/32. All 5 `*.check.mjs` selfChecks pass. A grep for `dlg-h`, `notice err`, `shell(`, `field(` definitions and `setErr` finds only the ui.js ones (plus stateError, and left-today's `role=note` over-budget notice, which is a different component). No innerHTML and no inline style. No CSS change.

**Browser click-through still needed (no browser here):**
- Open every dialog: add/edit cash expense, transaction detail, delete confirm (from both), category add/edit, tag add/edit (with dates), rate edit, subscription edit, icon picker (including the offline retry banner).
- In each: X closes it, Esc closes it, the backdrop closes it, focus returns to the opener, the first input gets focus, and validation errors show and clear.
- Check the error banners in letter, regret, cash-check, checkin-prompt, checkin, login and the screen-load error.
- Check all of this in RTL (Arabic) and in dark mode.

**Noted, not fixed:** login.js now imports ui.js statically, so ui.js and its imports load before sign-in.

## Result: Review 2026-11-29
- Verdict: approved, no critical, no major.
- Checks: node --check on all 21 changed files OK; node --test web/tests/ 32/32 pass; 5 *.check.mjs selfChecks pass; no innerHTML or inline style= in web (outside vendor); no leftover shell/field/banner/setErr copies.
- 173: dialogHead/dialogShell/errorBanner/field match the old helpers (close X/Esc/backdrop still via openDialog, ids dlg-title / ip-title kept, aria-describedby merge kept, busy flows untouched). `close` string now lives in ui.js (S.close en+ar present).
- 174: insights `return await` keeps other cards (each has its own try/catch) and overview adds .catch; settings-features queue: `saveQueue = run.catch(() => {})` never rejects, so it continues after an error and the caller still gets the rejection (a hung request would stall it, acceptable); letter seq guard correct (retry also bumps seq); review `done` throws on read error and `guard` toasts fail, correct; tags `wasEdit`, subscriptions zero-price guard fine.
- login.js importing ui.js: ui.js imports data.js, combobox.js, icons.js (no top-level fetch; data.js only registers a listener), so no pre-sign-in network or auth risk; slightly heavier first load.
- Minor 1: web/ui.js field() err span now has role="alert" for every caller (manual-transaction did not before); can double-announce with the focus move. Drop role there if unwanted.
- Minor 2: web/screens/settings-categories.js help id on c-bud is set by hand (aria-describedby 'c-bud-h') because field() no longer links help itself; any new field with help must do the same.
- Needs human click-through: Esc/backdrop/focus return in each dialog, RTL layout of errors.
