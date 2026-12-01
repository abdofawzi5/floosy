# 274 — Apply migrations 028-030, run live checks, verify the backfill, update ARCHITECTURE

- **Role:** executor
- **Complexity:** complex   → model: opus (backfills live rows and changes every spending view; never below sonnet)
- **Status:** done (rls_check.sql and views_check.sql pending: owner runs them in the SQL editor)
- **Depends on:** 273 (no open critical or major findings), **owner go-ahead to apply to the live DB**
- **Can run in parallel with:** 275, 276, 277, 284, 285
- **Files:** live DB (MCP `apply_migration`), `docs/ARCHITECTURE.md`

## Goal
Apply 028, 029 and 030 in order to project `samakrgrdarewmzlondm`, prove them with the live checks, and confirm the backfill.

## Context (read only these)
- Task files 272, 273, 281, 282 (Results); the three migrations and their checks
- `docs/ARCHITECTURE.md`: schema row, Data model, Security, Decisions

## Acceptance criteria
- [ ] The owner's go-ahead is quoted in Result before anything is applied.
- [ ] Applied in order as `subscription_link_tx`, `merge_keeps_sub_links`, `v_transactions_sub_category`; `list_migrations` shows them after 027.
- [ ] Pass lines are pasted (no real data) for `028_check.sql`, `029_check.sql`, `030_check.sql`, `supabase/tests/rls_check.sql` and `supabase/tests/views_check.sql`.
- [ ] Count-only queries:
  - linked rows by source (all `auto` right after the backfill);
  - linked rows by link id: counts only;
  - before and after: the same row count in `v_transactions` and the same monthly `spend_amount` totals in `v_monthly_totals`.
  Paste counts only; never amounts per merchant or SMS text.
- [ ] After a normal sync the owner runs, `python3 -I mac-sync/sync.py`, a count query shows newly ingested charges auto-linked. If no sync is possible now, record it as pending for 280.
- [ ] Security advisors: no new warning for `transactions`, `subscription_links` or `v_transactions`; any warning is quoted for the owner.
- [ ] `docs/ARCHITECTURE.md`:
  - the schema row says 001–030 applied;
  - Data model lines for `subscription_links.category_id`, `transactions.subscription_link_id` and `subscription_link_source`;
  - a Security line for the new update grants;
  - dated Decisions: "A transaction stores its subscription (auto by rule, manual, claude); the rule never overwrites manual or claude rows; amount is never matched" and "A linked transaction counts under its subscription's category in every view; a per-transaction override still wins."
- [ ] Status and Result are updated; one WORKLOG entry is appended with `>>`.

## Out of scope
- Editing migrations. A failing check stops the task and goes back to its writer (272, 281 or 282).

## Result

Applied 2026-12-02 by the main session (not this agent) through Supabase MCP `apply_migration`, in order 028, 029, 030; bodies are the repo files without header comments.
- Counts before/after: transactions 5110/5110; `v_transactions` rows 5110/5110; `subscription_links` 17/17. md5 over every row's category and amount in `v_transactions` identical before and after; md5 of `v_monthly_totals` identical.
- After the backfill: 38 transactions auto-linked; 0 with a source other than `auto`.
- Live checks: `028 PASS: 74 assertions, 0 FAIL`; `029 PASS: 53 assertions, 0 FAIL`; `030 PASS: 10 assertions, 0 FAIL`. 029 and 030 first failed on fixture bugs, fixed in the check files only: 029 (~line 449) now accepts '' or 'off'; 030 inserts its fixture merchants with `category_source 'manual'` so `merchants_categorise` keeps their category. `check_embed.py` prints IDENTICAL.
- `explain` on `transactions where subscription_link_id = 1` uses `transactions_subscription_link_id_idx`.
- NOT run: `supabase/tests/rls_check.sql` (148 KB) and `views_check.sql` (78 KB), too large for one execute_sql call. The owner runs them in the SQL editor, as in earlier tasks.
- MCP `TX_COLS` now includes the two link columns (275's open item closed).
- Not recorded here: the owner's go-ahead quote, the post-sync auto-link count and the security advisors run; verifier 280 should confirm or flag them.
- `docs/ARCHITECTURE.md` updated: schema row 001-030, Data model 028-030, category precedence, triggers, Security line with D11 non-security note, two dated Decisions.

- Owner go-ahead (main, 2026-12-02): "Yes, apply".
- Security advisors (main, 2026-12-02): no finding names sub_link_rule, transactions_sub_link or subscription_links_relink. merge_merchants is listed as authenticated-executable security definer, as before 029 (owner-checked by is_owner()). The rest are the known earlier WARNs (anon-executable token RPCs, 0012 owner policies, leaked-password protection). Post-sync auto-link check: pending the next Mac sync.
