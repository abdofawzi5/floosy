# 085 — Review migration 011 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS, grants and trigger review)
- **Status:** done (approved; no open critical or major)
- **Depends on:** 084
- **Can run in parallel with:** 087, 088, 093, 094

## Goal
Read-only security and correctness review of `011_manual_transactions.sql` and the 011 parts of the live tests.

## Context (read only these)
- supabase/migrations/011_manual_transactions.sql, 004_cash_usd.sql, 007_fx_sync_rpcs.sql, 008_token_fail_closed.sql
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql (011 sections)
- .claude/tasks/083-migration-manual-transactions.md (criteria)

## Acceptance criteria
- [ ] Every 083 criterion checked; findings listed as critical / major / minor with file:line.
- [ ] Explicitly checked: no path lets the owner (or anyone) edit an SMS row's amount/kind/date/account; no new grant to anon; policies are owner-only; `ingest()` untouched and its ids cannot collide; no existing live row would violate the new constraints; views count manual rows once. `pending_fx_dates` / `set_fx_rates` match 007 except the manual non-USD skip (diff them line by line: token check fail-closed, security definer, `set search_path = ''`, grants/revokes identical). Merchant on manual rows: FK only, cannot alter SMS rows' merchant, v_review counts SMS rows only, subscription detection unaffected.
- [ ] Tests cover each rejection in 084; missing cases listed.
- [ ] Verdict: pass, or back to 083/084 with findings.

## Out of scope
- Editing any file.

## Result
Verdict: **pass**. No critical, no major. 011 may go to 086 (manager runs `supabase/tests/live/011_check.sql` live first).

Checked (all hold):
- SMS rows: `transactions_guard` (011:62-87) freezes occurred_at/bank/account_id/kind/currency/amount/merchant_id/source/description on UPDATE of `old.source = 'sms'`; delete stays manual-only (004 `owner_delete_manual`); no update grant on source/bank/id. Insert path pins `source = 'manual'` (policy 011:99-106), so the owner cannot create or alter an SMS row. ingest() inserts default `source = 'sms'`, so the new BEFORE INSERT branch is a no-op for it.
- Ordering: BEFORE trigger sets `bank` before WITH CHECK and constraints run, so the client-sent bank is ignored; a missing account gives null bank, then 23502. Web insert (web/dialogs/manual-transaction.js:252) omits bank and sends `source: 'manual'`; correct.
- Grants (011:94-95): authenticated only; nothing new to anon; no grant on id. Policies owner-only (`is_owner()`); restrictive `manual_spending_category` ANDs with 003 `owner_update`.
- Ids: no insert grant on id (42501), default `'manual:' || gen_random_uuid()` cannot collide with message GUIDs.
- Existing rows: all live manual rows are 004-shaped EGP cash expenses and satisfy the new check; SMS rows pass via `source = 'sms'`. The `add constraint` validates, so a violation would abort the migration rather than corrupt data.
- `pending_fx_dates` / `set_fx_rates`: line-by-line difflib vs 007 shows only `create` to `create or replace` plus the one `not (t.source = 'manual' and t.currency <> 'USD')` line each. Fail-closed token, security definer, `search_path = ''`, signatures, fx_rates upsert, revoke/grant identical. 008-010 do not redefine them, so nothing is reverted.
- ingest(): diff vs 008 is only the merchants insert; the display_name case (<= 80, `= btrim`, no `[[:cntrl:]]`, non-blank via the where) matches 010 `merchants_display_name_check` exactly. Signature, security definer, `search_path = public`, revoke/grant unchanged.
- Merchant: FK only (001:53); a manual row cannot touch merchants or SMS rows. `v_review` (011:118-127) joins `t.source = 'sms'`, same columns, grant kept. Subscriptions are built locally from SMS. merchant_logo_todo reads merchants only.
- Views: v_transactions/v_spending/v_monthly_* count by kind; flow kinds give spend_amount 0, so they never enter v_spending even with a spending category.

Minor (optional, no rework required):
1. 011:103 / 004:81: the insert policy refuses `fx_source = 'api'`, but the 004 update grant on fx_source lets the owner relabel any rate as 'api' on UPDATE. Harmless (owner-only; set_fx_rates only fills null rates). Fix if wanted, in a later migration: one guard line `if tg_op = 'UPDATE' and new.fx_source = 'api' and new.fx_rate is distinct from old.fx_rate then raise ...`. Or leave it.
2. 011:105 and 011:114: spending-category checks do not exclude `categories.disabled` (009), while 005 tag policies do exclude disabled tags. The UI is the only filter. Add `and not c.disabled` in a later migration if disabled categories must be blocked on new rows.

Test coverage (084): every 084 rejection is present with an exact SQLSTATE (source sms, declined, future, amount 0/-5, blank/null description, explicit id, missing merchant, missing account, cash with account, non-cash without account, bank mismatch (asserted as overwritten), api source, EGP rate, rate/source pairing, spending category rules, missing flow category, currency format). Missing, low value: owner UPDATE setting `fx_source = 'api'` (finding 1); insert with a disabled category (finding 2). Expected SQLSTATEs that depend on RLS-vs-constraint order are reasoned correctly per Postgres docs (WITH CHECK after BEFORE triggers, before constraints; FK at statement end).

Not checked: nothing executed (no SQL access); 013 later replaces transactions_guard (out of scope here).
