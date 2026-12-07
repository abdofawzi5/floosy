-- 034: a transaction can be marked reviewed; a reviewed transaction is locked (task 441).
-- NOT APPLIED by the task that wrote it (441). The main session applies it with Supabase MCP apply_migration.
--
-- What changes and why:
--   * transactions.reviewed boolean not null default false. No timestamp (YAGNI).
--   * Backfill: every row dated before 2026-12-07 (Africa/Cairo) gets reviewed = true. It runs with
--     transactions_guard and transactions_sub_link disabled, before the lock trigger exists, so only
--     `reviewed` changes (no guard or relink rewrite). FK triggers stay on (internal, not "user").
--   * Lock: trigger transactions_z_reviewed_lock (before update or delete). BEFORE triggers fire in name
--     order, so the "z" makes it run after transactions_guard and transactions_sub_link: it sees NEW as
--     those triggers left it and nothing rewrites NEW after the check. Rules:
--       - an old row that is not reviewed: no check (false -> true is allowed with other changes too);
--       - a reviewed row: every column but `reviewed` must stay the same. The compare is
--         to_jsonb(NEW) vs to_jsonb(OLD) without listing columns, minus the generated columns
--         amount_egp and sms_id (not computed yet in a BEFORE trigger). So true -> false is allowed only
--         when nothing else changes in the same statement;
--       - DELETE of a reviewed row raises: a manual delete, and delete_statement_batch (016), which then
--         fails as a whole when any row of the batch is reviewed (owner decision).
--     Exceptions, only from inside a security-definer function (current_user is then the function owner,
--     never anon or authenticated, so a client cannot reach them; app.* flags are not settable over the API):
--       - merge_merchants (app.merging on): merchant_id and the subscription link columns may change (the
--         merge moves the row and transactions_sub_link re-runs the rule; owner decision);
--       - subscription_links_relink (app.sub_relinking on) or the FK `on delete set null`: only the
--         subscription link columns may change. Deleting a link still clears it on reviewed rows (owner
--         decision); the merge's hand-link repoint uses the same flag;
--       - set_fx_rates (011, unchanged): a rate that is NULL may be filled (fx_rate, fx_source, and the
--         guard's bank_values bookkeeping). A row that already has a rate is never touched by it anyway
--         (owner decision: the sync may fill a missing rate on a reviewed row; nothing else changes).
--   * transaction_tags: trigger transaction_tags_reviewed_lock (before insert or delete) raises when the
--     parent transaction is reviewed. Every other per-row value is a column on transactions (category,
--     note, worth_it, rate, subscription link, kind/account/description/hidden, manual fields).
--   * Sync paths skip, never raise:
--       - ingest(): 031's body; re-ingest of an existing id (`do update set fee_egp`) also needs
--         `not transactions.reviewed`, so a reviewed row keeps a missing fee;
--       - subscription_links_relink: 028's body; the after-insert/update relink skips reviewed rows, and
--         the before-delete branch clears the link on a reviewed row (no rule re-run).
--   * Error (reaches the web and the MCP server verbatim): SQLSTATE P0001,
--       message 'transaction is reviewed: mark it not reviewed first', hint 'transaction_reviewed'.
--   * Grants: update (reviewed) on transactions to authenticated. Nothing for anon. RLS policies unchanged.
--   * v_transactions: 032's body, reviewed appended as the last column; security_invoker kept.
--
-- Not changed: transactions_guard, transactions_sub_link, sub_link_rule, set_fx_rates, delete_statement_batch,
--   merge_merchants, policies. Merchant-level changes (merchant category, rules, category/range/account tags)
--   still change how a reviewed row is shown; they are not row edits.
-- Known limit: a reviewed foreign row whose rate the sync cannot fill stays pending (out of totals) until the
--   owner unmarks it and sets a rate.
-- Manual steps: none.

alter table public.transactions add column reviewed boolean not null default false;

-- ---------- backfill: only `reviewed` changes ----------
alter table public.transactions disable trigger transactions_guard;
alter table public.transactions disable trigger transactions_sub_link;
update public.transactions set reviewed = true
  where (occurred_at at time zone 'Africa/Cairo')::date < date '2026-12-07';
alter table public.transactions enable trigger transactions_guard;
alter table public.transactions enable trigger transactions_sub_link;

-- ---------- the lock ----------
create function public.transactions_reviewed_lock() returns trigger
language plpgsql set search_path = '' as $$
declare
  diff text[];
  -- Not security definer on purpose: current_user is anon/authenticated for a client and the owner of a
  -- security-definer function (ingest, set_fx_rates, merge_merchants, the relink trigger) inside one.
  sys constant boolean := current_user not in ('anon', 'authenticated');
begin
  if tg_op = 'DELETE' then
    if old.reviewed then
      raise exception 'transaction is reviewed: mark it not reviewed first' using hint = 'transaction_reviewed';
    end if;
    return old;
  end if;
  if not old.reviewed then
    return new;
  end if;
  select coalesce(array_agg(n.key), '{}') into diff
  from jsonb_each(to_jsonb(new) - 'reviewed' - 'amount_egp' - 'sms_id') n
  where n.value is distinct from to_jsonb(old) -> n.key;
  if diff = '{}'
     or (sys and coalesce(current_setting('app.merging', true), '') = 'on'
         and diff <@ array['merchant_id', 'subscription_link_id', 'subscription_link_source'])
     or (sys and (coalesce(current_setting('app.sub_relinking', true), '') = 'on' or new.subscription_link_id is null)
         and diff <@ array['subscription_link_id', 'subscription_link_source'])
     or (sys and old.fx_rate is null and diff <@ array['fx_rate', 'fx_source', 'bank_values']) then
    return new;
  end if;
  raise exception 'transaction is reviewed: mark it not reviewed first' using hint = 'transaction_reviewed';
end $$;
revoke all on function public.transactions_reviewed_lock() from public, anon, authenticated;
create trigger transactions_z_reviewed_lock before update or delete on public.transactions
  for each row execute function public.transactions_reviewed_lock();

create function public.transaction_tags_reviewed_lock() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.transactions t
             where t.id = case when tg_op = 'DELETE' then old.transaction_id else new.transaction_id end
               and t.reviewed) then
    raise exception 'transaction is reviewed: mark it not reviewed first' using hint = 'transaction_reviewed';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.transaction_tags_reviewed_lock() from public, anon, authenticated;
