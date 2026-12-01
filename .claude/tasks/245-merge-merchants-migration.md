# 245 — Migration 024: `v_merchants` view + `merge_merchants` RPC + live SQL check

- **Role:** executor
- **Complexity:** complex   → model: opus (security-sensitive: new owner RPC, grants, trigger change, permanent data rewrite)
- **Status:** done (written, not applied, live check not run)
- **Depends on:** none
- **Can run in parallel with:** 248 (design). Not with any other task that writes `supabase/migrations/` or `supabase/tests/live/`.

## Goal
One new migration `supabase/migrations/024_merge_merchants.sql` that adds:
1. a view `v_merchants` that feeds the Merchants tab;
2. an RPC `merge_merchants` that permanently moves everything from 1+ merchants onto one kept merchant, then deletes the others. The whole merge runs in one transaction.

Write it and its live check. Do **not** apply it; 247 applies it after the 246 review.

## Context (read only these)
- `supabase/migrations/001_schema.sql`: tables `merchants`, `transactions`, `subscriptions`, `rules`. The `app.reapplying` flag pattern is at lines 95-120.
- `supabase/migrations/003_owner_rls.sql`: `is_owner()`, the grant style.
- `supabase/migrations/010_merchant_names_logos.sql`: merchant columns `display_name`, `app_domain`, `logo_data`.
- `supabase/migrations/020_sms_edits_hidden.sql`:
  - `transactions_guard` (the latest body; it freezes `merchant_id` on SMS rows);
  - `v_transactions` (`spend_amount`; hidden rows are not in it);
  - `v_review` (the view style).
- `supabase/migrations/021_subscription_links.sql`: the unique index `subscription_links_match (merchant_id, currency, amount)`.
- `supabase/tests/live/021_check.sql`, `supabase/tests/live/README.md` (the check-script format)
- `docs/ARCHITECTURE.md` → Security, Data model

## Every reference to `merchants.id` (checked in migrations 001–023)
- `transactions.merchant_id` (FK). SMS, manual and statement rows all have it.
- `subscriptions.merchant_id` (FK). The sync rebuilds this table.
- `subscription_links.merchant_id` (FK, nullable). It has a unique partial index on (merchant_id, currency, amount).
- `rules` has no FK; it matches a pattern on the merchant text. Leave rules unchanged.
- No other table references merchants. The executor confirms this with `grep -n "references.*merchants" supabase/migrations/*.sql`.

## Spec
- **`v_merchants`**:
  - `security_invoker = true`;
  - grant `select` to `authenticated` only;
  - one row per merchant, **including merchants with no visible transactions** (left join);
  - columns: `id`, `display_name`, `category_id`, `category_source`, `app_domain`, `logo_data`, `tx_count` (visible rows in `v_transactions`), `spent_egp` (`sum(spend_amount)`, 0 when none), `last_seen` (date, null when none).
- **`merge_merchants(keep text, merge text[]) returns jsonb`**:
  - `security definer`, `set search_path = ''`;
  - `revoke all ... from public, anon`, then `grant execute ... to authenticated`.
  - Validation, in this order. Any failure raises and changes nothing:
    - `public.is_owner()` is true;
    - `keep` is not null and exists;
    - `merge` has 1..50 elements, no nulls, no duplicates, and does not contain `keep`;
    - every id in `merge` exists.
  - Lock the kept and merged `merchants` rows with `for update`.
  - Set `set_config('app.merging','on',true)`. Then:
    1. `transactions.merchant_id` → `keep`;
    2. `subscriptions.merchant_id` → `keep`;
    3. `subscription_links`, collision rule. For each (currency, amount):
       - the kept merchant's link wins;
       - with no kept link, the merged link with the newest `updated_at` wins (then the lowest `id`);
       - delete the losers, then move the rest to `keep`;
    4. delete the merged `merchants` rows;
    5. set `app.merging` back to `'off'`.
  - The kept merchant's own fields (name, category, domain, logo) stay as they are. Nothing is copied from the merged merchants.
  - Returns `{"moved_tx": n, "moved_subs": n, "moved_links": n, "dropped_links": n, "deleted": n}`.
- **`transactions_guard`**:
  - `create or replace` it from the **latest** body (020; check that 021–023 did not redefine it);
  - change one thing only: an SMS row's `merchant_id` may change when `coalesce(current_setting('app.merging', true), '') = 'on'`;
  - every other frozen column stays frozen.
  - Add a header comment explaining why a client cannot set this flag: the API does not expose `set_config`, and the flag is transaction-local. This is the same reasoning as `app.reapplying`.
- **Header comment:** what the migration does, the grants, and the known limits below.

## Known limits (record in the migration header and in Result; do NOT solve)
- A later SMS with a merged-away descriptor makes `ingest()` re-create the old merchant (`insert ... on conflict do nothing`). That SMS's transaction lands on the old id again.
- `ingest()` rebuilds `subscriptions` from the Mac sync. So merged subscriptions can come back under the old merchant id after the next sync.
- `ingest()`, `merchant_categories()` and the token RPCs are **not** changed.

## Acceptance criteria
- [ ] `supabase/migrations/024_merge_merchants.sql` exists. No earlier migration is edited.
- [ ] `merge_merchants`:
  - is `security definer`, `search_path = ''`, owner-checked with `is_owner()`;
  - has execute for `authenticated` only (not `anon`, not `public`);
  - qualifies every name with its schema.
