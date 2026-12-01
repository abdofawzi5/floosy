# 282 — Migration 030: v_transactions uses the linked subscription's category

- **Role:** executor
- **Complexity:** complex   → model: opus (the view every spending total reads; never below sonnet)
- **Status:** done (written, NOT applied; 274 applies)
- **Depends on:** 272 (columns)
- **Can run in parallel with:** 281 (different files)
- **Files:** `supabase/migrations/030_v_transactions_sub_category.sql` (new), `supabase/tests/live/030_check.sql` (new), `supabase/tests/live/README.md` (one line)

## Goal
A transaction linked to a subscription counts under that subscription's category in every spending view (D2), and the web can read the link from the view.

## Context (read only these)
- `supabase/migrations/027_account_tags.sql` lines 60-115: the **latest** `v_transactions` body. Confirm 028 and 029 do not redefine it.
- `supabase/migrations/001_schema.sql` lines 125-160 (`v_spending`, `v_monthly_summary` read `v_transactions.category_id`)
- `supabase/migrations/028_subscription_link_tx.sql`

## Spec
- `create or replace view public.v_transactions`: 027's body, same columns in the same order. **Append** `subscription_link_id` and `subscription_link_source` at the end.
- Category: `coalesce(t.category_override, <kind case unchanged>, sl.category_id, m.category_id, 'uncategorised')`, with `left join public.subscription_links sl on sl.id = t.subscription_link_id`. The join is by the stored id, never by amount.
- Do not recreate any dependent view. Header comment covers D2, the precedence and its effects:
  - tags on the subscription's category apply to linked rows;
  - `v_monthly_totals.subscriptions_egp` still counts only `subscriptions` and `dev_tools`.

## Acceptance criteria
- [ ] No earlier migration is edited. A diff of the view body against 027 shows only the join, the coalesce term, the two appended columns and comments.
- [ ] `030_check.sql` (ZZTEST, rollback, deliberate PASS error) shows:
  - a linked row with a link category takes it in `v_transactions` and `v_spending`;
  - with the link category null, it falls back to the merchant's;
  - `category_override` wins; an `atm` row stays `cash`;
  - category tags are inherited through the new category;
  - an unlinked row is unchanged;
  - the column list is 027's plus the two new columns at the end;
  - the view is still `security_invoker`.
- [ ] `check_embed.py` prints IDENTICAL; README has one line for it.

## Out of scope
- Applying (274). Web code.

## Result
Written, NOT applied (274 applies it after 028, 029 and review 273).

Files:
- `supabase/migrations/030_v_transactions_sub_category.sql` (new)
- `supabase/tests/live/030_check.sql` (new; 030 embedded verbatim, ZZTEST data, year 2000, rollback, deliberate `030 PASS`)
- `supabase/tests/live/README.md` (one sentence added)

Notes:
- 028 does not redefine v_transactions. 029 did not exist yet when this was written (parallel task 281). If 029
  redefines v_transactions, 030 must be rebased on 029's body.
- Body diff against 027: `t.bank_values` gains a comma, two appended columns, the `subscription_links sl` left join,
  and the `sl.category_id` coalesce term. Nothing else. The `grant select` line is restated as in 027.
- The check needs 001..028 live; it does not embed 028. Order for 274: apply 028, 029 and 030, then run
  028_check, 029's check and 030_check.
- The check links the atm row by hand (the rule never links atm), so the row is `manual`. The check asserts that
  the row still shows `cash`.

Checks: the body was diffed against 027 by script and shows only the changes above.
`check_embed.py 030_check.sql 030_v_transactions_sub_category.sql` prints IDENTICAL. The check was NOT run against
Postgres: there is no local database, and the live database is gated on 274. The SQL has never been executed.
