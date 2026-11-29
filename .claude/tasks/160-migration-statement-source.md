# 160 — Migration 016: statement as a transaction source

- **Role:** executor
- **Complexity:** complex   → model: opus (constraints, guard, policies on bank data: opus)
- **Status:** done (not applied; task 164 applies)
- **Depends on:** 114 (013 redefines transactions_guard), 083
- **Can run in parallel with:** 161, 120–159 (new file only)

## Goal
Write `supabase/migrations/016_statement_source.sql`: allow `source = 'statement'` for rows imported from a bank statement by the owner through the MCP server. ingest() unchanged.

## Context (read only these)
- supabase/migrations/004_cash_usd.sql, 011 (from 083), 013 (114): source check, shape constraints, guard, policies, grants, sms_id
- supabase/migrations/008 (ingest; confirm untouched)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] Source check becomes ('sms','manual','statement'); statement rows: account_id not null, bank = account's bank, kind in the SMS kinds (never `cash_expense`, never `declined`), amount > 0, a `statement_ref text` unique (bank + reference/line hash) so re-import is idempotent.
- [ ] Owner insert policy for statement rows only (source = 'statement', date not in the future); id default `'stmt:' || gen_random_uuid()`.
- [ ] Guard: statement rows read-only like SMS rows except category, note, rate and worth_it; owner may delete a statement row (mistaken import) — or not, per the header's stated choice.
- [ ] Views: statement rows counted like SMS rows in spending views; v_review keeps counting SMS rows only (state why); sms_id stays null for them.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- MCP tools, skill.

## Result
- Wrote `supabase/migrations/016_statement_source.sql` only (001-015 untouched; ingest() not changed).
- Source check now ('sms','manual','statement'). New columns `statement_ref text` (unique constraint `transactions_statement_ref_key`; must start with the row's bank + ':', <= 200 chars, no control chars) and `statement_batch uuid` (one id per import). Both required for statement rows, null otherwise (`transactions_statement_shape`). Statement shape: account not null, amount > 0, 3-letter currency, kind in charge/refund/atm/xfer_out/xfer_in/salary/card_payment.
- `transactions_manual_shape` redefined: guard `source = 'sms' or` became `source <> 'manual' or` (else statement rows would fail it); body otherwise 011's.
- Guard diff vs 013 (stated in header): statement_ref/statement_batch frozen; bank-from-account and future-date check also for statement; trigger sets id 'stmt:' || gen_random_uuid() on statement insert (a column default cannot depend on source).
- Policy `owner_insert_statement`; column grant insert (statement_ref, statement_batch). No delete policy for statement rows: undo is `delete_statement_batch(batch uuid)` (security definer, owner-only, fails closed, authenticated only, not anon), per the owner decision (batch only, no single-row delete).
- Views not changed: statement rows count by kind like SMS rows; v_review stays SMS-only (example_sms looks up raw_sms by max(t.id)); sms_id null for them (004 generated column).
- Idempotent re-import for task 165: insert with on_conflict=statement_ref, ignore duplicates. MCP sends statement_ref as '<bank>:<hash>' and its own batch uuid.
- Checked: SQL text review against 004/011/013/015, grep for anon grants (none). Not executed: no local Postgres. Task 162 should live-test the behaviour list at the end of the file.
- Note for 153 (018): the statement kind list in `transactions_statement_shape` must gain 'fee' if fees may come from statements.

## Decided with the user (2026-11-29)
- Statement match window: ±3 days (same account, currency, amount). Each import is one batch with an id; a mistaken import can be undone as a whole batch (owner-only delete of statement rows by batch id). Single statement rows are not deletable one by one.