create trigger transaction_tags_reviewed_lock before insert or delete on public.transaction_tags
  for each row execute function public.transaction_tags_reviewed_lock();

grant update (reviewed) on public.transactions to authenticated;

-- ---------- subscription_links_relink: 028's body; reviewed rows are not relinked, a deleted link is cleared ----------
create or replace function public.subscription_links_relink() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ms text[];
begin
  perform set_config('app.sub_relinking', 'on', true);
  if tg_when = 'BEFORE' then  -- delete (D9)
    update public.transactions t
       set subscription_link_source = 'auto',
           subscription_link_id = case when t.merchant_id is distinct from old.merchant_id and not t.reviewed  -- 034
                                       then public.sub_link_rule(t.merchant_id, t.kind) end
     where t.subscription_link_id = old.id;
  else
    ms := array_remove(array[case when tg_op <> 'INSERT' then old.merchant_id end,
                             case when tg_op <> 'DELETE' then new.merchant_id end], null);
    update public.transactions t set subscription_link_id = r.link
      from (select x.id, public.sub_link_rule(x.merchant_id, x.kind) as link from public.transactions x
            where x.merchant_id = any(ms) and x.subscription_link_source = 'auto'
              and not x.reviewed) r  -- 034
     where t.id = r.id and t.subscription_link_id is distinct from r.link;
  end if;
  perform set_config('app.sub_relinking', 'off', true);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.subscription_links_relink() from public, anon, authenticated;

-- ---------- ingest: 031 body; re-ingest skips a reviewed row (034) ----------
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
  -- 031: a merged-away id maps to its kept merchant, so it is never re-created.
  insert into merchants (id, display_name)
    select distinct y.mid,
           case when char_length(y.mid) <= 80 and y.mid = btrim(y.mid) and y.mid !~ '[[:cntrl:]]'
                then y.mid end
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
    left join public.merchant_aliases a on a.id = x->>'merchant_id'
    cross join lateral (select coalesce(a.merchant_id, x->>'merchant_id') as mid) y
    where coalesce(y.mid,'') <> ''
  on conflict (id) do nothing;
  get diagnostics n_m = row_count;

  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, fee_egp)
    select x->>'tx_id', (x->>'datetime')::timestamptz, x->>'bank', x->>'account_id', x->>'kind',
           x->>'currency', (x->>'amount')::numeric, nullif(coalesce(a.merchant_id, x->>'merchant_id'),''),
           nullif(x->>'fee_egp','')::numeric
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
    left join public.merchant_aliases a on a.id = x->>'merchant_id'
  -- 018: re-ingest fills a missing fee only; nothing else on the row changes (see header).
  on conflict (id) do update set fee_egp = excluded.fee_egp
    where public.transactions.fee_egp is null and excluded.fee_egp is not null
      and public.transactions.source = 'sms'
      and not public.transactions.reviewed;  -- 034: a reviewed row is locked
  get diagnostics n_tx = row_count;

  if p ? 'subscriptions' then
    -- 024: a merged-away merchant can still be in the Mac's subscriptions; re-create it (empty) so the
    -- FK holds. Same insert as the tx path above.
    -- 031: a merged-away id with an alias maps to its kept merchant first, so it is not re-created.
    insert into merchants (id, display_name)
      select distinct y.mid,
             case when char_length(y.mid) <= 80 and y.mid = btrim(y.mid) and y.mid !~ '[[:cntrl:]]'
                  then y.mid end
      from jsonb_array_elements(p->'subscriptions') x
      left join public.merchant_aliases a on a.id = x->>'merchant_id'
      cross join lateral (select coalesce(a.merchant_id, x->>'merchant_id') as mid) y
      where coalesce(y.mid,'') <> ''
    on conflict (id) do nothing;
    delete from subscriptions where true;
    -- 031: after mapping, one row per (merchant_id, currency, amount): newest last_charge, then lowest id.
    -- Rows with a null or empty merchant are all kept, with a null merchant ("" would fail the FK; review 332).
    with m as (
      select x, nullif(coalesce(a.merchant_id, x->>'merchant_id'), '') as mid
      from jsonb_array_elements(p->'subscriptions') x
      left join public.merchant_aliases a on a.id = nullif(x->>'merchant_id', '')
    ), s as (
      (select distinct on (m.mid, m.x->>'currency', (m.x->>'amount')::numeric) m.x, m.mid
       from m where coalesce(m.mid,'') <> ''
       order by m.mid, m.x->>'currency', (m.x->>'amount')::numeric,
                (m.x->>'last_charge')::date desc nulls last, m.x->>'id')
      union all
      select m.x, m.mid from m where coalesce(m.mid,'') = ''
    )
    insert into subscriptions (id, merchant_id, cycle, per_cycle, currency, amount, monthly_cost, account_id,
                               first_charge, last_charge, next_renewal, status, charges, previous_price)
      select x->>'id', mid, x->>'cycle', (x->>'per_cycle')::int, x->>'currency', (x->>'amount')::numeric,
             (x->>'monthly_cost')::numeric, x->>'account_id', (x->>'first_charge')::date, (x->>'last_charge')::date,
             nullif(x->>'next_renewal','')::date, x->>'status', (x->>'charges')::int, nullif(x->>'previous_price','')::numeric
      from s;
  end if;

  return jsonb_build_object('sms_added', n_sms, 'tx_added', n_tx, 'merchants_added', n_m);
