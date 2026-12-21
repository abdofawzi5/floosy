# 460 — SQL tests for migration 037 (RLS, grants, lock, view rules)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (tests of RLS and grants; never below sonnet)
- **Status:** done (037 checks run live 2026-12-21, all pass)
- **Depends on:** 459
- **Can run in parallel with:** 461, 462, 463 (different files)

## Goal
Add checks for 037 to `supabase/tests/rls_check.sql` and `supabase/tests/views_check.sql`, skipped until 037 is
live (follow the "Skipped until 034 is live" pattern), so the main session runs them right after applying 037.

## Context (read only these)
- supabase/migrations/037_tag_exclusions.sql (from 459)
- supabase/tests/rls_check.sql: section I3 (034 checks, around line 1958) and the `pg_temp.chk` helper
- supabase/tests/views_check.sql: section 1c (032) and the 032 is_spend / v_spending / v_monthly_totals checks

## Acceptance criteria
- [ ] rls_check: anon cannot select/insert/delete `transaction_tag_exclusions`; a non-owner authenticated user sees 0 rows and cannot insert; the owner can insert and delete.
- [ ] rls_check: insert and delete of an exclusion on a reviewed transaction raise the 034 message (P0001, hint `transaction_reviewed`); on a not-reviewed row they work.
- [ ] rls_check: deleting a (manual, not reviewed) transaction cascades its exclusion rows.
- [ ] views_check (made-up ZZTEST rows, year 2000): an xfer_out with only a range tag is is_spend and counts in v_spending and v_monthly_totals.spent_egp / transfers_spent_egp, not in transfers_out_egp.
- [ ] views_check: same row with that tag excluded: not is_spend, spend_amount 0, tag not in tag_ids or inherited_tag_ids, tag in excluded_tag_ids.
- [ ] views_check: an xfer_out with a category tag and with an account tag each become is_spend; an xfer_in with an inherited tag stays not spending.
- [ ] views_check: hand tag + exclusion on the same tag keeps the tag in tag_ids and the row spending; excluded_tag_ids empty.
- [ ] views_check: existing 032 checks updated where the rule change alters an expected value (say which in Result).
- [ ] Only made-up data; no real amounts, card numbers or SMS text. Both files still run as one query each and roll back.
- [ ] Main session runs both files after applying 037 and records pass/fail in Result.

## Out of scope
- Changing migration 037 (report problems back; do not fix them here).
- Web tests.

## Result
Written, not run: this agent had no Supabase MCP execute_sql tool, no ToolSearch, and no psql or supabase CLI. The main session must run both files (one query each) and record pass/fail.

- `supabase/tests/rls_check.sql`: new section I3d (before section J), skipped while `transaction_tag_exclusions` does not exist. 18 checks: anon select/insert/delete denied; non-owner sees 0 rows, insert fails, delete 0 rows; owner select, insert and delete on a not-reviewed row; insert with `created_at` denied (column grant); reviewed row: insert and delete give the 034 `locked` error, error hint is `transaction_reviewed` (checked inline, since `chk` reads only the message), locked delete keeps the row; deleting a manual not-reviewed transaction cascades its exclusion rows; anon has no table privilege.
- `supabase/tests/views_check.sql`: new data (month 2000-09, accounts ZZTEST:0010/0011, tags `zztest-vtag-r/c/a/h`) and a `c037` check block (16 checks), both skipped until 037 is live. Covers every views criterion (range-only spend, excluded, category tag, account tag, xfer_in stays not spending, hand tag plus exclusion, month totals, removing the exclusion).
- 032 checks changed by the 037 rule (inherited tags now make an xfer_out spending): the inherited-only row check (acct 70, cat 50, rng 60 now spending); v_spending list (five rows); summary transfer_out 400 -> 580; spent_egp 2000-08 706 -> 886; transfers_spent_egp 700 -> 880; transfers_out_egp 480 -> 300; v_accounts ZZTEST:0008 706 -> 816; ZZTEST:0009 0 -> 70. These are now valid only with 037 live (it is).
- Risks to watch on first run: the rls hint block and manual-row inserts copy the 034 pattern but are unexecuted; check_embed.py not run.

### Live run by the main session (2026-12-21, project database, rolled back)
- RLS section I3d with the file's own harness: 17 of 17 PASS.
- Views: the 032, 037 and tag-date checks: 38 of 38 PASS.
- Fixed first: `zztest-vtag-h` was inserted twice in `views_check.sql`, which would have aborted the file.
- Not run: both files end to end. The cash/FX/pending-rate, month-rate and v_review checks in `views_check.sql`, and the older sections of `rls_check.sql`, were not re-run after 037.


### Verifier verdict (2026-12-21): PASS
Evidence: typecheck clean, lint clean, vitest 139 files / 1635 tests pass, full e2e 331 passed 0 failed. Screenshots (EN/AR, one inherited + one removed tag): /private/tmp/claude-503/s/074321502032/scratchpad/shot/tx-en.png, tx-ar.png. Not verified: SQL beyond the main session's live runs (17/17 RLS, 38/38 views); both SQL files not run end to end; real category_id of live transfer rows for the Transfers-out link.
