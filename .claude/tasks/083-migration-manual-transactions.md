# 083 — Migration 011: hand-added transactions of any kind, non-USD rates by hand only

- **Role:** executor
- **Complexity:** complex   → model: opus (RLS, grants, constraints, trigger, token-checked RPCs: security-sensitive)
- **Status:** done (written, not applied; 086 applies)
- **Depends on:** 082 (user-approved design), 072 (010 file exists; 011 is written on top of 009 and 010)
- **Can run in parallel with:** 092, 093 (different files; 087 needs this file as its contract)

## Goal
Write `supabase/migrations/011_manual_transactions.sql` so the owner can insert, edit and delete hand-added rows of the kinds approved in 082, safely, with an optional merchant; and so the Mac sync auto-rates hand-added rows only when they are USD. Do NOT apply it (086 does).

User decisions 2026-11-29: no duplicate view; manual non-USD foreign rows are never auto-rated; cash expense may be foreign; category required on spending kinds, optional on flow kinds; merchant optional (existing merchants only).

## Context (read only these)
- supabase/migrations/004_cash_usd.sql (transactions_manual_shape, transactions_cash_expense_manual, owner_insert_manual, manual_spending_category, owner_delete_manual, transactions_guard, grants, id default, sms_id)
- supabase/migrations/001_schema.sql ~L174 (v_review), 005_categories_tags.sql ~L171 (current v_transactions), 006 (v_month_rates), 007 (pending_fx_dates, set_fx_rates), 008 (ingest)
- supabase/migrations/009_*.sql and 010_*.sql (only to check they do not touch these objects)
- mac-sync/sync.py `subscriptions()` ~L221 (reads local SMS only)
- docs/design/manual-transactions/DESIGN.md (approved)

