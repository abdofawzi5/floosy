# 177 — Migration 020: editable SMS rows with bank originals, and hidden rows

- **Role:** executor
- **Complexity:** complex   → model: opus (guard trigger, grants, views on bank data: security-sensitive)
- **Status:** done (written, NOT applied; 180 applies)
- **Depends on:** 176 (approved; "Edited" definition and merchant decision)
- **Can run in parallel with:** none

## Goal
Write `supabase/migrations/020_sms_edits_hidden.sql`: SMS rows accept edits to kind, account, rate and description; the bank's first value of each edited field is kept server-side; SMS rows can be hidden and every view leaves hidden rows out. Not applied here.

## Design (planner decision; change only with a reason in the header)
- Edit in place, keep originals: new column `transactions.bank_values jsonb not null default '{}'`. Views, totals and the MCP server keep reading the real columns, so they show edited values with no view rewrites for edits.
- `transactions_guard` (016 body) for `old.source = 'sms'` UPDATEs:
  - allow changes to `kind`, `account_id`, `fx_rate`/`fx_source`, `description`, `hidden` (note and category were already allowed); everything else in the 016 frozen tuple stays frozen (amount, currency, occurred_at, merchant_id, source, statement refs). `description` keeps any existing length/format check (add one matching the manual description rule if none applies to SMS rows).
  - on the first change of kind, account_id (+ bank), description or fx_rate, store the OLD value under its key in `bank_values` (key present = changed; JSON null is a valid original for description).
  - when the new value equals the stored original, remove the key (that is the reset).
  - `bank_values` itself cannot be set by the client: the trigger always rebuilds it from OLD, ignoring NEW.bank_values.
  - Statement rows keep the 016 behaviour (read-only).
- New column `transactions.hidden boolean not null default false`; check `not hidden or source = 'sms'`.
- Kind check: an SMS row may only take SMS kinds (not `cash_expense`); keep 004/011/018 checks valid (`fee_egp` only on `charge` rows if 018 requires it: decide and note).
- Grants: `update (kind, account_id, description, hidden)` on transactions to `authenticated` (fx_rate already granted, check 003/004; description may already be granted for manual rows, check 011). Nothing to `anon`. No grant on `bank_values`. RLS owner policies unchanged unless an update policy is missing.
- Views: `v_transactions` gets `where not t.hidden` and two new columns at the END: `edited` and `bank_values`. Decided by the user: `edited = t.source = 'sms' and t.bank_values <> '{}'` (only kind, account, rate, description are ever stored there). Category override, tags, note and merchant rename never count. Every other reader of `public.transactions` (at least the `fees_egp` CTE in `v_monthly_totals` (018), `v_review` (011), anything in 013) also gets `not hidden`. List every view/function reading `public.transactions` in the header and say what each got.
- Merchant rename needs NO schema change: merchants are keyed by the bank descriptor (`merchants.id`); `display_name` (010) is the owner's name with an existing `update` grant; `ingest()` inserts merchants with `on conflict (id) do nothing`, so a resync never makes a duplicate or overwrites a rename, and category rules match on `id`, not the name. Confirm each of these against the live definitions (018 ingest, 010 grants, rules_changed/merchants_categorise) in the header; if any is false, stop and report instead of changing ingest().
- `ingest()` is NOT changed. Confirm in the header why a resync cannot undo edits or un-hide: `on conflict (id) do update` (018) only sets `fee_egp` when null; nothing else is written. `set_fx_rates` only fills `fx_rate is null` rows.

## Context (read only these)
- supabase/migrations/016_statement_source.sql (latest guard, frozen tuple), 015 (latest v_transactions), 018 (v_monthly_totals, ingest), 011 (v_review, manual shape, set_fx_rates), 003/004/011/013 (grants)
- docs/ARCHITECTURE.md → Data model, Security
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Only `supabase/migrations/020_sms_edits_hidden.sql` (new) and `docs/ARCHITECTURE.md` are written. The migration is NOT applied.
- [ ] Header: what changes and why, guard diff vs 016, list of `public.transactions` readers changed, "ingest() is not changed", manual steps (or none).
- [ ] Guard, columns, check, grants and views exactly as in Design above, or each difference explained in the header.
- [ ] `v_transactions` keeps every existing column in order; new columns only at the end; `v_spending`/`v_monthly_summary`/`v_monthly_totals`/`v_monthly_regret` still build.
- [ ] Self-check queries in the file footer, with made-up data, for: edit + original kept (incl. description from null), reset removes key, forged `bank_values` ignored, amount/date/currency/merchant_id still refused, `edited` false for a note, category override or merchant rename alone, hidden row out of every view, `ingest()` replay of the same row leaves edits, `hidden` and the merchant's `display_name` alone and adds no merchant.
- [ ] ARCHITECTURE.md: one **020** line under Data model; Security "Owner write rights" and guard lines updated; one Decisions line (edit in place + `bank_values`; hide instead of delete; merchant rename = `display_name`, bank descriptor stays the key).
- [ ] Known limit noted in the header: subscriptions are rebuilt on the Mac from local SMS, so a hidden charge can still feed subscription detection (`shortcut:` comment form).
- [ ] Only made-up data in code, tests, comments, task Results and commits.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- `ingest()`, `mac-sync/`, web, MCP server. Statement rows.

## Result
Files: `supabase/migrations/020_sms_edits_hidden.sql` (new, not applied), `docs/ARCHITECTURE.md` (schema row, 020 data-model line, Security owner-rights and guard lines, one Decision).
- Columns `bank_values jsonb not null default '{}'`, `hidden boolean not null default false`; checks `transactions_hidden_sms`, `transactions_sms_description` (SMS description null or not blank; 200 cap from 004 already applies).
- Guard: new SMS branch; frozen = occurred_at, currency, amount, merchant_id, source, statement refs. Keys: `kind`; `account_id`+`bank` (bank follows the new account, original bank restored on reset, "no account" refused); `description`; `fx_rate`+`fx_source` (stored only if OLD had a rate; reset compares rate only and restores the original source). bank_values always rebuilt from OLD ('{}' on insert). Statement branch = 016.
- Grants: only `update (hidden)` new; kind/account_id/description/fx already granted (004, 011). Nothing on bank_values, nothing to anon. No policy change.
- Views: v_transactions (not hidden; `edited`, `bank_values` appended after `worth_it`), v_monthly_totals fee CTE, v_review. pending_fx_dates/set_fx_rates/ingest/delete_statement_batch/add_cash_shortcut unchanged (reasons in header).
- Decisions noted in header: no new kind check (004 cash_expense check covers it; declined allowed); fee_egp stays on a row whose kind is edited.
- Checked: read 001/004/010/011/013/015/016/018 definitions; merchant rename facts confirmed from migrations (ingest `on conflict (id) do nothing`, rules on `merchants.id`, display_name grant 010). No live DB access from this agent and no local Postgres (Docker not running), so the SQL was NOT executed; self-check block (made-up ZZTEST data, rolls back) is in the file footer for 178/180. Existing tests: node 32 pass, mac-sync unittest OK.
- Open: MCP `match_statement_rows` reads v_transactions, so a hidden SMS row no longer matches a statement line and could be re-imported as a statement row (noted in header, not fixed). Subscriptions still see hidden charges (shortcut noted). DESIGN.md still says "Approved: pending"; manager says approved.
