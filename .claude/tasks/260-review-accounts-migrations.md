# 260 — Review: migrations 026 (cash account) and 027 (account tags)

- **Role:** reviewer
- **Complexity:** complex   → model: opus (security review: RLS, grants, trigger, live data migration)
- **Status:** done (no blocking findings)
- **Depends on:** 258, 259
- **Can run in parallel with:** 257 (design)

## Goal
Read-only security and correctness review of `026_cash_account.sql`, `027_account_tags.sql` and their live checks before they touch the live database.

## Context (read only these)
- `.claude/tasks/258-cash-account-migration.md`, `.claude/tasks/259-account-tags-migration.md` (specs)
- `supabase/migrations/026_cash_account.sql`, `027_account_tags.sql`, `supabase/tests/live/026_check.sql`, `027_check.sql`
- To diff against: `024_merge_merchants.sql` (guard), `020_sms_edits_hidden.sql` (`v_transactions`), `016_statement_source.sql` (checks), `015_date_range_tags.sql` / `005_categories_tags.sql` (tag grants and union), `003_owner_rls.sql`
- `.claude/skills/code-quality` security checklist

## Acceptance criteria
- [ ] Reports a finding or "OK" for each:
  - 026: the data update only touches manual `cash_expense` rows with a null account; constraint drop/update/re-add order is safe in one transaction; no SMS or statement row can reach `cash`; guard diff vs 024 is only the coalesce; `bank_values` trail unaffected; `add_cash_shortcut` still works;
  - 027: no grant to `anon`/`public`; every policy `is_owner()`; disabled-tag insert blocked; only `label` updatable on `accounts`; `v_transactions` columns unchanged and the new branch counts as inherited; `v_accounts` is `security_invoker`;
  - both checks use made-up data only and roll back; 026 then 027 apply cleanly in that order.
- [ ] Findings rated critical / major / minor; critical/major send the task (258 or 259) back to its executor. Two critical rounds escalate per CLAUDE.md.
- [ ] Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing any file other than this task file and the WORKLOG.

## Result
Verdict: no blocking findings (0 critical, 0 major, 2 minor). 258 and 259 do not go back to the executor. 261 may apply 026 then 027.

Per criterion:
- 026 data update: OK. The update touches only `source='manual' and account_id is null and kind='cash_expense'`. The guard is replaced first, so updated rows get bank from accounts ('cash').
- 026 constraint order: OK. Drop, update, re-add in one migration transaction. Any failure (a future-dated manual row hits the guard, a pre-existing 'cash' account with another bank, a row breaking the new checks) aborts the whole migration with no change.
- 026 no SMS/statement row on cash: OK. `transactions_cash_manual_only` blocks both. `ingest()` account ids are BANK:x.
- 026 guard diff vs 024: OK. Checked with diff: only the coalesce-to-cash `if` and the removed `case`. `search_path=''` and the revoke are kept. 025 does not redefine the guard.
- 026 bank_values trail: OK. The SMS branch is byte-identical.
- 026 add_cash_shortcut: OK. 017 inserts a manual cash_expense with no account; the guard fills 'cash'; covered by the check (line 250).
- 027 grants: OK. account_tags revokes all from anon and authenticated, then grants select, delete and insert(account_id, tag_id). v_accounts revokes from public and anon, the same as v_merchants (024). accounts gets update(label) only.
- 027 policies: OK. All four use `(select public.is_owner())`. The insert check requires an enabled tag (`tag_id` resolves to account_tags.tag_id; tags has no such column).
- 027 v_transactions: OK. Diff vs 020 shows only the 2 comments and the 4th union branch. The branch is inherited (hand = false), and the not exists keeps hand-added wins. Columns are unchanged.
- 027 v_accounts: OK. security_invoker = true; group by the PK.
- Checks: OK. Data is made up (ZZTEST, year 2000); the Shortcut row is dated today. Both run as one transaction ending in a deliberate PASS error + rollback. `check_embed.py`: both IDENTICAL (rerun by the reviewer).

Minor:
1. supabase/migrations/026_cash_account.sql:129: in the first branch, `account_id = 'cash'` is NULL when account_id is null, so a manual cash row with a null account and bank 'cash' makes the CHECK NULL, which counts as a pass. 016's `account_id is null` was strict. It cannot happen today: the guard always fills 'cash', and bank comes from accounts, so it is not null. Only a trigger bypass (superuser, replica mode) could reach it. Fix if 258 is reopened for anything: use `account_id is not distinct from 'cash'` in that branch. Not worth a round on its own.
2. supabase/tests/live/027_check.sql:12-15: the live guard checks only for 001-024, but the README says 001..026 must be live. If 027_check runs before 026 is applied, it does not stop with a clear message. Fix: also require the `transactions_cash_manual_only` constraint. Or, in 261, just run it after 026 is live.

Not done: the live read-only SELECTs (no Supabase MCP tool in this session). 261 should run them before applying, though each failure would only abort the migration safely:
- `select count(*) from accounts where id='cash'` (expect 0);
- manual rows with an occurred_at Cairo date after today (expect 0);
- `select count(*) from accounts where label is not null` (expect 0).

- Fix applied (minor findings): 026 cash branch now uses `account_id is not distinct from 'cash'` (embedded copy in 026_check synced, check_embed IDENTICAL); 027_check guard also requires 026 live (`transactions_cash_manual_only`).
