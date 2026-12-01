# 191 — Migration 021: owner-owned subscription links (App Store names, plans, renewals)

- **Role:** executor
- **Complexity:** complex   → model: opus (new table + RLS + grants (security-sensitive))
- **Status:** done (written, not applied; 193 applies)
- **Depends on:** 190
- **Can run in parallel with:** 194 (after 191 is written: different files)

## Goal
Add `supabase/migrations/021_subscription_links.sql`: a table that survives syncs and labels detected subscriptions (and App Store subscriptions with no SMS yet) with name, plan, amount, cycle and next renewal. Do not apply it.

## Context (read only these)
- Plan decision (from planner): `subscriptions` is deleted and rebuilt on every sync (001, ingest()), so owner data cannot live there. All Apple charges share merchant `APPLE.COM BILL`, split per amount by `SPLIT_BY_AMOUNT` in mac-sync/analyze.py. So the link lives in a new owner-owned table, e.g. `subscription_links`: id, merchant_id (FK merchants), currency, amount (current price; matches a subscriptions row on merchant_id + currency + amount), name, plan, cycle (Monthly/Yearly/...), next_renewal date, app_domain (for the logo, task 3), note, updated_at. shortcut: a price change stops the match until the link amount is updated; upgrade to a price history only if this happens often.
- supabase/migrations/001_schema.sql (subscriptions), 003_owner_rls.sql (owner policy pattern, `is_owner()`), 010_merchant_names_logos.sql (domain check, logo pattern), 020_sms_edits_hidden.sql (latest style)
- supabase/tests/rls_check.sql, supabase/tests/live/README.md, docs/ARCHITECTURE.md (Security, Data model)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] New migration file only; no applied migration edited.
- [x] RLS on, owner-only select/insert/update/delete policies; nothing for `anon`; column grants only on the owner-editable columns.
- [x] Checks: name 1..80 chars no control chars; amount > 0; currency 3 upper letters; cycle in a fixed list; `app_domain` same check as 010.
- [x] Unique on (merchant_id, currency, amount) where merchant_id is not null, so one detected subscription maps to at most one link.
- [x] ingest() and the sync token RPCs are NOT changed.
- [x] Header comment explains why the data is not on `subscriptions`.
- [x] `supabase/tests/rls_check.sql` gains checks for the new table; a `supabase/tests/live/021_check.sql` (made-up rows, rolled back) covers owner ok / anon denied / checks.
- [x] docs/ARCHITECTURE.md Data model + Security updated (marked "not applied yet").
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Applying the migration (193), MCP tools (194), web UI (task 3 group), logos.

## Result
Files:
- `supabase/migrations/021_subscription_links.sql` (new): table `subscription_links` (id identity, merchant_id FK nullable, currency `^[A-Z]{3}$`, amount numeric(14,2) > 0, name 1..80 trimmed no control chars, plan same rule optional, cycle null or Weekly/Monthly/Quarterly/Half-yearly/Yearly, next_renewal, app_domain = 010 check, note <= 500, updated_at via 006 `touch_updated_at()`). Partial unique index `subscription_links_match` on (merchant_id, currency, amount) where merchant_id is not null. RLS on, 4 owner policies; grants: select, delete + insert/update on the 9 editable columns (not id, not updated_at); nothing for anon. Header says why not on `subscriptions`. ingest() and token RPCs untouched.
- `supabase/tests/live/021_check.sql` (new): embeds 021 verbatim (skipped when live), made-up ZZTEST rows, 48 assertions: owner insert/read/update/delete, touch trigger, ungranted id/updated_at denied, unique/FK/every check, non-owner 0 rows / insert refused, anon denied + no grants, RLS + 4 policies. Ends with deliberate `021 PASS` error; rollback.
- `supabase/tests/rls_check.sql`: embeds 021 after 010 (skip when live), fixture link row, `subscription_links` in `rels` (anon/non-owner/owner reads), anon/non-owner insert/update/delete in `writes`, new section K (owner writes, denied columns, checks, delete, no anon grant).
- `supabase/tests/live/README.md`: lists 021_check.sql.
- `docs/ARCHITECTURE.md`: Data model 021 line and Security owner-rights line, both "not applied yet".

Checks: `check_embed.py 021_check.sql 021_subscription_links.sql` IDENTICAL; rls_check embed byte-identical (script compare); `python3 -I -m unittest discover mac-sync/tests` OK; `node --test web/tests/` 45 pass 0 fail.
NOT run against a database: no local Postgres/Docker, and applying is task 193. Run `021_check.sql` (and `rls_check.sql`) via execute_sql in 193 before/after apply.
Choices: cycle nullable (null = use the detected cycle); amount and currency required (match key). Merchant FK is default (restrict); merchants are never deleted today.
