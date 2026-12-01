# 273 — Review migrations 028-030 (grants, triggers, merge, v_transactions)

- **Role:** reviewer
- **Complexity:** complex   → model: opus (triggers on the ingest path, grants, the core view)
- **Status:** done (approved; minors only)
- **Depends on:** 272, 281, 282
- **Can run in parallel with:** 275

## Goal
Read-only review of migrations 028, 029 and 030 and their live checks. Findings go back to the task that wrote each file.

## Context (read only these)
- Task files 272, 281, 282; the six new files
- `supabase/migrations/001_schema.sql` (the `merchants_categorise` pattern), `021`, `024`, `026` (`transactions_guard`), `027` (v_transactions), the latest `ingest()`

## Acceptance criteria
- [ ] Grants: only the listed columns; nothing to `anon` or `public`; RLS policies unchanged and still cover the new columns; views stay `security_invoker`; trigger functions use `set search_path` and are revoked from `public` the way the repo's other trigger functions are.
- [ ] The rule lives only in `sub_link_rule`. Auto rows only are ever rewritten by the rule; `manual` rows are never changed except by D9 (link deleted); a `claude` write over a `manual` row is refused.
- [ ] The ingest path: `ingest()` is unchanged, and the trigger works for rows it inserts. Cost per inserted row is stated and acceptable.
- [ ] Trigger order against `transactions_guard` is correct, and `bank_values`/`edited` are not affected by the new columns.
- [ ] Merge (029) keeps manual and claude links; no row is left pointing at a deleted link.
- [ ] v_transactions: precedence is override, kind default, link category, merchant, uncategorised; the column list is 027's plus two columns appended.
- [ ] The live checks are byte-embedded, use only made-up data and always roll back.
- [ ] Findings are listed as critical / major / minor; if the review is clean, Result says "none".

## Out of scope
- Editing files.

## Result
Reviewer (opus), 2026-12-02. Read-only. Verdict: **Approved, critical none, major none.** Three minor findings, none of which blocks 274.

Checked and found correct:
- Grants and RLS. The only new grants are links `insert/update (category_id)` and transactions `update (subscription_link_id, subscription_link_source)` to authenticated. Nothing goes to anon or public, and the existing owner policies cover the new columns. `sub_link_rule` and both trigger functions use `search_path = ''` and are revoked from public, anon and authenticated, as `transactions_guard` is. The trigger functions are security definer, which is safe because they cannot be called over the API. `app.sub_relinking` cannot be set by a client, for the same reason as `app.merging` and `app.reapplying`. 029 keeps 024's definer, `search_path`, revokes and grant. 030 stays `security_invoker`.
- Ingest path. `ingest()` is unchanged. Its insert fires the before-insert trigger (one indexed count per row on `subscription_links_match`). `on conflict do update set fee_egp` changes neither the link nor its source. Trigger order works because rows fire in name order, so `transactions_guard` runs before `transactions_sub_link`. The guard's frozen tuples and `bank_values` never include the new columns.
- `manual` is changed only by D9 (link deleted) and by the owner's own explicit 'auto'. The bulk relink, link insert/move/delete and kind/merchant changes touch only `auto` rows. A `claude` write over a `manual` row raises. The before-delete choice is right: the FK's `set null` would otherwise reach `transactions_sub_link` with relinking off and mark rows manual.
- 272's deviation is accepted. A link-only update keeps a `claude` row as `claude`. Without this, the MCP (server.py:556 always sends link plus 'claude') would lock itself out of its own rows. The web (transaction-detail.js:168-170) sends the source explicitly and only when the field changed, so a hand edit still becomes `manual`.
- 029 merge. The drop and winner arrays come from one aggregate, so their order is consistent. Manual and claude rows of any merchant are repointed before the delete, with relinking on and their source kept. Auto rows were traced through step 1, before-delete, after-delete and after-update-of-merchant_id, and end on the rule for the kept merchant's final link count. No row is left pointing at a deleted link. The check's expected states for part 1 and part 2 were traced by hand and match.
- 030. The precedence is override, kind case, link category, merchant, then 'uncategorised'. The join uses the stored id, which is unique, so rows are not duplicated. The columns are 027's in the same order, plus the two new ones appended. Dependent `v.*` views stay frozen and pick up the new category_id.
- Checks. `check_embed.py` prints IDENTICAL for 028, 029 (028 and 029 embedded) and 030. The checks use only made-up ZZTEST data (year 2000), run in one transaction and end with the deliberate PASS error and `rollback`. Each embed is skipped when that migration is live, so they run as-is after 274 applies 028, 029 and 030 in that order. The ingest payload keys match 024's `ingest()`.

Minor findings:
1. 028_subscription_link_tx.sql:23 and :96-98. D11 holds only by cooperation. A write that leaves out the source (a link-only change) or sends 'auto' over a `manual` row is accepted. A client that does not send 'claude' therefore bypasses the refusal. Fix: add one line to the header saying the refusal is not a security boundary and that the MCP must always send 'claude' with the link. 275's test should assert that.
2. 028_check.sql:285. 273 requires that `bank_values`/`edited` are not changed by the new columns, but nothing asserts it directly; 029_check covers it only indirectly. Fix: after line 285, assert `select bank_values::text from public.transactions where id = 'zztest-sl-s4'` = '{}'. Also add one case where a kind change on a `manual` row leaves its link alone; today only `auto` rows are exercised (:314-317).
3. 030_check.sql. The header claim that `v_monthly_totals.subscriptions_egp` still counts only the subscriptions and dev_tools categories is not asserted. The spec does not require it. Optional: one assertion.

Not verified: the SQL has never run, because there is no local Postgres. 274's live runs of the three checks are the first execution.