## Acceptance criteria
- [ ] Header comment: what changes and why; manual steps (none expected); "ingest() is not changed".
- [ ] Manual-row shape replaces `transactions_manual_shape` (drop + add, same or new name): `amount > 0`, description non-blank (<= 200 already), kind in the approved list (never `declined`), currency `^[A-Z]{3}$` (any kind, cash expense included); cash rows are exactly `bank = 'cash'`, `account_id is null`, `kind = 'cash_expense'`; non-cash rows have `account_id` not null and kind <> `cash_expense`. `merchant_id` may be null or set (the 004 `merchant_id is null` rule is removed); when set it must be an existing merchant (FK). `transactions_cash_expense_manual` kept.
- [ ] Non-cash manual rows: `bank` equals the account's `accounts.bank` (set or checked by a trigger on insert and update; a client cannot pick a mismatched bank).
- [ ] Category rule (insert policy AND restrictive update policy): spending kinds (`charge`, `refund`, `cash_expense`) need a non-null category of type expense/installment; flow kinds may have `category_override` null or any existing category.
- [ ] FX: `transactions_fx_pair` and `transactions_fx_foreign_only` still hold; manual insert may set `fx_rate` with `fx_source = 'manual'` only, or leave both null (rate pending). An owner insert with `fx_source = 'api'` fails.
- [ ] `pending_fx_dates` and `set_fx_rates` redefined (`create or replace`): both skip rows where `source = 'manual' and currency <> 'USD'` (dates not returned; row never updated). Everything else identical to 007: fail-closed token check, `security definer`, `set search_path = ''`, schema-qualified names, signatures, return shapes, the `fx_rates` month upsert, `revoke all ... from public, authenticated` and `grant execute ... to anon`. Header states the diff against 007 in one line per function.
- [ ] Insert policy replaces `owner_insert_manual`: owner only, `source = 'manual'`, date not in the future (Cairo). `transactions_guard` also blocks a future date on insert (BEFORE INSERT OR UPDATE) and still makes SMS rows read-only except category, note and rate (merchant_id stays frozen on SMS rows).
- [ ] Column grants: insert adds only what manual rows need (`account_id`, `merchant_id`, `fx_rate`, `fx_source` on top of 004's list); update adds only `kind`, `account_id`, `currency`, `merchant_id`; `category_override` stays from 003. No grant on `id` or `source`. The SMS read-only rule is enforced by the trigger, not by grants alone.
- [ ] Ids: manual rows keep the `'manual:' || gen_random_uuid()` default; comment notes SMS ids are message GUIDs so they cannot collide. Owner cannot insert an explicit `id`.
- [ ] Merchant effects checked and stated in the header: v_transactions uses `m.category_id` only when `category_override` is null (spending manual rows always have an override, so a merchant never changes their category; a flow row with no override uses its kind's category first). `v_review` redefined (same columns, grant kept) to count `source = 'sms'` rows only, so a manual row with an uncategorised merchant does not change counts, totals or `example_sms` (`max(t.id)` would pick the manual id). Subscription detection (`mac-sync/sync.py` `subscriptions()`) reads only local SMS, so manual rows never create or change subscriptions; no change needed.
- [ ] Views checked and noted in the header: v_transactions, v_spending, v_monthly_summary, v_monthly_totals, v_month_rates count manual rows by kind exactly as SMS rows (manual charge in card_egp, manual atm in cash_withdrawn_egp, pending foreign in foreign_pending).
- [ ] No existing row violates the new constraints (state the check query in Result; 086 runs it live).
- [ ] Only the new migration file is written. Only made-up data in comments.

## Out of scope
- Editing applied migrations 001–010. Tests (084). Applying (086). web/. Duplicate detection (dropped 2026-11-29).

## Result
Files: `supabase/migrations/011_manual_transactions.sql` (new, only file written besides this task).

What it does: replaces `transactions_manual_shape` (8 kinds, no declined; any 3-letter currency; cash = bank cash + no account + cash_expense, else account set + not cash_expense; merchant_id free, FK only; spending kinds need category_override); `transactions_guard` now BEFORE INSERT OR UPDATE (SMS rows frozen as 004, source read-only on update, manual: no future Cairo date, bank set from `accounts.bank` or 'cash'); grants insert (account_id, merchant_id, fx_rate, fx_source) and update (kind, account_id, currency, merchant_id); replaces `owner_insert_manual` (owner, manual, not future, fx_source null or manual, spending category rule) and restrictive `manual_spending_category` (spending kinds only); `v_review` counts `source = 'sms'` only; `pending_fx_dates` / `set_fx_rates` skip `source = 'manual' and currency <> 'USD'`.

Review 074 major finding folded in: `ingest()` (008 is the latest definition; 009 and 010 do not redefine it) is `create or replace`d with the 008 body, except merchants.display_name is `case when char_length(m) <= 80 and m = btrim(m) and m !~ '[[:cntrl:]]' then m end` (null otherwise, no truncation). Signature, security definer, `search_path = public`, revoke/grant unchanged. This overrides the criterion "ingest() is not changed"; the header says so. **084 must add:** ingest of an 81-char merchant id succeeds with display_name null. `fee_egp` not added (migration 018 owns it).

Deviations / notes:
- "No grant on source": 004 already grants insert on `source` and the web must send `source = 'manual'` (default is 'sms'), so it stays; there is no update grant on source and the trigger also blocks changing it. No grant on id.
- Design caps description at 120 chars in the UI; DB keeps 004's 200.
- Bank is set by the trigger (not just checked), so the client may send any bank; it is overwritten.

Checks: diffed the three redefined function bodies against 007/008 with a python difflib script: only the intended lines differ. No local Postgres, so SQL was not executed; 084 runs it in a rolled-back transaction.

Existing-row check (086 runs live; expect 0):
```sql
select count(*) from public.transactions where source = 'manual' and not (
  amount > 0 and btrim(coalesce(description,'')) <> ''
  and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
  and currency ~ '^[A-Z]{3}$'
  and ((bank = 'cash' and account_id is null and kind = 'cash_expense')
       or (account_id is not null and kind <> 'cash_expense'))
  and (kind not in ('charge','refund','cash_expense') or category_override is not null));
```
(All live manual rows are 004-shaped EGP cash expenses, which satisfy this.)
