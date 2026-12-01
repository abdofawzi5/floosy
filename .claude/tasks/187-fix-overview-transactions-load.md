# 187 — Fix: Overview and Transactions show "Couldn't load this screen"

- **Role:** executor
- **Complexity:** complex   → model: opus (tricky bug, no browser access, cross-module)
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
Live site: Overview and Transactions both fall into the `catch` in `renderScreen()` (`web/app.js`) and show the error state. Supabase logs show no REST errors, so it is a runtime JS error after load, most likely from commit c27c713. Find the root cause, fix it once in shared code, and add a regression test.

## Context (read only these)
- web/app.js (`renderScreen`, `SCREENS`), web/screens/overview.js, web/screens/transactions.js
- Changed in c27c713 (`git show c27c713 --stat`): web/data.js, web/ui.js, web/combobox.js, web/dialogs/{manual-transaction,merchant-edit,transaction-detail,confirm-delete,edit-calc}.js, web/index.html, web/vercel.json, web/.vercelignore (`tests/`, `*.check.mjs` are NOT deployed: a runtime import of such a file works locally and 404s live), supabase/migrations/020_sms_edits_hidden.sql (`v_transactions` gained `edited`, `bank_values`; `hidden` rows dropped)
- Hints, not conclusions: both screens failing points at a shared import (bad named export, missing file, or a file excluded by `.vercelignore`) or at a shared helper that throws on new 020 row shapes (e.g. `bank_values` null, `edited`).
- No signed-in browser is available. Reproduce in node: import the screen modules (static import errors show at once), then call `render()` with a stubbed `db` (supabase-js shaped, returning made-up rows that include the 020 columns) and a minimal DOM stub, or check every import/export pair with a small script.
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Root cause written in Result: file, line, why it fails live (and why tests did not catch it).
- [ ] Fix in the shared place (one change, all callers checked with grep), smallest diff.
- [ ] New regression test in `web/tests/` (made-up data only) that fails on the code before the fix and passes after; this is shown in Result (run it on `git stash` or the parent commit).
- [ ] Any other screen that imports the same broken code is listed in Result and fixed by the same change.
- [ ] Tests pass: `node --test web/tests/`
- [ ] Owner step written in Result: after deploy, open Overview and Transactions on https://floosy-tau.vercel.app and confirm they load.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- New features, redesign, migrations (a DB change is out of scope unless the root cause is in the DB; then stop and report).

## Result
**Root cause:** `web/combobox.js` lines 52-54 (before the fix). When a combobox has `options.length <= searchMin`, `search` and `clear` were set with `searchable && h(...)`, so they were `false`, not null. Line 177 `search?.addEventListener('keydown', onKey)` then throws `TypeError: search?.addEventListener is not a function`: `?.` only skips null/undefined, and `false.addEventListener` is undefined. `monthPicker()` (web/ui.js:104) always builds a combobox with `searchMin: Infinity`, so it always threw. Overview (overview.js:140) and Transactions (transactions.js:200) call `monthPicker` outside their own try blocks, so the throw reached `renderScreen()`'s catch and showed "Couldn't load this screen". There were no REST errors because all data loaded first.
- This is not from c27c713. `git blame` shows the lines came from cd7ce92 (2026-11-29). It fails in every browser, not only on the live site. The live files match the repo byte for byte (checked with curl against every deployed .js/.html/.css file; only the excluded `*.check.mjs` files return 404, and app code never imports them).
- Why tests missed it: web/tests/ only covered pure helpers. `combobox.check.mjs` imports only the pure functions (normalize, filterOptions...) and never calls `combobox()`. No test built any DOM.

**Fix (one change, shared code):** web/combobox.js, `search` and `clear` are now `searchable ? h(...) : null`. Every `search?.` / `clear?.` use in combobox.js then works as intended. The panel's `searchable && h('div', ...)` is unchanged, because `h()` drops `false` children.

**Other callers fixed by the same change:** any combobox with 7 or fewer options, plus every monthPicker. That covers web/screens/letter.js (monthPicker; the letter feature flag), web/screens/review.js:61, web/screens/checkin.js:122, and web/dialogs/manual-transaction.js:125/134/200/212 and web/dialogs/transaction-detail.js:72 whenever their option lists are short (kind and account pickers, for example).

**Regression test:** new web/tests/combobox-render.test.mjs, with made-up data only. It uses a minimal DOM stub, builds a 2-option combobox and calls `monthPicker()`. With web/combobox.js stashed (old code), both tests fail with `TypeError: search?.addEventListener is not a function`. After the fix, both pass. The test imports api.js before it stubs `window`/`document`. Otherwise the Supabase client thinks it is in a browser, starts its refresh timer and keeps node alive.

**Checks:** `node --test web/tests/` gives 37 pass, 0 fail. Every `web/**/*.check.mjs` still passes. I also ran a scratchpad harness (not committed) that renders overview.js, transactions.js and review.js with a stubbed `db` returning made-up rows that include the 020 columns (`edited`, `bank_values`). Before the fix, overview and transactions threw at monthPicker. After the fix, all three render. `graphify update .` was run. No lint is configured for web/.

**Owner step:** after deploy (push to main), open Overview and Transactions on https://floosy-tau.vercel.app and confirm they load. Also open the month picker and the Show/Account filters.

**Left / notes:** Not committed. Task 188 (screen smoke render) could reuse the scratchpad harness approach for a fuller screen-level test.
