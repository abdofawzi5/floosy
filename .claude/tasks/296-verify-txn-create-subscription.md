# 296 — Verify: "Create subscription for {merchant}"

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 295
- **Can run in parallel with:** none

## Goal
Check 293, 294 and 295 criteria one by one, then the main session commits and pushes to `main`.

## Acceptance criteria
- [ ] Every criterion in 294 and 295 marked pass/fail with evidence.
- [ ] `git diff` shows no migration, RLS or grant change, and no `innerHTML` or inline style added.
- [ ] `node --test web/tests/` passes.

## Result

### Verification (verifier, 2026-12-03) — FAIL
Evidence: uncommitted diff (`git diff`), `git status`, `node --test web/tests/` (313 pass, 0 fail, 0 skipped).

Task 294 criteria:
1. Action only for non-manual charge/refund/declined with 0 links — PASS. `web/dialogs/transaction-detail.js` gate `!manual && [charge, refund, declined]` and `mine.length === 0 && row.merchant_id`. Tests: `web/tests/txn-create-subscription.test.mjs`.
2. EN/AR label with merchant name — PASS. `sub_new` in T.en and T.ar, `merchantName(row.merchant_id)`. Tests check EN "Create subscription for Demo Shop" and AR prefix.
3. Prefill from detected row (amount, currency, cycle) — FAIL on cycle. Amount and currency PASS (`subscription-link.js` open(): `cur` from `row.currency`; price from `row.amount`). Cycle: `subscription-link.js` L86 `cycle = link?.cycle ?? ''`, L90 the detected case shows only "Use the detected cycle" (value ''). The detected row's cycle is never shown and saves as `cycle: null`. The criterion says cycle "comes from it". DESIGN.md L43 says "Detected" selected, so the code follows the design, but the criterion's literal wording is not met. Owner must either waive this (design-approved) or require the detected cycle to be shown as the selected value.
4. Post-save links the charge; cancel/failed save leaves txn unchanged — PASS by code reading, not browser-tested (294 Result says so too). `createdId` is set only after a successful insert (`.select('id').single()`); error path returns before it. Cancel calls `onClose(null)`, which rebuilds the dialog with no DB write.
5. Shared combobox/button styles, no forked component, no hard-coded text, no innerHTML, no inline style — PASS. Added lines contain no `innerHTML`, `style=` or `.style.`. Reuses `combobox`, `btn btn-ghost`, `ico('plus')`. Only CSS added: `.sub-new` in `web/style.css` (one line).
6. No migration, grant or RLS change — PASS. `git diff --name-only -- supabase/` and `git status -- supabase/` are empty.
7. Tests pass — PASS (`node --test web/tests/`: 313 pass, 0 fail).

Task 295 criteria:
1. Shown/hidden rule — PASS. 19 tests: shown for charge/refund/declined with 0 links; hidden with 1–2 links, manual row, other kinds, no merchant.
2. Prefill (detected row: amount, currency, cycle; none: name and currency) — FAIL, same cycle gap. The test asserts the "Use the detected cycle" option, not the detected value.
3. EN and AR label contain merchant name — PASS.
4. Made-up data only — PASS. Fixtures use Demo Shop, Other Cafe, 12.5 / 9 / 40. No SMS text, card numbers or real amounts found.
5. Tests pass — PASS.

Task 296 criteria:
- Every 294/295 criterion marked with evidence — DONE (above).
- No migration, RLS or grant change; no innerHTML or inline style added — PASS.
- `node --test web/tests/` passes — PASS.

Sensitive files: `mac-sync/config.json`, `mac-sync/report.html` and `mac-sync/.sync_state.json` are untracked and gitignored; `git ls-files` shows none. Nothing is staged (`git diff --cached` empty). No change under `mac-sync/`, `supabase/`, or any ingest/sync-token code. Note: `.sync_state.json` lives at `mac-sync/`, not the repo root.

Out-of-scope modified files to review before commit: `.claude/launch.json`, `.claude/logs/WORKLOG.md`.

Overall: FAIL. One criterion fails (cycle not taken from detected row, 294.3 / 295.2). Needed: owner waiver of design-approved "Detected" option, or executor change. Per routing, a failed 294 re-runs one level up (sonnet → opus). Status stays `todo`; not set to done.

### Re-verification (verifier, 2026-12-03) — PASS
- 294.3 (prefill incl. cycle) — PASS. `web/dialogs/subscription-link.js` L90: the detected option (value '') reads "Use the detected cycle (Monthly)" via `c_det_x` when `row.cycle` is in CYCLES, else the plain `c_det` label. It is pressed by default (`cycle = link?.cycle ?? ''`, L86). Test `web/tests/txn-create-subscription.test.mjs` L162-165 asserts the label and `aria-pressed="true"`; L172-174 covers the no-cycle fallback. The saved value stays `cycle: null`, so the stored cycle still follows the detected row, as the design's "Detected" option does.
- 295.2 (prefill with detected row, cycle) — PASS. Same test, L154-165 (detected row `cycle: 'Monthly'`, amount 12.5, currency USD).
- `node --test web/tests/`: 314 tests, 314 pass, 0 fail, 0 skipped, 0 todo.
- supabase/ and mac-sync/: no changed files, none staged, config.json / report.html / .sync_state.json not tracked.
- Added web lines: no innerHTML, style= or .style.
- Other criteria from the first pass: unchanged, still PASS.
- Caveat: browser run not done; post-save and cancel paths verified by code reading only.
- `.claude/launch.json` ignored per coordinator instruction.

Overall: PASS. Status set to done. Main session may commit and push.
