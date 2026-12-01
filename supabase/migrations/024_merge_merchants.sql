-- 024: Merchants tab data (v_merchants) and a permanent merchant merge (merge_merchants).
-- NOT APPLIED by the task that wrote it (245). Task 247 applies it, after review 246, with the owner's go-ahead.
--
-- What changes and why:
--   * v_merchants: one row per merchant, including merchants with no visible transaction (left join):
--     id, display_name, category_id, category_source, app_domain, logo_data, tx_count (visible rows in
--     v_transactions, so hidden rows are out), spent_egp (sum(spend_amount), 0 when none; a pending
--     foreign row adds nothing), last_seen (Cairo date of the newest visible row, null when none).
--     security_invoker, so merchants' and transactions' owner RLS (003) applies to the caller.
--   * merge_merchants(keep, merge): moves everything from the merchants in merge onto keep, then deletes
--     them. One call = one transaction; any error rolls all of it back. Validation, in order (any failure
--     raises before anything changes): is_owner(); keep not null and exists; merge has 1..50 elements,
--     one dimension, no nulls, no duplicates, not keep; every merge id exists. Then it locks the kept and
--     merged merchants rows (for update) and, with app.merging = 'on':
--       1. transactions.merchant_id -> keep (SMS, manual and statement rows; hidden rows too);
--       2. subscriptions.merchant_id -> keep;
--       3. subscription_links: per (currency, amount) the kept merchant's link wins; with none, the merged
--          link with the newest updated_at wins, then the lowest id. Losers are deleted, the rest move to
--          keep (subscription_links_match stays unique; 021's touch trigger bumps updated_at on the moved);
--       4. the merged merchants rows are deleted;
--       5. app.merging -> 'off'.
--     The kept merchant's own fields (name, category, domain, logo) are not changed; nothing is copied.
--     rules have no FK to merchants (they match on the descriptor text) and are not changed.
--     Returns {"moved_tx", "moved_subs", "moved_links", "dropped_links", "deleted"} (row counts).
--     Every other reference to merchants.id was checked: transactions, subscriptions, subscription_links.
--   * transactions_guard: 020's body (021..023 do not redefine it). One change: while app.merging is 'on',
--     merchant_id may change on an SMS row and on a statement row (both freeze it otherwise; statement rows
--     can carry a merchant (016), so a merge must move them too). Every other frozen column stays frozen.
--     Why a client cannot set app.merging: the API (PostgREST) exposes only functions in public, not
--     pg_catalog.set_config, and no public function sets this flag except merge_merchants, which turns it
--     off before it returns. The flag is transaction-local (set_config(..., true)) and every API request is
--     its own transaction. Same reasoning as app.reapplying (001).
--   * ingest(): 018's body (019..023 do not redefine it). One change, in the subscriptions branch only:
--     before the delete/insert it inserts the subscriptions' merchant ids into merchants (on conflict do
--     nothing, display_name as in the tx path). Without it, a merged-away id sent by the Mac (subscriptions
--     come in their own ingest() call with no tx) breaks the subscriptions FK and the whole sync rolls back
--     on every run (review 246, M1). Signature, security definer, search_path, revoke and grant unchanged.
--
-- Grants: v_merchants select to authenticated only. merge_merchants: revoke all from public, anon; execute
--   to authenticated (is_owner() then refuses every non-owner). security definer with search_path = ''
--   (it bypasses RLS as the table owner, so the owner check is its first statement; every name is
--   schema-qualified). transactions_guard keeps its revoke. ingest() keeps 018's (anon only, the sync token).
--   Nothing else to anon.
--
-- Known limits (not solved here):
--   * A later SMS with a merged-away descriptor makes ingest() re-create the old merchant (insert ... on
--     conflict do nothing), and that SMS's transaction lands on the old id again.
--   * The Mac sync builds subscriptions from all local SMS, so they still name a merged-away merchant. On the
--     next sync ingest() re-creates that merchant (empty, no owner fields) and the subscriptions land on it
--     again; the sync does not fail (see the ingest() change below).
--   * merchant_categories() and the token RPCs are not changed.
-- Manual steps: none.

-- ---------- guard: 020's body; app.merging lets merchant_id move on SMS and statement rows ----------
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

-- ---------- v_merchants: one row per merchant, with visible totals ----------
create view public.v_merchants with (security_invoker = true) as
select m.id, m.display_name, m.category_id, m.category_source, m.app_domain, m.logo_data,
       count(t.id) as tx_count,
       coalesce(sum(t.spend_amount), 0) as spent_egp,
       (max(t.occurred_at) at time zone 'Africa/Cairo')::date as last_seen
from public.merchants m
left join public.v_transactions t on t.merchant_id = m.id
group by m.id;
revoke all on public.v_merchants from public, anon;
grant select on public.v_merchants to authenticated;

