-- 016: bank-statement rows as a third transaction source ('statement').
-- NOT APPLIED by the task that wrote it (160). Task 164 applies it, after 013-015.
-- Migration 018 (task 153) later redefines the transactions constraints on top of these.
--
-- What changes and why:
--   * The owner imports rows from a bank statement through the MCP server (signed in as the owner,
--     so RLS and column grants apply). These are lines the SMS feed missed; they count like SMS rows.
--   * transactions.source check becomes ('sms','manual','statement') (004's inline check,
--     transactions_source_check, is dropped and re-added).
--   * New columns, null for SMS and manual rows, required for statement rows:
--       - statement_ref text unique: '<bank>:<reference or line hash>', e.g. 'CIB:3f9a0c'
--         (made-up). It must start with the row's own bank and ':', so the same reference at two
--         banks cannot collide. Re-importing the same statement hits the unique constraint, so an
--         insert with on_conflict=statement_ref and ignore-duplicates is a no-op (idempotent).
--       - statement_batch uuid: one id per import, sent by the MCP server. Used to undo an import.
--   * Statement-row shape (transactions_statement_shape): account_id not null, amount > 0,
--     currency a 3-letter code, kind in the SMS kinds except declined
--     (charge, refund, atm, xfer_out, xfer_in, salary, card_payment). cash_expense is already
--     refused for every non-manual row by 004's transactions_cash_expense_manual.
--     description is optional (column check <= 200 chars, 004). merchant_id is optional (FK).
--     category_override is optional: with none, the merchant's category or 'uncategorised' is used,
--     as for SMS rows.
--   * transactions_manual_shape (011) is redefined: its guard "source = 'sms' or (...)" becomes
--     "source <> 'manual' or (...)", so it keeps applying to manual rows only. Body otherwise 011's.
--   * Bank: the trigger sets bank from accounts.bank for statement rows on insert (as for manual
--     rows), so a client cannot pick a bank that does not match the account.
--   * Id: a column default cannot depend on source, so the trigger sets id = 'stmt:' ||
--     gen_random_uuid() on every statement insert (the client has no grant on id). SMS ids are
--     message GUIDs and manual ids start 'manual:', so none collide.
--   * sms_id (004, generated: id only when source = 'sms') stays null for statement rows. No change.
--   * Insert: new policy owner_insert_statement (owner, source 'statement', Cairo date not in the
--     future, fx_source null or 'manual'). The trigger also refuses a future date.
--     Column grant: insert (statement_ref, statement_batch). No update grant on either.
--   * Updates: statement rows are read-only except category, note, rate and worth_it. 013's guard
--     already freezes every non-manual row; statement_ref and statement_batch are added to the
--     frozen list (for every non-manual row).
--   * Delete: decided with the owner (2026-11-29): a mistaken import is undone as a whole batch only.
--     There is no delete policy for statement rows (004's owner_delete_manual stays manual-only), so
--     a single statement row cannot be deleted. delete_statement_batch(batch uuid) deletes every
--     statement row of one batch; security definer, owner-only (fails closed: is_owner() false or
--     null raises), executable by authenticated only, never anon. Their transaction_tags rows go
--     with them (005: on delete cascade).
--   * Rates: statement rows are rated like SMS rows. pending_fx_dates and set_fx_rates (011) skip
--     manual non-USD rows only, so a foreign statement row gets the API rate. No change.
--   * Views (checked, not changed): v_transactions (015) has no source filter and lists its columns
--     by name, so statement rows show and count by kind exactly like SMS rows in v_transactions,
--     v_spending, v_monthly_summary, v_monthly_totals, v_month_rates and v_monthly_regret; the new
--     columns are not added to it. v_review (011) keeps counting source = 'sms' rows only: it is the
--     queue of merchants seen in the SMS feed, and its example_sms is looked up in raw_sms by
--     max(t.id); a 'stmt:...' id has no raw_sms row (and sorts after GUIDs), so it would blank it.
--   * Nothing is granted to anon. ingest() is not changed (008 token check, 011 body); it never sends
--     source, so its rows stay 'sms' and the new columns stay null.
--
-- transactions_guard diff vs 013 (its latest definition):
--   1. statement_ref, statement_batch added to the frozen column tuple of the non-manual branch.
--   2. "if new.source = 'manual'" becomes "if new.source in ('manual','statement')" (future-date
--      check and bank from account); the future-date message names the source.
--   3. New: on INSERT of a statement row, new.id := 'stmt:' || gen_random_uuid().
--   Trigger, security (invoker), search_path and revoke are unchanged.
--
-- Manual steps: none.

-- ---------- source + statement columns ----------
alter table public.transactions drop constraint transactions_source_check;
alter table public.transactions add constraint transactions_source_check
  check (source in ('sms','manual','statement'));

alter table public.transactions
  add column statement_ref   text,
  add column statement_batch uuid,
  add constraint transactions_statement_ref_key unique (statement_ref);

-- ---------- shapes ----------
alter table public.transactions drop constraint transactions_manual_shape;
alter table public.transactions add constraint transactions_manual_shape check (
  source <> 'manual' or (
    amount > 0
    and btrim(coalesce(description, '')) <> ''
    and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
    and currency ~ '^[A-Z]{3}$'
    and ((bank = 'cash' and account_id is null and kind = 'cash_expense')
         or (account_id is not null and kind <> 'cash_expense'))
    and (kind not in ('charge','refund','cash_expense') or category_override is not null)));

alter table public.transactions add constraint transactions_statement_shape check (
  case when source = 'statement' then
    account_id is not null
    and amount > 0
    and currency ~ '^[A-Z]{3}$'
    and kind in ('charge','refund','atm','xfer_out','xfer_in','salary','card_payment')
    and statement_batch is not null
    and statement_ref is not null
    and char_length(statement_ref) between char_length(bank) + 2 and 200
    and left(statement_ref, char_length(bank) + 1) = bank || ':'
    and statement_ref !~ '[[:cntrl:]]'
  else statement_ref is null and statement_batch is null end);

-- ---------- guard: 013's body; statement rows get bank, id and date check; refs frozen ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.source <> 'manual' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description, new.statement_ref, new.statement_batch)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        old.merchant_id, old.source, old.description, old.statement_ref, old.statement_batch) then
      raise exception 'bank transactions are read-only except category, note, rate and worth it';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.source is distinct from old.source then
    raise exception 'source is read-only';
  end if;
  if new.source in ('manual','statement') then
    if (new.occurred_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
      raise exception 'a % transaction cannot be dated in the future', new.source;
    end if;
    -- A missing account gives null here; the FK and not-null then reject the row.
    new.bank := case when new.account_id is null and new.source = 'manual' then 'cash'
                     else (select a.bank from public.accounts a where a.id = new.account_id) end;
  end if;
  if tg_op = 'INSERT' and new.source = 'statement' then
    new.id := 'stmt:' || gen_random_uuid()::text;  -- 016: a column default cannot depend on source
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;

-- ---------- grants (on top of 003, 004, 011, 013; still none on id, no update on the new columns) ----------
grant insert (statement_ref, statement_batch) on public.transactions to authenticated;

-- ---------- insert policy for statement rows (011's owner_insert_manual is kept) ----------
create policy owner_insert_statement on public.transactions for insert to authenticated
  with check ((select public.is_owner())
              and source = 'statement'
              and (occurred_at at time zone 'Africa/Cairo')::date <= (now() at time zone 'Africa/Cairo')::date
              and (fx_source is null or fx_source = 'manual'));

-- ---------- undo one import: whole batch only ----------
create or replace function public.delete_statement_batch(batch uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not coalesce((select public.is_owner()), false) then
    raise exception 'not allowed';
  end if;
  if batch is null then
    raise exception 'batch is required';
  end if;
  delete from public.transactions t where t.source = 'statement' and t.statement_batch = batch;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.delete_statement_batch(uuid) from public, anon;
grant execute on function public.delete_statement_batch(uuid) to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select pg_get_constraintdef(oid) like '%statement%' from pg_constraint
--    where conname = 'transactions_source_check';
--   select not has_function_privilege('anon', 'public.delete_statement_batch(uuid)', 'execute');
--   select not exists (select 1 from information_schema.role_column_grants
--                      where grantee = 'anon' and table_name = 'transactions');
--   select (select attname from pg_attribute where attrelid = 'public.v_transactions'::regclass
--           and attnum > 0 order by attnum desc limit 1) = 'worth_it';  -- view unchanged
-- Made-up behaviour checks (task 162 writes the live tests):
--   insert a statement charge on account 'CIB:main' with statement_ref 'CIB:abc123' -> id 'stmt:...',
--   bank 'CIB', sms_id null; the same insert again with on conflict (statement_ref) do nothing -> 0 rows;
--   statement_ref 'HSBC:abc123' on a CIB account -> transactions_statement_shape fails;
--   kind 'declined' or 'cash_expense' -> rejected; update amount -> 'bank transactions are read-only';
--   delete by id as owner -> 0 rows (no policy); delete_statement_batch(<batch>) -> the batch's count.
