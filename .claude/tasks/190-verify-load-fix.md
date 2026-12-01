# 190 — Verify: Overview and Transactions load again

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done
- **Depends on:** 189 (no open critical/major)
- **Can run in parallel with:** none
- **Owner approval:** Owner confirms live site after deploy.

## Goal
Pass/fail of 187 and 188 against their acceptance criteria.

## Context (read only these)
- .claude/tasks/187-*.md, .claude/tasks/188-*.md

## Acceptance criteria
- [x] Each criterion of 187 and 188 marked pass/fail with evidence.
- [x] Tests pass: `node --test web/tests/`
- [ ] Owner live check (both screens load on the live site): **owner-pending** (not a failure), see Result.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything.

## Result
**Verdict: PASS** (all proven criteria pass; live check is owner-pending, not a failure).

**Criteria of 187 (evidence):**
- Root cause in Result (combobox.js, `search`/`clear` set to `false`, `search?.addEventListener` throws): PASS. Matches `git diff web/combobox.js`.
- Fix in shared place, smallest diff: PASS. Only `web/combobox.js` lines 52-55 changed (uncommitted), `searchable ? h(...) : null`.
- Regression test fails on old code, passes after: PASS. Ran a copy of `web/` in scratchpad with `git show HEAD:web/combobox.js` swapped in: `combobox-render.test.mjs` both tests fail with `TypeError: search?.addEventListener is not a function`. Repo not touched.
- Other callers listed and fixed by same change: PASS. Grep of `combobox(`/`monthPicker(` callers matches the list in 187 Result (manual-transaction, transaction-detail, checkin, letter, overview, review, transactions, ui.js monthPicker).
- Tests pass (`node --test web/tests/`): PASS. 45 pass, 0 fail, exit 0. All `web/**/*.check.mjs` also pass.
- Owner step written in Result: PASS (present in 187 Result).
- Status/Result updated, WORKLOG appended: PASS (187 status done, Result filled).

**Criteria of 188 (evidence):**
- `web/tests/screens-smoke.test.mjs` imports every SCREENS entry, calls render(), fails on throw: PASS. Run: 6 screen tests ok. Against the pre-fix copy, overview and transactions fail with the same TypeError.
- Stub rows are made up and include `edited`, `bank_values`, `hidden`: PASS (lines 59-62, made-up merchants/amounts).
- Every runtime import is a deployed file (not matched by .vercelignore, which lists `tests/` and `*.check.mjs`): PASS. Test "all runtime imports are deployed files" ok.
- Reverting 187 fix makes this test fail: PASS (same revert run as above).
- Tests pass: PASS (45/0).
- Status/Result updated, WORKLOG appended: PASS.

**Owner-pending (not a fail):** after deploy to main, open Overview and Transactions on https://floosy-tau.vercel.app, confirm they load, and open the month picker and Show/Account filters. Not verified here: no signed-in browser.

**Checks not run:** no `npm`/web build step exists (static files, no lint). No code edited; scratchpad copy used for revert check.