-- ---------- merge_merchants: permanent merge of 1..50 merchants into one ----------
create function public.merge_merchants(keep text, merge text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  n_tx int; n_subs int; n_links int; n_drop int; n_del int;
begin
  if not coalesce(public.is_owner(), false) then
    raise exception 'merge_merchants: owner only' using errcode = '42501';
  end if;
  if keep is null or not exists (select 1 from public.merchants m where m.id = keep) then
    raise exception 'merge_merchants: the merchant to keep does not exist';
  end if;
  -- An empty array has no dimensions, so array_ndims is null for it.
  if merge is null or array_ndims(merge) is distinct from 1 or cardinality(merge) > 50 then
    raise exception 'merge_merchants: merge 1 to 50 merchants';
  end if;
  if exists (select 1 from unnest(merge) x where x is null) then
    raise exception 'merge_merchants: a merchant id is null';
  end if;
  if (select count(distinct x) from unnest(merge) x) <> cardinality(merge) then
    raise exception 'merge_merchants: a merchant id is repeated';
  end if;
  if keep = any(merge) then
    raise exception 'merge_merchants: the kept merchant is in the merge list';
  end if;
  if (select count(*) from public.merchants m where m.id = any(merge)) <> cardinality(merge) then
    raise exception 'merge_merchants: a merchant to merge does not exist';
  end if;

  perform 1 from public.merchants m where m.id = keep or m.id = any(merge) for update;
  perform set_config('app.merging', 'on', true);

  update public.transactions t set merchant_id = keep where t.merchant_id = any(merge);
  get diagnostics n_tx = row_count;

  update public.subscriptions s set merchant_id = keep where s.merchant_id = any(merge);
  get diagnostics n_subs = row_count;

  -- Per (currency, amount): the kept link first, then the newest merged link, then the lowest id.
  delete from public.subscription_links l
  using (select x.id, row_number() over (partition by x.currency, x.amount
                                         order by (x.merchant_id = keep) desc, x.updated_at desc, x.id) as rn
         from public.subscription_links x
         where x.merchant_id = keep or x.merchant_id = any(merge)) r
  where l.id = r.id and r.rn > 1;
  get diagnostics n_drop = row_count;

  update public.subscription_links l set merchant_id = keep where l.merchant_id = any(merge);
  get diagnostics n_links = row_count;

  delete from public.merchants m where m.id = any(merge);
  get diagnostics n_del = row_count;

  perform set_config('app.merging', 'off', true);
  return jsonb_build_object('moved_tx', n_tx, 'moved_subs', n_subs, 'moved_links', n_links,
                            'dropped_links', n_drop, 'deleted', n_del);
end $$;
revoke all on function public.merge_merchants(text, text[]) from public, anon;
grant execute on function public.merge_merchants(text, text[]) to authenticated;

-- ---------- ingest: 018 body; subscriptions' merchants are created first (024) ----------
create or replace function ingest(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_sms int; n_tx int; n_m int;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select value from private.config where key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if p ? 'seed' and not exists (select 1 from categories) then
    insert into categories (id, name, type)
      select x->>0, x->>1, x->>2 from jsonb_array_elements(p->'seed'->'categories') x;
    insert into rules (priority, pattern, category_id, note)
      select (x->>0)::int, x->>1, x->>2, x->>3 from jsonb_array_elements(p->'seed'->'rules') x;
  end if;

  insert into accounts (id, bank, type)
    select x->>'account_id', x->>'bank', x->>'type' from jsonb_array_elements(coalesce(p->'accounts','[]')) x
  on conflict (id) do nothing;

  insert into raw_sms (id, received_at, sender, body, parsed)
    select x->>'sms_id', (x->>'datetime')::timestamptz, x->>'sender', x->>'text', (x->>'parsed')::boolean
    from jsonb_array_elements(coalesce(p->'sms','[]')) x
  on conflict (id) do nothing;
  get diagnostics n_sms = row_count;

  -- 011: display_name = the id only when it passes merchants_display_name_check (010); else null.
  insert into merchants (id, display_name)
    select distinct y.mid,
           case when char_length(y.mid) <= 80 and y.mid = btrim(y.mid) and y.mid !~ '[[:cntrl:]]'
                then y.mid end
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
    cross join lateral (select x->>'merchant_id' as mid) y
    where coalesce(y.mid,'') <> ''
  on conflict (id) do nothing;
  get diagnostics n_m = row_count;

  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, fee_egp)
    select x->>'tx_id', (x->>'datetime')::timestamptz, x->>'bank', x->>'account_id', x->>'kind',
           x->>'currency', (x->>'amount')::numeric, nullif(x->>'merchant_id',''),
           nullif(x->>'fee_egp','')::numeric
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
  -- 018: re-ingest fills a missing fee only; nothing else on the row changes (see header).
  on conflict (id) do update set fee_egp = excluded.fee_egp
    where public.transactions.fee_egp is null and excluded.fee_egp is not null
      and public.transactions.source = 'sms';
  get diagnostics n_tx = row_count;

  if p ? 'subscriptions' then
    -- 024: a merged-away merchant can still be in the Mac's subscriptions; re-create it (empty) so the
    -- FK holds. Same insert as the tx path above.
    insert into merchants (id, display_name)
      select distinct y.mid,
             case when char_length(y.mid) <= 80 and y.mid = btrim(y.mid) and y.mid !~ '[[:cntrl:]]'
                  then y.mid end
      from jsonb_array_elements(p->'subscriptions') x
      cross join lateral (select x->>'merchant_id' as mid) y
      where coalesce(y.mid,'') <> ''
    on conflict (id) do nothing;
    delete from subscriptions where true;
    insert into subscriptions (id, merchant_id, cycle, per_cycle, currency, amount, monthly_cost, account_id,
                               first_charge, last_charge, next_renewal, status, charges, previous_price)
      select x->>'id', x->>'merchant_id', x->>'cycle', (x->>'per_cycle')::int, x->>'currency', (x->>'amount')::numeric,
             (x->>'monthly_cost')::numeric, x->>'account_id', (x->>'first_charge')::date, (x->>'last_charge')::date,
             nullif(x->>'next_renewal','')::date, x->>'status', (x->>'charges')::int, nullif(x->>'previous_price','')::numeric
      from jsonb_array_elements(p->'subscriptions') x;
  end if;

  return jsonb_build_object('sms_added', n_sms, 'tx_added', n_tx, 'merchants_added', n_m);
end $$;
revoke all on function ingest(jsonb) from public, authenticated;
grant execute on function ingest(jsonb) to anon;
