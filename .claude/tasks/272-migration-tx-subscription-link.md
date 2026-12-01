# 272 — Migration 028: link category, stored transaction→subscription link, auto rule, backfill

- **Role:** executor
- **Complexity:** complex   → model: opus (new columns, grants and triggers on transactions, which the ingest path writes; never below sonnet)
- **Status:** done (written, not applied; 274 applies)
- **Depends on:** owner answers to D7-D11 (in 271). The spec is written for R1 and the proposed defaults; re-plan if the owner picks otherwise.
- **Can run in parallel with:** 271
- **Files:** `supabase/migrations/028_subscription_link_tx.sql` (new), `supabase/tests/live/028_check.sql` (new), `supabase/tests/live/README.md` (one line)

## Goal
Store which subscription each transaction belongs to, record whether it was set by the rule, by hand or by Claude, and keep auto links current without touching `ingest()`. Also add the subscription category. Write the migration and its check; do **not** apply them (274).

## Context (read only these)
- `supabase/migrations/001_schema.sql` lines 25-35 and 88-125: `merchants.category_source`, the `merchants_categorise` trigger, `app.reapplying`, `reapply_rules`. This is the hand-edit pattern to copy.
- `supabase/migrations/021_subscription_links.sql` (table, grants, policies)
- `supabase/migrations/026_cash_account.sql` line 26 onward: the **latest** `transactions_guard`. Confirm the new columns are not in any frozen tuple, so editing them works for sms, manual and statement rows.
- `supabase/migrations/003_owner_rls.sql`, `011_manual_transactions.sql` lines 90-120 (transactions grants and the restrictive policy)
- the latest `ingest()` (find it with graphify): it inserts transactions as the function owner; confirm the new trigger works inside it
- `supabase/tests/live/027_check.sql` (format), `check_embed.py`

## Spec (R1 and the proposed D8-D11; re-plan if the owner picks otherwise)
1. `subscription_links.category_id text references categories(id)`, nullable. Add `insert (category_id)` and `update (category_id)` to `authenticated`.
2. `transactions.subscription_link_id bigint references subscription_links(id) on delete set null`, nullable, with an index.
3. `transactions.subscription_link_source text not null default 'auto' check (in ('auto','manual','claude'))`. Grant `update (subscription_link_id, subscription_link_source)` to `authenticated`. No insert grant: new rows always start as `auto`.
4. One function `sub_link_rule(merchant_id, kind) returns bigint` (R1). It returns the only link of that merchant when the merchant has exactly one link and the kind is charge, refund or declined; otherwise null. This is the single home of the rule.
5. Trigger `transactions_sub_link`, `before insert or update`. Name it so it runs after `transactions_guard` (alphabetical order), and say so in a comment.
   - **Insert:** source := 'auto'; link := `sub_link_rule(...)`.
   - **Update, link changed and source not changed by the client:** source := 'manual' (merchants pattern).
   - **Update, client sets source 'auto':** the rule decides the link (this is "Automatic").
   - **Update, client sets source 'claude' while the old source is 'manual':** raise with a clear message (D11).
   - **Update, merchant_id or kind changed on an `auto` row:** re-run the rule.
   - Use a `app.sub_relinking` setting, like `app.reapplying`, so the bulk re-run below is not marked manual.
6. After insert, update of `merchant_id`, or delete on `subscription_links`: re-run the rule for `auto` rows of the affected merchants (old and new), which covers D8. On delete (D9): rows that pointed at the deleted link become `auto` and the rule runs. Do this in the after-delete trigger, or `before delete` if `on delete set null` hides which rows pointed at the link; explain the choice.
7. Backfill inside the migration: one update sets the rule's result on every row; all rows stay `auto`.
8. Header comment in 027's style: what, why, grants, both triggers, the cost (one count of links per insert, by merchant), "ingest() and the sync token RPCs unchanged", and nothing granted to anon.

