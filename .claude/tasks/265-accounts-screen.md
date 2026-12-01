# 265 — Build: Accounts tab (list, rename + tags entry, link to transactions)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 257 (owner approval), 261 (`v_accounts` live), 263 (`accountName`), 264 (edit dialog)
- **Can run in parallel with:** 266, 267 (different files; 266 only receives `#transactions?account=`)

## Goal
Build the Accounts tab exactly as approved in `docs/design/accounts/`, using only shared components.

## Context (read only these)
- `docs/design/accounts/DESIGN.md` + prototype
- `web/app.js` `NAV`/`TABS`/`SCREENS`, `web/icons.js` (and `web/index.html` sprite if a new icon is approved)
- `web/screens/merchants.js`, `web/screens/merchants-calc.js` (the pattern: rows, states, `.mrow` wrap fix)
- `web/ui.js` (`listRow`, `avatar`, `tagChip`, `moneyNode`, `pageHeader`, `stateLoading`, `stateEmpty`, `stateError`), `web/data.js` (`load`, `tag`, `accountName`), `web/dialogs/account-edit.js`

## Files
- new `web/screens/accounts.js`; new `web/screens/accounts-calc.js` only if there is non-trivial pure logic (sort, masked id) — then with a unit test
- `web/app.js` (`NAV`, `TABS`/nav placement per DESIGN.md, `SCREENS`, EN/AR label)
- `web/style.css` only if the design needs it (reuse `.mrow` rules where possible; do not duplicate them)

## Acceptance criteria
- [ ] "Accounts" appears where DESIGN.md puts it, approved icon, EN/AR label, page title set; the mobile tab bar stays usable at 360px.
- [ ] One `v_accounts` query loads the list. Each row shows `accountName`, bank, type, masked id (none for Cash), count, total via `moneyNode`, and its tags via `tagChip` (per design, e.g. "+N").
- [ ] Order per DESIGN.md; accounts with 0 transactions last.
- [ ] Row tap goes to `#transactions?account=<encoded id>`. Pencil opens `account-edit.js`; after save the row updates as DESIGN.md says.
- [ ] Loading, empty and error-with-retry states; EN/AR + RTL; every control has an aria-label and >= 44px target; rows readable from 320px to desktop including ~600px.
- [ ] No screen-local copy of a shared control.
- [ ] Tests pass: `node --test web/tests/` (add a `v_accounts` fixture to the smoke test). `graphify update .` run.

## Out of scope
- The Transactions filter (266). Tag source labels (267). Any SQL.

## Result
New `web/screens/accounts.js`, `accounts-calc.js` (+ `web/tests/accounts-calc.test.mjs`); `web/app.js` (6th tab, NAV, SCREENS, EN/AR label, active tab `scrollIntoView`); `web/style.css` (`.tabs` flex + scroll, `.tags`); `web/data.js` (+`tags()` accessor); smoke test `v_accounts` fixture + one screen test. `node --test web/tests/`: 256 pass. Row reuses `.mrow`/`listRow`/`tagChip`/`moneyNode`/`avatar`; pencil opens `account-edit.js`; save fires `floosy:data-changed`, which re-routes, so the list refreshes without `onDone`. Not checked in a real browser (no 360px/RTL visual check). The "Only Cash" info notice and the cash avatar colour (palette 3) are my reading of the design.