end $$;
revoke all on function ingest(jsonb) from public, authenticated;
grant execute on function ingest(jsonb) to anon;

-- ---------- v_transactions: 032 body, plus reviewed ----------
create or replace view public.v_transactions with (security_invoker = true) as
select t.id, t.occurred_at, t.bank, t.account_id, t.kind, t.currency, t.amount, t.merchant_id,
       t.category_override, t.note, t.source, t.description, t.fx_rate, t.fx_source, t.amount_egp,
       t.sms_id,
       c.category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. Non-spending rows are 0; a pending foreign row gives null.
       case when t.kind = 'refund' then -t.amount_egp
            when sp.is_spend then t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending,  -- spending and flow rows
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added, category, range and account
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- category, range and account, minus hand-added
       t.worth_it,                                                -- 013: null = not rated
       (t.source = 'sms' and t.bank_values <> '{}'::jsonb) as edited,  -- 020: kind, account, rate or description
       t.bank_values,                                             -- 020: the bank's first values
       t.subscription_link_id,                                    -- 030 (028): null = not a subscription
       t.subscription_link_source,                                -- 030 (028): auto, manual or claude
       sp.is_spend,                                               -- 032: counts in spend_amount
       t.reviewed                                                 -- 034: locked until unmarked
from public.transactions t
left join public.merchants m on m.id = t.merchant_id
left join public.subscription_links sl on sl.id = t.subscription_link_id  -- 030: by the stored id
cross join lateral (
  select coalesce(t.category_override,
                  case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                              when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                              when 'card_payment' then 'card_repayment' end,
                  sl.category_id,  -- 030 (D2)
                  m.category_id, 'uncategorised') as category_id) c
cross join lateral (
  -- 032: the one place the rule lives. coalesce keeps it a plain true/false.
  select t.kind in ('charge','refund','cash_expense')
         or (t.kind = 'xfer_out'
             and (coalesce(t.category_override, 'transfer_out') <> 'transfer_out'
                  or exists (select 1 from public.transaction_tags h where h.transaction_id = t.id))) as is_spend) sp
cross join lateral (
  select array_agg(distinct x.tag_id order by x.tag_id) as tag_ids,
         array_agg(distinct x.tag_id order by x.tag_id) filter (where not x.hand) as inherited_tag_ids
  from (
    select tt.tag_id, true as hand from public.transaction_tags tt where tt.transaction_id = t.id
    union all
    select ct.tag_id, false from public.category_tags ct
    where ct.category_id = c.category_id
      and (ct.since is null or (t.occurred_at at time zone 'Africa/Cairo')::date >= ct.since)
      and (ct.until is null or (t.occurred_at at time zone 'Africa/Cairo')::date <  ct.until)
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = ct.tag_id)
    union all
    select r.tag_id, false from public.tag_ranges r
    where (t.occurred_at at time zone 'Africa/Cairo')::date between r.since and r.until  -- 015, inclusive
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = r.tag_id)
    union all
    select ag.tag_id, false from public.account_tags ag  -- 027
    where ag.account_id = t.account_id
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = ag.tag_id)
  ) x) g
where not t.hidden;  -- 020
grant select on public.v_transactions to authenticated;
