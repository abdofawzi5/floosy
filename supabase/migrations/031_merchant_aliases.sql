-- 031: merchant aliases make a merge permanent across syncs (solves 024's two "Known limits").
-- NOT APPLIED by the task that wrote it (329). Task 333 applies it after review 332, with the owner's go-ahead.
--
-- What changes and why:
--   * New table merchant_aliases(id, merchant_id): id = a merged-away merchant id (it has no merchants row any
--     more, so no FK on id); merchant_id = the live kept merchant (FK to merchants, no on delete cascade:
--     merchants are deleted only by merge_merchants, which repoints aliases first, so a missed repoint fails
--     loudly). check (id <> merchant_id).
--   * merge_merchants(keep, merge): 029's body unchanged, plus three statements before the merchants delete:
--       1. the alias whose id is keep is deleted (keep is a live merchant the owner chose; an alias with its id
--          would divert its SMS). It runs first: an alias keep->X with X merged would otherwise become
--          keep->keep in step 2 and fail the check (review 332);
--       2. aliases that point at a merged id now point at keep (chains stay flat: A->B, then B into C, gives
--          A->C);
--       3. one alias per merged id -> keep (on conflict the alias is repointed: a re-created legacy merchant
--          merged again).
--     The result json is unchanged.
--   * ingest(p): 024's body unchanged, plus a mapping coalesce(alias.merchant_id, sent id):
--       - tx path: the merchants insert and the transactions insert use the mapped id, so a merged-away id is
--         never re-created and its new transaction lands on the kept merchant. Re-ingest of an existing tx id
--         stays "fill a missing fee only" (an old row is not moved; the merge already moved it).
--       - subscriptions path: the merchants insert and the subscriptions insert use the mapped id. After
--         mapping, two rows can share (merchant_id, currency, amount) (one detected on the old descriptor, one
--         on the new); one per key is kept: the newest last_charge, then the lowest id. Rows with a null or
--         empty merchant are all kept, stored with a null merchant (an empty id used to fail the FK).
--
-- Grants and why a client cannot write aliases: merchant_aliases has RLS on and no policies, and all
--   privileges are revoked from public, anon and authenticated, so the API (PostgREST) can neither read nor
--   write it. Only the two security-definer functions below touch it. merge_merchants keeps 029's security
--   (security definer, search_path = '', is_owner() first; revoke all from public, anon; execute to
--   authenticated). ingest() keeps 024's (token check first, security definer, search_path = public; revoke
--   from public, authenticated; execute to anon). Nothing else changes.
--
-- Known limits (not solved here):
--   * Merges done before 031 have no alias; their merged-away merchants may already have been re-created by a
--     sync (tasks 331/335 handle the live case).
--   * merchant_categories(token) does not return alias ids (only the Mac's detection label uses it).
--   * A manual transaction with a merged-away merchant id still fails the merchants FK (no change).
-- Manual steps: none.

create table public.merchant_aliases (
  id          text primary key,
  merchant_id text not null references public.merchants(id),
  check (id <> merchant_id)
);
alter table public.merchant_aliases enable row level security;
revoke all on table public.merchant_aliases from public, anon, authenticated;

-- ---------- merge_merchants: 029 body; aliases written before the merchants delete (031) ----------
create or replace function public.merge_merchants(keep text, merge text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  n_tx int; n_subs int; n_links int; n_drop int; n_del int;
  drop_ids bigint[]; win_ids bigint[];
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
  -- rn > 1 loses; win is the partition's first link.
  select array_agg(r.id), array_agg(r.win) into drop_ids, win_ids
  from (select x.id, row_number() over w as rn, first_value(x.id) over w as win
        from public.subscription_links x
        where x.merchant_id = keep or x.merchant_id = any(merge)
        window w as (partition by x.currency, x.amount
                     order by (x.merchant_id = keep) desc, x.updated_at desc, x.id)) r
  where r.rn > 1;

  -- 029: hand and Claude links follow the winner, source kept (auto rows: see the header).
  perform set_config('app.sub_relinking', 'on', true);
  update public.transactions t set subscription_link_id = d.win
  from unnest(drop_ids, win_ids) d(id, win)
  where t.subscription_link_id = d.id and t.subscription_link_source <> 'auto';
  perform set_config('app.sub_relinking', 'off', true);

  delete from public.subscription_links l where l.id = any(drop_ids);
  get diagnostics n_drop = row_count;

  update public.subscription_links l set merchant_id = keep where l.merchant_id = any(merge);
  get diagnostics n_links = row_count;

  -- 031: later SMS and subscriptions naming a merged id land on keep (see the header).
  -- Delete first: an alias keep>X with X merged would otherwise become keep>keep and fail the check.
  delete from public.merchant_aliases a where a.id = keep;
  update public.merchant_aliases a set merchant_id = keep where a.merchant_id = any(merge);
  insert into public.merchant_aliases (id, merchant_id)
    select x, keep from unnest(merge) x
  on conflict (id) do update set merchant_id = excluded.merchant_id;

  delete from public.merchants m where m.id = any(merge);
  get diagnostics n_del = row_count;

  perform set_config('app.merging', 'off', true);
  return jsonb_build_object('moved_tx', n_tx, 'moved_subs', n_subs, 'moved_links', n_links,
                            'dropped_links', n_drop, 'deleted', n_del);
end $$;
revoke all on function public.merge_merchants(text, text[]) from public, anon;
grant execute on function public.merge_merchants(text, text[]) to authenticated;

-- ---------- ingest: 024 body; merged-away merchant ids map to the kept merchant (031) ----------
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
      and public.transactions.source = 'sms';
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