- [ ] `v_merchants` is `security_invoker`, granted only to `authenticated`, and lists merchants with no transactions with `tx_count = 0`.
- [ ] `transactions_guard` still raises on a direct client update of an SMS row's `merchant_id`, amount, date or currency.
- [ ] `supabase/tests/live/024_check.sql` follows the 021 check format. It uses one transaction, rollback only, and made-up `ZZTEST` data only. It proves:
  - a non-owner and `anon` are refused;
  - every bad input raises and changes nothing: unknown id, `keep` in `merge`, empty array, 51 ids, null element;
  - a good merge moves the transactions (SMS + manual), subscriptions and links, and deletes the merged merchants;
  - the link collision rule: the kept link wins; between two merged links, the newest wins;
  - a direct SMS `merchant_id` update still fails after the merge (the flag is off);
  - `v_merchants` totals for the kept merchant equal the sum of the old ones.
- [ ] The check runs against an embedded copy of the migration, the same way as earlier checks. Result says it was run only if it really was.
- [ ] Known limits are written in the migration header and in Result.
- [ ] Status and Result are updated. One WORKLOG entry is appended with `>>`.

## Out of scope
- Applying the migration (247). Any change to `ingest()`, RLS policies of other tables, `mac-sync/`, `mcp-server/` or `web/`.
- An undo or alias table (the owner chose a permanent rewrite).

## Result
Files:
- `supabase/migrations/024_merge_merchants.sql` (new; no earlier migration edited).
- `supabase/tests/live/024_check.sql` (new; embeds 024 verbatim, skipped when live; 021 format, one transaction, ends with the deliberate error `024 PASS: N assertions, 0 FAIL` and `rollback;`).
- `supabase/tests/live/README.md`: one line listing 024_check.sql.

What 024 does: `v_merchants` (security_invoker, left join on v_transactions, grant select to authenticated only, revoke from public/anon); `merge_merchants(keep text, merge text[]) returns jsonb` (security definer, search_path '', every name schema-qualified, is_owner() first, validation in the spec order plus a one-dimension check, `for update` lock, app.merging on/off, link collision rule via row_number over (currency, amount) ordered by kept first, updated_at desc, id); `transactions_guard` recreated from 020's body (021..023 do not redefine it; checked by grep).

Deviation from spec (needs reviewer 246 sign-off): the app.merging exception also covers **statement** rows' merchant_id, not only SMS rows. The 016/020 statement branch freezes merchant_id, and statement rows can carry a merchant (016), so without it any merge touching a statement row would raise `bank transactions are read-only`. Every other frozen column stays frozen on both branches. The check covers it (statement row moves in the merge; a direct statement merchant_id update still fails).

Merchant references confirmed with `grep -n "references.*merchants" supabase/migrations/*.sql`: transactions (001), subscriptions (001), subscription_links (021). Nothing else.

Last-seen date uses the Cairo date (`max(occurred_at) at time zone 'Africa/Cairo'`), like `month` in v_transactions; v_review uses a plain `::date`.

How checked:
- `python3 -I supabase/tests/live/check_embed.py 024_check.sql 024_merge_merchants.sql` -> IDENTICAL.
- `python3 -I -m unittest discover mac-sync/tests` (41 OK), `node --test web/tests/` (227 pass, 0 fail). Neither touches SQL.
- **The live check was NOT run** (no local Postgres here, and no execute_sql in this session). The SQL is unexecuted; syntax and assertions are unproven until 247 (or the reviewer) runs `024_check.sql` as one execute_sql query.

Check covers: grants/definer/search_path/security_invoker/columns; empty merchant tx_count 0; hidden row not counted; non-owner sees 0 rows; anon refused (view and RPC); non-owner refused; null keep, unknown keep, null array, empty array, 51 ids, 2-D array, null element, duplicate, keep in merge, unknown merge id each raise and change nothing (snapshot compare); good merge moves SMS (incl. hidden), manual and statement rows, subscriptions and links, deletes A and B, returns exact counts; kept link beats a newer merged link; newest merged link wins; tie on updated_at -> lowest id; app.merging is 'off' afterwards; owner direct update of SMS merchant_id, amount, date, currency still fails; statement merchant_id still fails; manual row still movable; kept merchant fields unchanged; v_merchants kept totals = sum of the three old ones; ingest()/merchant_categories() fingerprints unchanged.

Not covered: that PostgREST cannot call set_config (argued in the header, not testable in SQL).

Known limits (also in the migration header, not solved):
- A later SMS with a merged-away descriptor makes ingest() re-create the old merchant (insert ... on conflict do nothing); that SMS's transaction lands on the old id again.
- The Mac sync builds subscriptions from all local SMS, so they still name a merged-away merchant. On the next sync ingest() re-creates that merchant (empty) and the subscriptions land on it again. The sync does not fail (fix below).
- merchant_categories() and the token RPCs are not changed.

Follow-up (review 246 M1, owner approved fixing it inside unapplied 024): ingest() is now redefined in 024 from 018's body (019..023 do not redefine it). One change only, inside `if p ? 'subscriptions'`, before the delete/insert: insert the subscriptions' merchant ids into merchants, with the same display_name rule as the tx path, on conflict (id) do nothing. Signature, security definer, `search_path = public`, revoke (public, authenticated) and grant (anon) are restated exactly as 018. The return value is unchanged (merchants_added still counts tx-path merchants only). The header limit text is corrected. The check now (a) drops ingest() from the unchanged-fingerprint assertion (merchant_categories() only), (b) asserts ingest() definer, search_path public, and execute for anon only, and (c) after the merge, calls ingest() as anon with only a subscription for merged-away 'ZZTEST MM A'. It asserts the call succeeds, the merchant comes back empty (0 tx, 0 spent, no domain), the subscription is stored under it, and no transaction moved back. The check sets a made-up ingest_token inside its transaction (rolled back). check_embed: IDENTICAL. Still not applied; the live check still NOT run.
