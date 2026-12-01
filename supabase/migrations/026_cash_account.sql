-- 026: Cash becomes a real account. Every hand-added cash expense moves onto it.
-- NOT APPLIED by the task that wrote it (258). Task 261 applies it, after review 260. Apply 026 before 027.
--
-- What changes and why:
--   * Until now a cash expense was "account_id null + bank 'cash'". The Accounts tab and the account filter
--     need Cash as a row like any card, so it becomes accounts row ('cash', bank 'cash', type 'cash', no label).
--   * Data: every manual cash_expense row with no account gets account_id 'cash'. bank stays 'cash' on those
--     rows (the guard derives it from accounts.bank, which is 'cash'). No other row changes.
--   * transactions_manual_shape (016): the cash branch now needs account_id = 'cash' instead of null, and
--     the other branch refuses the cash account. Every other part is 016's text unchanged.
--   * New check transactions_cash_manual_only: a non-manual row (SMS or statement) never uses the cash
--     account. It covers an SMS account edit (020) and a statement import (016).
--   * transactions_guard: 024's body. One change: a manual row with no account and kind 'cash_expense' gets
--     account_id 'cash' before bank is derived, and a manual or statement row's bank is then always
--     accounts.bank (the old "null account -> 'cash'" case is gone). So clients that still send no account
--     (the web before task 263, the MCP server, the iPhone Shortcut) keep working.
--
-- Not changed: add_cash_shortcut (017; it sends no account, the guard fills it in), ingest(), views, grants,
--   policies. No new grant to anyone. transactions_guard keeps its revoke.
-- Manual steps: none.

-- ---------- the cash account ----------
insert into public.accounts (id, bank, type, label) values ('cash', 'cash', 'cash', null) on conflict (id) do nothing;

-- ---------- guard: 024's body; a manual cash expense with no account lands on 'cash' ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  b jsonb;
  -- 024: set only inside merge_merchants (transaction-local); not reachable from the API.
  merging constant boolean := coalesce(current_setting('app.merging', true), '') = 'on';
begin
  -- 020: only this trigger writes bank_values; a client value is ignored.
  if tg_op = 'INSERT' then
    new.bank_values := '{}';
  else
    new.bank_values := old.bank_values;
  end if;

  if tg_op = 'UPDATE' and old.source = 'sms' then
    if (new.occurred_at, new.currency, new.amount, new.merchant_id, new.source,
        new.statement_ref, new.statement_batch)
       is distinct from
       (old.occurred_at, old.currency, old.amount,
        case when merging then new.merchant_id else old.merchant_id end, old.source,
        old.statement_ref, old.statement_batch) then
      raise exception 'SMS transactions: amount, date, currency and merchant are read-only';
    end if;
    b := old.bank_values;
    if new.kind is distinct from old.kind then
      if not b ? 'kind' then b := b || jsonb_build_object('kind', old.kind); end if;
      if new.kind = b->>'kind' then b := b - 'kind'; end if;
    end if;
    if new.description is distinct from old.description then
      if not b ? 'description' then b := b || jsonb_build_object('description', old.description); end if;
      if new.description is not distinct from b->>'description' then b := b - 'description'; end if;
    end if;
    if new.account_id is distinct from old.account_id then
      if not b ? 'account_id' then
        b := b || jsonb_build_object('account_id', old.account_id, 'bank', old.bank);
      end if;
      if new.account_id is not distinct from b->>'account_id' then
        new.bank := b->>'bank';
        b := b - 'account_id' - 'bank';
      elsif new.account_id is null then
        raise exception 'an SMS transaction can only move to another account';
      else
        -- A missing account gives null here; the FK and not-null then reject the row.
        new.bank := (select a.bank from public.accounts a where a.id = new.account_id);
      end if;
    else
      new.bank := old.bank;
    end if;
    if (new.fx_rate, new.fx_source) is distinct from (old.fx_rate, old.fx_source) then
      -- A first rate on a pending row is not an edit.
      if not b ? 'fx_rate' and old.fx_rate is not null then
        b := b || jsonb_build_object('fx_rate', old.fx_rate, 'fx_source', old.fx_source);
      end if;
      if b ? 'fx_rate' and new.fx_rate = (b->>'fx_rate')::numeric then
        new.fx_source := b->>'fx_source';
        b := b - 'fx_rate' - 'fx_source';
      end if;
    end if;
    new.bank_values := b;
    return new;
  end if;
  if tg_op = 'UPDATE' and old.source <> 'manual' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description, new.statement_ref, new.statement_batch)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        case when merging then new.merchant_id else old.merchant_id end,
        old.source, old.description, old.statement_ref, old.statement_batch) then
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
    -- 026: old clients send a cash expense with no account; it belongs to the cash account.
    if new.source = 'manual' and new.account_id is null and new.kind = 'cash_expense' then
      new.account_id := 'cash';
    end if;
    -- A missing account gives null here; the FK and not-null then reject the row.
    new.bank := (select a.bank from public.accounts a where a.id = new.account_id);
  end if;
  if tg_op = 'INSERT' and new.source = 'statement' then
    new.id := 'stmt:' || gen_random_uuid()::text;  -- 016: a column default cannot depend on source
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;

-- ---------- move the cash rows, then the shapes ----------
alter table public.transactions drop constraint transactions_manual_shape;
update public.transactions set account_id = 'cash'
  where source = 'manual' and account_id is null and kind = 'cash_expense';
alter table public.transactions add constraint transactions_manual_shape check (
  source <> 'manual' or (
    amount > 0
    and btrim(coalesce(description, '')) <> ''
    and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
    and currency ~ '^[A-Z]{3}$'
    and ((account_id is not distinct from 'cash' and bank = 'cash' and kind = 'cash_expense')
         or (account_id is not null and account_id <> 'cash' and kind <> 'cash_expense'))
    and (kind not in ('charge','refund','cash_expense') or category_override is not null)));

alter table public.transactions add constraint transactions_cash_manual_only
  check (source = 'manual' or account_id is distinct from 'cash');
