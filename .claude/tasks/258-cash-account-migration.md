# 258 — Migration 026: Cash becomes a real account

- **Role:** executor
- **Complexity:** complex   → model: opus (data migration of live rows, trigger + check constraint change)
- **Status:** done (written, not applied)
- **Depends on:** none
- **Can run in parallel with:** 257, 259 (different files). Not with any other task that writes the same migration or live-check file.

## Goal
One new migration `supabase/migrations/026_cash_account.sql` that makes Cash a real `accounts` row and moves every hand-added cash expense onto it, plus its live check `supabase/tests/live/026_check.sql`. Write both; do **not** apply (261 applies after review 260).

## Context (read only these)
- `supabase/migrations/001_schema.sql` (`accounts`, lines 21-26)
- `supabase/migrations/016_statement_source.sql` lines 75-125 (`transactions_manual_shape`, `transactions_statement_shape`, guard)
- `supabase/migrations/024_merge_merchants.sql` (the **latest** `transactions_guard` body, ~lines 90-140; confirm 025 did not redefine it)
- `supabase/migrations/020_sms_edits_hidden.sql` (guard's `bank_values` trail on SMS account edits, lines ~120-175)
- `supabase/migrations/017_cash_shortcut.sql` (`add_cash_shortcut` inserts with no `account_id`)
- `supabase/tests/live/024_check.sql`, `supabase/tests/live/README.md`, `supabase/tests/live/check_embed.py` (check-script format)

## Today ("cash = account_id null") — every place found by the planner
- SQL: `transactions_manual_shape` (016) `(bank='cash' and account_id is null and kind='cash_expense') or (account_id is not null and kind<>'cash_expense')`; guard (024 body) `new.bank := case when new.account_id is null and new.source='manual' then 'cash' else (select bank from accounts ...)`; `add_cash_shortcut` (017) sends no account.
- Web (task 263): `web/dialogs/manual-transaction.js` lines 129-140 and 274 (synthetic `'cash'` option mapped to null), `web/tx-row.js` line 41 (`where` falls back to "Paid in cash" when no account).
- MCP (task 262): `mcp-server/server.py` line 248 (`cash_expense has no account_id`), statement tools take any account id.
- Not affected (checked): `web/screens/cash-check.js` (filters by kind), `review-missing.js` `cash()` (money formatting only), views (none read `bank='cash'` or `account_id is null`), `web/dialogs/confirm-delete.js` / `edit-calc.js` (copy `account_id` as-is), `mac-sync` (always sends `BANK:card` or `BANK:main`).

## Spec
- Header comment: what changes, why, grants (none new), and that `bank` stays `'cash'` on cash rows.
- `insert into public.accounts (id, bank, type, label) values ('cash', 'cash', 'cash', null) on conflict (id) do nothing;`
- Drop `transactions_manual_shape`, then `update public.transactions set account_id = 'cash' where source = 'manual' and account_id is null and kind = 'cash_expense';` then re-add it as:
  `(account_id = 'cash' and bank = 'cash' and kind = 'cash_expense') or (account_id is not null and account_id <> 'cash' and kind <> 'cash_expense')` (other parts unchanged).
- New check: non-manual rows never use the cash account: `source = 'manual' or account_id is distinct from 'cash'` (covers SMS account edits and statement imports).
- `transactions_guard`: `create or replace` from the 024 body, one change only: for a manual row whose `account_id` is null and `kind = 'cash_expense'`, set `new.account_id := 'cash'` before bank is derived; bank is then always `accounts.bank`. So old clients (web before 263, MCP, the iPhone Shortcut) that send no account keep working. Every other branch identical to 024.
- `add_cash_shortcut`, `ingest()`, views, grants: unchanged (say so in the header).

## Acceptance criteria
- [ ] `026_cash_account.sql` exists; no earlier migration is edited.
- [ ] After it: zero rows with `source='manual' and kind='cash_expense' and account_id is null`; every such row has `account_id='cash'` and `bank='cash'`.
- [ ] Guard body diff vs 024 is only the coalesce-to-cash line(s); `search_path = ''` kept, names schema-qualified.
- [ ] `026_check.sql` (made-up `zztest`/`ZZTEST` data, year 2000, one transaction, ends in rollback; same format as 024_check) asserts at least:
  - manual cash insert with no account → `account_id='cash'`, `bank='cash'`;
  - manual cash insert with `account_id='cash'` works; with a bank account fails;
  - manual `charge` with `account_id='cash'` fails; with no account fails (as before);
  - `add_cash_shortcut` row lands on `cash` (if the token can be set inside the transaction as 016_017_check does; else note why skipped);
  - SMS row update to `account_id='cash'` fails; statement insert on `cash` fails;
  - SMS frozen columns still frozen (amount, date, currency, merchant).
- [ ] `supabase/tests/rls_check.sql` and `views_check.sql`: grep for assertions that need a cash row to have a null account; update only those (note in Result if none).
- [ ] Result lists the exact apply order (026 before 027) and any risk to live rows.

## Out of scope
- Applying (261). Web and MCP changes (262, 263). Account tags (259).

## Result
Files:
- `supabase/migrations/026_cash_account.sql` (new). Order inside: insert `accounts` row ('cash','cash','cash',null) on conflict do nothing; `create or replace transactions_guard` (024 body + one change); drop `transactions_manual_shape`; update manual cash rows with null account to `account_id='cash'`; re-add `transactions_manual_shape` (016 text, cash branch per spec); add `transactions_cash_manual_only check (source = 'manual' or account_id is distinct from 'cash')`.
- Guard diff vs 024 (checked with `diff`): adds `if new.source = 'manual' and new.account_id is null and new.kind = 'cash_expense' then new.account_id := 'cash'; end if;` and replaces the `case ... then 'cash' else (select a.bank ...) end` with `(select a.bank from public.accounts a where a.id = new.account_id)`. Nothing else changed; `search_path = ''` and the revoke kept. 025 does not redefine the guard.
- `supabase/tests/live/026_check.sql` (new, 024_check format, ZZTEST data, year 2000, one transaction, ends with the deliberate `026 PASS` error + rollback). 27 assertions: cash account row; a pre-026 old-shape cash row moves to cash; zero manual cash rows without account / with wrong bank; owner insert cash with no account -> cash/cash, with 'cash' works, with a bank account fails (manual_shape), charge on cash fails, charge with no account fails (23502 bank not null), client-sent bank ignored; manual edit cash->bank charge->back to cash; `add_cash_shortcut` (token hash, ingest_token and flag set inside the transaction) row lands on cash; SMS update to cash fails (cash_manual_only), SMS move to another bank + back still works with the bank_values trail; statement insert on cash fails, on a bank works; SMS amount/date/currency/merchant still frozen; guard search_path/revoke.
- `supabase/tests/live/README.md`: one line listing 026_check.

Checks: `python3 -I supabase/tests/live/check_embed.py 026_check.sql 026_cash_account.sql` -> IDENTICAL. No local Postgres, so the SQL was NOT executed; task 261 must run 026_check.sql (before applying, embedded) and after.
rls_check.sql / views_check.sql: grepped; no assertion needs a cash row to have a null account (their cash fixtures insert without account_id, the guard now fills 'cash'; the "cash expense with account ZZTEST:0000 fails" case still fails). Not changed.

Apply order: 026 before 027 (027 adds accounts.label check/grants; the cash row has label null, which 027 allows).
Risk to live rows: the update rewrites account_id on every existing manual cash_expense row (bank stays 'cash'). The guard runs on each updated row: its future-date check would reject a manual row dated after today (Cairo); none should exist since the same check guards inserts. Not reversible by a down migration (to undo: set account_id null on those rows after dropping/redefining the shape). Clients that hide the account list may now show a 'cash' account (tasks 263/265 handle the web).
Not checked: the new constraint is validated against all existing rows at add time; any SMS/statement row already on an account named 'cash' would fail it (none expected; accounts ids are BANK:x).

- Fix applied (minor findings): 026 cash branch now uses `account_id is not distinct from 'cash'` (embedded copy in 026_check synced, check_embed IDENTICAL); 027_check guard also requires 026 live (`transactions_cash_manual_only`).
