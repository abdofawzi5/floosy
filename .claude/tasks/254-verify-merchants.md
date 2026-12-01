# 254 — Verify: Merchants tab and merge

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (includes checking security criteria of 245/247)
- **Status:** partial (code and tests verified; 252 has gaps; browser and owner checks open)
- **Depends on:** 253 (no open critical/major findings)
- **Can run in parallel with:** none

## Goal
Pass/fail every acceptance criterion of 245, 247, 249, 250, 251 and 252, with file:line evidence.

## Context (read only these)
- `.claude/tasks/245`–`252` task files
- The files each one names

## Acceptance criteria
- [ ] Each criterion of 245, 247, 249, 250, 251 and 252 is marked PASS or FAIL, with evidence.
- [ ] `node --test web/tests/` passes. `python3 -I -m unittest discover mac-sync/tests` passes (no regressions).
- [ ] Owner live checks are listed in Result for the owner to do:
  - open Merchants in EN and AR;
  - change a category;
  - rename;
  - tap through to Transactions;
  - merge two test merchants (if the owner agrees).
- [ ] Status and Result are updated. One WORKLOG entry is appended with `>>`.

## Out of scope
- Fixing anything. Failures go back to their task.

## Result
Verdict: NOT a full PASS. Tests: `node --test web/tests/` 241 pass, 0 fail; `python3 -I -m unittest discover mac-sync/tests` OK. Review 253 fixes present (plural forms transactions.js:157; no dataChanged on category pick merchants.js:41 + combobox `chip` option combobox.js:34; U+2068/9 isolation merchant-merge.js:32; focus to heading merchant-merge.js:34-87).
- 245 PASS: migration 024 exists, check_embed IDENTICAL, header has grants/limits (lines 9-45), definer + search_path '' + is_owner (159-163), grants (214-215), v_merchants invoker + authenticated only (146-155), guard flag (60). 024_check ran live: 43 assertions, 0 FAIL (reported by main session).
- 247 PARTIAL: go-ahead quoted, applied, check passes, ARCHITECTURE updated (per Result). Advisor WARN for merge_merchants awaits owner acceptance. rls_check.sql and views_check.sql NOT run: owner.
- 249 PASS by code (transactions.js:33-56,100,157-197) and 2 smoke tests; browser items open.
- 250 PASS by code/tests except browser items (RTL, 320/600/desktop, 44px, popover). Unit test for Arabic search and ties missing.
- 251 PASS by code/tests; focus after error/merge needs browser. Note: confirm button reads "Merge and delete N" (252 observation); check against design 248.
- 252 FAIL (gaps): no Arabic search test, no tie test in merchants-calc.test.mjs; no smoke test for Merchants empty/error states, AR render, or row tap to #transactions?merchant=. Merge dialog and Transactions tests present and pass.
Owner live checks: run rls_check.sql + views_check.sql; accept advisor WARN; open Merchants EN and AR (RTL); change a category; rename; tap through to Transactions; check 320/600px/desktop rows, 44px targets, combobox popover/sheet, focus after error and after merge. Merge of two test merchants only if owner agrees.

- 2026-12-01: Owner skipped the browser check. Not verified visually: RTL/Arabic layout, real focus after errors and merge, row layout at 320px/~600px/desktop, combobox popover/sheet, 44px targets. 252 gaps closed afterwards (249 web tests pass).
