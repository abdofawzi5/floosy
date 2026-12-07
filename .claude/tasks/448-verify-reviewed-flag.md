# 448 — Verify: reviewed flag

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 447 (approved)
- **Can run in parallel with:** none

## Goal
Pass/fail of every acceptance criterion in 441-447 and the feature brief.

## Context (read only these)
- Task files 441-447

## Acceptance criteria
- [ ] Each criterion of 441-447 checked and marked pass/fail with evidence (command output or file:line).
- [ ] Commands run: `npm --prefix web run typecheck|lint|test|build|e2e`, `python3 -I -m unittest discover mac-sync/tests`, mcp-server tests; `rls_check.sql` and `views_check.sql` results taken from 441's Result or re-run by the main session.
- [ ] Brief check: one-at-a-time only (no bulk UI); undo only on the Transactions page; rows before 2026-12-07 are reviewed (count from 441).
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Fixing anything.

## Result
Verdict: **PASS** (2026-12-07, verifier, haiku). Owner-run items are not failures.

Commands (all run here):
- `npm --prefix web run typecheck`: exit 0. `lint`: exit 0. `build`: exit 0.
- `npm --prefix web run test`: 138 files, 1572 tests passed.
- `npm --prefix web run e2e`: 226 passed, 0 failed (includes e2e/reviewed-flag.spec.ts, 10 tests).
- `python3 -I -m unittest discover mac-sync/tests`: 41 tests OK.
- mcp-server tests (`python3 -I -m unittest discover tests` in mcp-server): 58 tests OK.
- Not run here: rls_check.sql and views_check.sql in full (too big for execute_sql, owner-run). Live rls_check section I3 run by the main session: 32 of 32 PASS (441 Result). Owner-run, not failed.

Criteria 441 (034 reviewed flag and lock):
- Migration file present, header rules: supabase/migrations/034_transaction_reviewed.sql. PASS.
- Applied live by main session; live bodies compared before applying (441 Result). PASS (live state from main session, no DB tool here).
- rls_check I3 section present (rls_check.sql ~l.1957-2050): 32 of 32 live. PASS. Full file owner-run.
- Live ingest/set_fx/batch delete/merge/v_transactions checks are in I3 (names checked here). PASS.
- MCP error passthrough: confirmed by 441 code reading (mcp-server/server.py SupaError). Not re-run live. PASS on code evidence.
- Docs: 034 line, Security owner rights, Decisions line present (docs/ARCHITECTURE.md l.86, l.120, l.138). MINOR: l.86-87 still say "(not applied yet)" for 034 and 035. Stale, fix in a docs follow-up.
- Backfill: 5141 reviewed, 3 unreviewed (main session, 441 Result). PASS.

Criteria 442 (design): docs/design/reviewed-flag/DESIGN.md and prototype.html/.css/.js present; owner approved 2026-12-07 (DESIGN.md l.3). RTL section present (DESIGN.md l.69). PASS. Visual match of the running UI to the prototype was not done in a real browser (e2e is mocked). Not checked visually.

Criteria 443 (web data layer): setReviewed keeps `manual:` colon (services/txDetailData.ts l.72; reviewedData.test.ts). Unreviewed query filters reviewed=false (services/reviewData.ts l.38; test). Invalidation keys (features/review/hooks.ts l.23; mutationRefresh.test.tsx). Lock helper (services/reviewedLock.ts + test). Shared `disabled` options added (Chip, TagChip, TagToggles, RatingToggle, Combobox, IconActionButton). PASS.

Criteria 444 (Transactions page): detail dialog Mark reviewed/not reviewed, lock Notice, disabled controls (TransactionDetail.tsx; TransactionDetail.test.tsx, 7 tests). List chip via shared row (TransactionList.tsx l.45, rowView.ts). e2e: reviewed bank row locked, Mark not reviewed re-enables Save; manual row Edit disabled then enabled, colon kept in PATCH id. PASS.

Criteria 445 (Review page): UnreviewedSection.tsx: one "Mark reviewed" IconActionButton per row, no checkbox, no bulk (l.72). No Undo on Review (toast says undo in Transactions). Section first on page, counted in allClear (useReviewPage.ts l.94). Unit tests UnreviewedSection.test.tsx, useReviewPage.test.ts. e2e: section lists and removes marked row, one PATCH for that id. PASS.

Criteria 446 (tests): reviewed-flag.spec.ts, 10 tests, one expect each style, no waits (grep: no waitForTimeout). Lock toast on 400 P0001 covered. PASS.

Criteria 447 (review): major (hidden reviewed rows stuck) fixed by 035 (applied live; I3b). Minor 1 fixed (IconActionButton disabled). Minor 4 fixed (useReviewPage.test.ts). Minors 2 and 3 skipped by owner (acceptable). Hidden rows excluded from v_transactions (032 `where not t.hidden`), so they never reach the Review list. PASS.

Brief: one-at-a-time, no bulk: PASS (UnreviewedSection single action). Undo only on Transactions: PASS (Review toast has no undo). Rows before 2026-12-07 reviewed: PASS (5141 reviewed, 3 left; main session count).

Open items for the owner: run full rls_check.sql and views_check.sql; fix the stale "not applied yet" lines in docs/ARCHITECTURE.md l.86-87; visual check of the running UI against the prototype.
