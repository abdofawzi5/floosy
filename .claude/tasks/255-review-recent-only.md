# 255 — Review lists only merchants seen in the last month

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
Old uncategorised spending is hard to remember, so Review should skip it. `v_review` lists an uncategorised merchant only if it has a transaction in the last month. Older ones stay uncategorised and drop out of Review. When the merchant is categorised later (a new charge brings it back, a rule, or the MCP tools), its old transactions follow automatically, because their category comes from the merchant.

## Context (read only these)
- `supabase/migrations/001_schema.sql` — current `v_review` (never changed since)
- `supabase/tests/views_check.sql` — view tests
- Users of `v_review` (no change expected): `web/screens/review.js`, `web/screens/review-missing.js`, `web/screens/overview.js` (badge count), `mcp-server/server.py` `review_inbox()`

## Acceptance criteria
- [x] New migration `supabase/migrations/025_review_recent_only.sql` redefines `v_review` with `create or replace view`, same columns and order, still `security_invoker = true`, adding `having max(t.occurred_at) >= now() - interval '1 month'`.
- [x] Grants on `v_review` unchanged (select for authenticated only); RLS still applies.
- [x] Migration applied to project `samakrgrdarewmzlondm` via Supabase MCP `apply_migration`.
- [x] `supabase/tests/views_check.sql` gets a check: a merchant whose last transaction is older than one month is not in `v_review`; one with a recent transaction is. Made-up data only.
- [x] Tests pass: `node --test web/tests/` and `supabase/tests/views_check.sql`.

## Out of scope
- No UI change, no new setting for the window, no change to categorisation or rules.
- `tx_count`, `total_egp`, `example_sms` stay all-time for listed merchants.

## Result
- Added `supabase/migrations/025_review_recent_only.sql` (020 body plus `having max(t.occurred_at) >= now() - interval '1 month'`, grant kept).
- Added v_review checks (old merchant absent, recent merchant present) at end of the DO block in `supabase/tests/views_check.sql`.
- `node --test web/tests/`: 249 pass, 0 fail.
- NOT DONE: `apply_migration` and running views_check.sql. The executor had no Supabase MCP tools (ToolSearch unavailable). The main session must apply 025 to samakrgrdarewmzlondm, then run views_check.sql via execute_sql. The new checks need 025 live (the test does not embed it). Before/after v_review counts not measured.
- Main session: applied 025 to samakrgrdarewmzlondm. Ran the new v_review checks in a rolled-back block: old=0, new=1 (pass). v_review: 396 merchants before, 12 after.
