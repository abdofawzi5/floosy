# 459 — Migration 037: any effective tag makes an outgoing transfer spending; per-transaction tag exclusions

- **Role:** executor
- **Complexity:** complex   → model: opus (new table with RLS, grants, a reviewed-lock trigger and a v_transactions rewrite)
- **Status:** done (applied live 2026-12-21)
- **Depends on:** none
- **Can run in parallel with:** 461, 462 (different files)

## Goal
One new migration `supabase/migrations/037_tag_exclusions.sql` that (A) makes an `xfer_out` row spending when it
has any effective tag (hand, category, range or account) and (B) lets the owner remove one inherited tag from one
transaction. **NOT APPLIED by the task; the main session applies it** (Supabase MCP `apply_migration`).

## Owner decisions
- Tagged outgoing transfers count as expenses everywhere expenses count. Inherited tags count too. Only `xfer_out`.
- An excluded inherited tag is gone for that transaction: out of `tag_ids`, out of totals, out of the is_spend rule.

## Context (read only these)
- supabase/migrations/034_transaction_reviewed.sql: latest v_transactions body (032's body plus `reviewed`) and `transaction_tags_reviewed_lock`
- supabase/migrations/032_xfer_out_spending.sql: header (the current rule; v_spending and v_monthly_totals bodies)
- supabase/migrations/005_categories_tags.sql lines 66-126 (transaction_tags table, grants, owner policies) and 003_owner_rls.sql (`is_owner()`)
- supabase/migrations/027_account_tags.sql only for its header style
- web/src/types/database.ts (how tables and views are typed)

## Plan
1. Table `public.transaction_tag_exclusions`:
   `transaction_id text not null references transactions(id) on delete cascade`,
   `tag_id text not null references tags(id)`, `created_at timestamptz not null default now()`,
   `primary key (transaction_id, tag_id)`. RLS on.
2. Grants like transaction_tags: `select, delete` and `insert (transaction_id, tag_id)` to authenticated. Nothing for anon.
   Policies: owner_select, owner_insert (with check `is_owner()`), owner_delete, each `(select public.is_owner())`.
   No "tag not disabled" check on insert: removing a disabled inherited tag must work.
3. Reviewed lock: `create trigger transaction_tag_exclusions_reviewed_lock before insert or delete on
   public.transaction_tag_exclusions for each row execute function public.transaction_tags_reviewed_lock();`
   (034's function only reads `transaction_id`, so reuse it; do not copy it). Same P0001 message and hint.
4. `create or replace view public.v_transactions` (security_invoker kept): 034's body, same columns in the same
   order, plus `excluded_tag_ids` appended as the **last** column. Changes:
   - The inherited sources (category, range, account) skip a tag that has an exclusion row for this transaction.
     Hand-added tags are never removed by an exclusion (an exclusion only hides an inherited source).
   - `excluded_tag_ids text[]` = excluded tags that would otherwise be inherited right now (sorted, distinct,
     `'{}'` when none). Stale exclusion rows (tag no longer inherited, e.g. category changed) do not show.
   - is_spend rule: `kind in ('charge','refund','cash_expense') or (kind = 'xfer_out' and
     (coalesce(category_override,'transfer_out') <> 'transfer_out' or <effective tag_ids not empty>))`.
     Effective tag_ids = after exclusions. Move the `sp` lateral after the tag lateral `g` so it can read `g.tag_ids`.
     spend_amount keeps reading `sp.is_spend`.
5. Dependent views: v_spending names its columns (032), so it is unaffected; v_monthly_totals, v_monthly_summary,
   v_month_rates, v_merchants, v_accounts follow through v_spending/v_transactions. Confirm none uses `v.*` in a
   way that breaks with an appended column (check with `pg_depend`/the migration history), restate
   `grant select on public.v_transactions to authenticated`.
6. Header comment in the 032/034 style: what, why, grants, lock, not changed, "NOT APPLIED by the task that wrote it
   (459). The main session applies it with Supabase MCP apply_migration.", manual steps: none.
   Known limits to state: deleting a manual row and pressing Undo re-creates hand tags but not exclusions; a range
   tag or a tag on the `transfer_out` category or on an account now makes every matching transfer spending.
7. Update `web/src/types/database.ts`: new table (Row/Insert/Update/Relationships) and `excluded_tag_ids: string[] | null`
   on v_transactions Row. Generate with Supabase MCP `generate_typescript_types` only after the main session applies
   037; until then edit by hand in the file's existing shape.
8. Impact query for the main session to run **before** applying (read-only, put it in the Result, not in the
   migration): count of `xfer_out` rows dated 2025-01-01 or later whose is_spend would flip false → true under the
   new rule, grouped by tag source (category / range / account). Shown to the owner before apply.

## Acceptance criteria
- [x] `supabase/migrations/037_tag_exclusions.sql` exists; 001-036 unchanged (`git diff --stat supabase/migrations` shows only 037).
- [x] Table, PK, FKs, RLS on, three owner policies, grants exactly as in Plan 2; no grant to anon.
- [x] Trigger reuses `public.transaction_tags_reviewed_lock()`; no new security-definer function.
- [x] v_transactions keeps every 034 column in the same order; `excluded_tag_ids` is the last column; security_invoker true.
- [x] is_spend for xfer_out is true with only an inherited tag, false when that tag is excluded and nothing else applies; charge/refund/cash_expense unchanged.
- [x] Hand tag + exclusion on the same tag: tag stays in `tag_ids`, not in `inherited_tag_ids`, not in `excluded_tag_ids`.
- [x] `web/src/types/database.ts` updated; `npm --prefix web run typecheck` passes.
- [x] Impact query and its purpose written in Result. Migration is NOT applied by this task.

## Out of scope
- supabase/tests (task 460). Web logic and UI (461, 463).
- MCP server (`mcp-server/server.py` `tag_transaction`/`untag_transaction`): no exclusion tool; owner did not ask.
  It reads v_transactions, so its tag_ids and totals follow the new view automatically. `untag_transaction` on an
  inherited tag still fails with "no row" as today. Note only.
- ingest(), transactions_guard, the 034 lock function body, other policies.
- Exclusions for hand tags (removing a hand tag is the existing toggle).

## Result
- **Files:** `supabase/migrations/037_tag_exclusions.sql` (new), `web/src/types/database.ts` (new table
  `transaction_tag_exclusions`, `excluded_tag_ids` on v_transactions Row, hand-edited in the generated shape),
  `web/src/services/reportCalc.test.ts` (fixture gains `excluded_tag_ids: null`; typecheck broke without it).
- **View:** tag lateral `g` wraps the 034 union, adds an `excluded` flag (only on inherited rows, via
  `transaction_tag_exclusions`), and aggregates `tag_ids`/`inherited_tag_ids` without excluded rows and
  `excluded_tag_ids` from excluded rows. Inherited branches still skip hand tags, so hand + exclusion keeps the tag in
  `tag_ids` and out of `inherited_tag_ids`/`excluded_tag_ids`. Stale exclusions match no inherited row, so they don't
  show. `sp` moved after `g`; xfer_out rule uses `g.tag_ids is not null` (null when no effective tag).
- **Dependents:** v_spending (032) names columns; other dependents had `v.*` expanded at creation (013/020/032
  headers), so the appended column changes none of them.
- **Checked:** `git diff --stat supabase/migrations` shows nothing (037 untracked, only new file); typecheck, lint,
  vitest (138 files, 1616 tests) pass. SQL not executed: no local Postgres; main session's apply is the first run.
- **Impact query** (read-only, run BEFORE apply; show the owner). Purpose: how many xfer_out rows dated 2025-01-01+
  turn spending, by inherited tag source (category / range / account), plus the EGP added. A row with several
  sources counts once per source; `total` counts each row once.
```sql
with flip as (
  select v.id, v.occurred_at, v.account_id, v.category_id, v.amount_egp,
         (v.occurred_at at time zone 'Africa/Cairo')::date as d
  from public.v_transactions v
  where v.kind = 'xfer_out' and not v.is_spend and v.inherited_tag_ids <> '{}'
    and (v.occurred_at at time zone 'Africa/Cairo')::date >= date '2025-01-01'
)
select s.src, count(*) as rows, sum(s.amount_egp) as egp
from (
  select f.amount_egp, 'category' as src from flip f
  where exists (select 1 from public.category_tags ct where ct.category_id = f.category_id
                  and (ct.since is null or f.d >= ct.since) and (ct.until is null or f.d < ct.until))
  union all
  select f.amount_egp, 'range' from flip f
  where exists (select 1 from public.tag_ranges r where f.d between r.since and r.until)
  union all
  select f.amount_egp, 'account' from flip f
  where exists (select 1 from public.account_tags ag where ag.account_id = f.account_id)
) s
group by s.src
union all
select 'total', count(*), sum(amount_egp) from flip
order by 1;
```
- **Left for the main session:** run the impact query and show the owner; apply 037 with `apply_migration`;
  regenerate `web/src/types/database.ts` with `generate_typescript_types` and confirm it matches the hand edit;
  task 460 SQL tests.
- **Notes (not fixed):** MCP `untag_transaction` on an inherited tag still fails with "no row"; no exclusion tool.


### Verifier verdict (2026-12-21): PASS
Evidence: typecheck clean, lint clean, vitest 139 files / 1635 tests pass, full e2e 331 passed 0 failed. Screenshots (EN/AR, one inherited + one removed tag): /private/tmp/claude-503/s/074321502032/scratchpad/shot/tx-en.png, tx-ar.png. Not verified: SQL beyond the main session's live runs (17/17 RLS, 38/38 views); both SQL files not run end to end; real category_id of live transfer rows for the Transfers-out link.