## Acceptance criteria
- [ ] `028_subscription_link_tx.sql` exists; no earlier migration is edited.
- [ ] Nothing is granted to `anon` or `public`. New grants are exactly: links `insert/update (category_id)`; transactions `update (subscription_link_id, subscription_link_source)`.
- [ ] The rule exists only in `sub_link_rule`; both triggers and the backfill call it.
- [ ] `028_check.sql` uses made-up ZZTEST data, one transaction, a rollback and a deliberate `028 PASS` error. It asserts at least:
  - insert with a merchant that has exactly one link: linked, `auto`, at any amount and currency;
  - a merchant with 0 or 2 links: not linked; an `atm` or `xfer_out` row: not linked;
  - adding a second link to the merchant unlinks its `auto` rows but keeps `manual` and `claude` rows; deleting it brings back the auto link;
  - deleting a link: its rows (including `manual`) become `auto` with the rule's result;
  - an owner update of only the link marks the row `manual`; source `'auto'` re-runs the rule; `manual` + null stays null across a new link insert (D10);
  - writing `claude` over `manual` raises an error; `claude` over `auto` works; the rule never changes `claude` rows;
  - a row inserted through `ingest()` with the test token is auto-linked;
  - the backfill linked existing ZZTEST rows;
  - a non-owner cannot update the columns; `anon` gets permission denied; `category_id` FK and grants work as in 021.
- [ ] `check_embed.py 028_check.sql 028_subscription_link_tx.sql` prints IDENTICAL; README has one line for it.

## Out of scope
- The merge function (281), `v_transactions` (282), applying (274), web and MCP code.

## Result
Owner approved D7-D12 as proposed (D7 = R1) on 2026-12-01. Written, NOT applied (274).

Files:
- `supabase/migrations/028_subscription_link_tx.sql` (new)
- `supabase/tests/live/028_check.sql` (new; 028 embedded verbatim, ZZTEST data, rollback, deliberate `028 PASS`)
- `supabase/tests/live/README.md` (one sentence added)

Findings from reading ingest() (024 body), transactions_guard (026 body) and the triggers:
- transactions has one non-internal trigger (transactions_guard, before insert or update). Same-event row triggers
  fire in name order, so transactions_sub_link runs after it. The check asserts the order.
- The guard's frozen tuples (sms and statement branches) do not list the new columns, so relinking works for all sources.
- ingest() is security definer and inserts transactions directly, so the before-insert trigger fires there.
  Its `on conflict do update set fee_egp` changes neither link, merchant nor kind, so it keeps the link.
- Default privileges (003) revoke execute on new functions, so the owner cannot run sub_link_rule. Both trigger
  functions are therefore security definer (the rules_changed pattern from 003). No execute grant was added.
- Delete (D9) uses a BEFORE DELETE trigger. The FK's `set null` is an after trigger and would hide which rows
  pointed at the link. Rows of the link's own merchant get null, and the after-delete run relinks them. Rows of
  other merchants get the rule result right away, because their merchant's link count does not change.
- Backfill runs before the trigger is created, so it never marks rows manual.

Deviation from spec 5 (changes 275): "link changed, source unchanged -> manual" leaves a `claude` row as `claude`.
Without this, the MCP tool (275 sends link + source 'claude') would turn its own earlier claude row into `manual`.
Every later MCP write to that row would then be refused. The web always sends source 'manual' explicitly (285),
so a hand edit still becomes manual. Reviewer 273 should confirm.

Note for 281: merge_merchants deletes duplicate links. With 028, rows that pointed at a dropped link, including
manual ones, become `auto` (D9 path). 281 is the planned fix.

Checks: `check_embed.py 028_check.sql 028_subscription_link_tx.sql` prints IDENTICAL. `python3 -I -m unittest
discover mac-sync/tests` passes (41 tests). `node --test web/tests/` passes (275, 0 fail). `graphify update .` was run.
NOT run against Postgres: there is no local Postgres or Docker, and applying to the live database is gated on 274.
The SQL is unexecuted until 274 runs 028_check.sql.

Follow-up (review 273 minor fixes, not applied live):
- 028 header: the 'claude'-over-'manual' refusal is not a security boundary. It relies on the client sending
  'claude', so the MCP must always send 'claude' with the link.
- 028_check.sql: added an assert that a link edit leaves `bank_values` at '{}' (s4). Added a case where a kind
  change on a manual row (s9, atm and back) keeps its link and source.
- Copied the updated 028 into the embeds in 028_check.sql and 029_check.sql. `check_embed.py` prints IDENTICAL
  for both (029_check also IDENTICAL for 029). 030_check.sql does not embed 028.
