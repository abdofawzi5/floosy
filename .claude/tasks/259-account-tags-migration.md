# 259 — Migration 027: account tags (inherited in v_transactions), v_accounts, rename grant

- **Role:** executor
- **Complexity:** complex   → model: opus (new table, RLS, grants, view rewrite)
- **Status:** done (written, not applied)
- **Depends on:** none (applied after 026; see 261)
- **Can run in parallel with:** 257, 258 (different files)

## Goal
One new migration `supabase/migrations/027_account_tags.sql` and its live check `supabase/tests/live/027_check.sql`:
1. table `account_tags` so a tag on an account is inherited by every old and new transaction of that account, computed in `v_transactions` (nothing copied), the same way `category_tags` (005) and `tag_ranges` (015) work;
2. view `v_accounts` feeding the Accounts tab;
3. the owner may rename an account (`accounts.label`).
Write both; do **not** apply.

## Context (read only these)
- `supabase/migrations/001_schema.sql` (`accounts`), `003_owner_rls.sql` (`is_owner()`, grant style; accounts has select only)
- `supabase/migrations/005_categories_tags.sql` (`transaction_tags`: table, grants lines 87-125, the tag union in `v_transactions` ~lines 185-200)
- `supabase/migrations/015_date_range_tags.sql` lines 1-60 (header style, grants/policies, third union branch)
- `supabase/migrations/020_sms_edits_hidden.sql` (the **latest** `v_transactions` body; confirm 021-025 did not redefine it)
- `supabase/migrations/024_merge_merchants.sql` (`v_merchants`: the view style to copy for `v_accounts`)
- `supabase/tests/live/024_check.sql`, `supabase/tests/live/README.md`

## Spec
- **`account_tags(account_id text references accounts(id) on delete cascade, tag_id text references tags(id) on delete cascade, primary key (account_id, tag_id))`**, index on `tag_id`, RLS on.
  - `revoke all ... from anon, authenticated`; `grant select, delete` + `grant insert (account_id, tag_id)` to `authenticated`. No update.
  - Policies `owner_select`, `owner_insert` (with check `is_owner()` and the tag exists and is not disabled, as `transaction_tags`), `owner_delete`; all `(select public.is_owner())`.
- **`v_transactions`**: `create or replace` from the 020 body, same columns, same order. The tag union gains one branch: `account_tags` where `account_id = t.account_id`, as inherited (not hand-added), handled exactly like the category branch (incl. any disabled-tag rule it has). `array_agg(distinct ...)` keeps duplicates out. No new column, so dependent views keep their column lists.
- **`v_accounts`** (`security_invoker = true`, `select` to `authenticated` only): one row per account incl. 0 transactions (left join): `id, bank, type, label, tag_ids` (text[], `'{}'` when none), `tx_count` (visible rows in `v_transactions`), `spent_egp` (`sum(spend_amount)`, 0 when none), `last_seen` (date, null when none).
- **Rename:** `grant update (label) on public.accounts to authenticated`; policy `owner_update` (using/with check `is_owner()`); check `label is null or (char_length(btrim(label)) between 1 and 60 and label !~ '[[:cntrl:]]')` (add `not valid` + validate, or confirm existing labels pass).
- Header comment: what, why, grants, cost note (one lookup per row via the PK), "nothing granted to anon, ingest() unchanged".

## Acceptance criteria
- [ ] `027_account_tags.sql` exists; no earlier migration edited.
- [ ] Nothing granted to `anon` or `public`; every policy uses `is_owner()`; `v_accounts` is `security_invoker`.
- [ ] `v_transactions` column list identical to 020 (diff shows only the new union branch).
- [ ] `027_check.sql` (made-up data, rollback, 024_check format) asserts at least:
  - tagging an account makes its existing transactions show the tag in `tag_ids` and `inherited_tag_ids`, and a transaction inserted afterwards shows it too; untagging removes it;
  - a hand-added tag plus the same account tag gives one entry in `tag_ids`, and it stays hand-added (not in `inherited_tag_ids`);
  - a transaction of another account does not get the tag;
  - insert of a disabled tag fails; a non-owner `authenticated` user sees no `account_tags`/`v_accounts` rows and cannot insert, delete or rename; `anon` gets permission denied;
  - owner rename works; 61-char and control-char labels fail; `id`, `bank`, `type` stay not updatable;
  - `v_accounts` lists an account with no transactions with `tx_count = 0`, `spent_egp = 0`.
- [ ] Result notes the apply order (after 026) and that dependent views were not recreated.

## Out of scope
- Applying (261). Cash account (258). Web and MCP code. Account categories (owner said no).

## Result
Files:
- `supabase/migrations/027_account_tags.sql` (new): `account_tags` table (PK (account_id, tag_id), index on tag_id, RLS, revoke all from anon/authenticated, select/delete + insert (account_id, tag_id) to authenticated, policies owner_select/owner_insert (enabled tag)/owner_delete, all `(select public.is_owner())`); check `accounts_label` (null or not blank, <= 60 chars, no control chars; plain add constraint, so it validates live labels, which no grant could set before); `grant update (label) on accounts` + policy `owner_update`; `v_transactions` = 020 body plus a 4th union branch (account_tags on t.account_id, inherited, hand-added wins, no disabled filter, same as the category branch); `v_accounts` (security_invoker, revoke from public/anon, select to authenticated).
- `supabase/tests/live/027_check.sql` (new, 024_check format, ZZTEST data, year 2000, one transaction, deliberate `027 PASS` error + rollback). Asserts: v_transactions columns unchanged, v_accounts shape/security_invoker, no anon/PUBLIC grants, only label updatable, 4 policies use is_owner(); tag inherited by old rows and a row inserted after; other account untouched; hand-added + account tag = one entry, not inherited; v_accounts counts (hidden row out) and empty account 0/0/null/{}; disabled tag refused; non-owner sees 0 rows, cannot tag/delete/rename; anon 42501 on read/insert/rename; owner rename, 60 ok, 61/control/blank refused, id/bank/type refused; untag removes inherited, keeps hand-added.
- `supabase/tests/live/README.md`: one line for 027_check.

Checks: `check_embed.py 027_check.sql 027_account_tags.sql` -> IDENTICAL. Diff of the v_transactions body 020 vs 027: only the two column comments and the new union branch. mac-sync unittest: 41 OK. Not run against a database (task 261).

Apply order: 026 then 027 (027 does not read 026's rows, but 261 applies in number order). Dependent views (v_spending, v_monthly_summary, v_monthly_totals, v_month_rates, v_monthly_regret, v_merchants) were not recreated; columns are unchanged. ingest() unchanged. 026 does not redefine v_transactions (checked).

Notes for review: the live check assumes no real category_tags on `uncategorised` and no real tag_ranges covering year 2000 (they would add tags to the ZZTEST rows). README.md may also be edited by the 026 executor; merge the two lines if they collide.
