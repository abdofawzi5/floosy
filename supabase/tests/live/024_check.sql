-- Live check for migration 024 (v_merchants, merge_merchants, transactions_guard app.merging), task 245.
-- Needs 001..023 live (guard below). 024 is embedded verbatim and skipped when already live
-- (merge_merchants exists); check_embed.py proves it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 024_check.sql 024_merge_merchants.sql
-- ONE transaction, never commits: the first failed assertion raises '024 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '024 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and names, example.com domains, year 2000. Real rows are never read, printed
-- or changed (every query filters on ZZTEST ids or names), except: the ingest() case replaces the sync token and
-- rebuilds subscriptions inside this transaction only (rollback restores both). owner = 00..a001, non-owner = 00..b002.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.subscription_links') is null or to_regprocedure('public.is_owner()') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'bank_values') then
    raise exception 'live guard: 001-023 are not live (subscription_links, is_owner or 020 bank_values missing); apply them first';
  end if;
end $g$;
-- Fingerprint of merchant_categories() before 024, compared at the end (024 must not change it; ingest() is changed).
select set_config('live_check.fp', (select string_agg(md5(pg_get_functiondef(p.oid)), ',' order by p.oid)
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'merchant_categories'), true);
do $mig$ begin
  if to_regprocedure('public.merge_merchants(text,text[])') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 024:live', true); return; end if;
  execute $sql024$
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
$sql024$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 024:embedded', true);
end $mig$;
insert into private.config (key, value) values ('ingest_token', 'zztest-token') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
-- ===== fixtures =====
-- K = kept, A and B = merged, O = other (untouched), E = empty (no transactions)
insert into public.accounts (id, bank, type) values ('ZZTEST:0245', 'ZZTEST', 'credit card') on conflict (id) do nothing;
insert into public.merchants (id) values ('ZZTEST MM K'), ('ZZTEST MM A'), ('ZZTEST MM B'), ('ZZTEST MM O'), ('ZZTEST MM E');
select set_config('live_check.cat', (select id from public.categories where type = 'expense' order by id limit 1), true);
update public.merchants set display_name = 'ZZTEST Kept', app_domain = 'keep.example.com',
       category_id = current_setting('live_check.cat') where id = 'ZZTEST MM K';
update public.merchants set logo_data = 'data:image/png;base64,AAAA' where id = 'ZZTEST MM K';
update public.merchants set display_name = 'ZZTEST A name', app_domain = 'a.example.com' where id = 'ZZTEST MM A';
insert into public.raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-05-10 10:00+00', 'ZZTEST', 'Made-up SMS ' || id, true
  from unnest(array['zztest-mm-s1', 'zztest-mm-s2', 'zztest-mm-s3', 'zztest-mm-s4', 'zztest-mm-s5']) id;
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-mm-s1', '2000-05-10 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 100, 'ZZTEST MM A'),
  ('zztest-mm-s2', '2000-05-11 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 50,  'ZZTEST MM B'),
  ('zztest-mm-s3', '2000-05-12 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 10,  'ZZTEST MM K'),
  ('zztest-mm-s4', '2000-05-12 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 7,   'ZZTEST MM O'),
  ('zztest-mm-s5', '2000-05-13 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 999, 'ZZTEST MM A');
update public.transactions set hidden = true where id = 'zztest-mm-s5';  -- hidden: moves, but never counts
insert into public.transactions (id, source, kind, currency, occurred_at, amount, description, category_override, account_id, merchant_id)
  values ('zztest-mm-m1', 'manual', 'charge', 'EGP', '2000-05-14 10:00+00', 30, 'ZZTEST manual', current_setting('live_check.cat'), 'ZZTEST:0245', 'ZZTEST MM A');
insert into public.transactions (source, kind, currency, occurred_at, amount, account_id, merchant_id, statement_ref, statement_batch)
  values ('statement', 'charge', 'EGP', '2000-05-15 10:00+00', 20, 'ZZTEST:0245', 'ZZTEST MM B', 'ZZTEST:zz-mm-1', gen_random_uuid());
insert into public.subscriptions (id, merchant_id, currency, amount) values
  ('zztest-mm-sub-a', 'ZZTEST MM A', 'USD', 5), ('zztest-mm-sub-b', 'ZZTEST MM B', 'USD', 6);
-- links, in id order: kept (USD 5); A loses to it; newest merged wins (USD 7); B alone (USD 9); tie on updated_at -> lowest id (USD 11)
insert into public.subscription_links (merchant_id, currency, amount, name, updated_at) values
  ('ZZTEST MM K', 'USD', 5,  'ZZTEST MM L k5',     '2000-01-01'),
  ('ZZTEST MM A', 'USD', 5,  'ZZTEST MM L a5',     '2000-06-01'),
  ('ZZTEST MM A', 'USD', 7,  'ZZTEST MM L a7 new', '2000-01-02'),
  ('ZZTEST MM B', 'USD', 7,  'ZZTEST MM L b7 old', '2000-01-01'),
  ('ZZTEST MM B', 'USD', 9,  'ZZTEST MM L b9',     '2000-01-01'),
  ('ZZTEST MM A', 'USD', 11, 'ZZTEST MM L a11',    '2000-01-03'),
  ('ZZTEST MM B', 'USD', 11, 'ZZTEST MM L b11',    '2000-01-03');
-- run: execute one statement as a role (null = session role); returns the scalar as text, or 'ERR:<sqlstate>:<message>'
create function pg_temp.run(p_role text, p_uid text, p_sql text) returns text language plpgsql as $f$
declare v text;
begin
  if p_role is not null then
    perform set_config('request.jwt.claims', case when p_uid is null then json_build_object('role', p_role)::text else json_build_object('sub', p_uid, 'role', p_role)::text end, true);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true); perform set_config('role', p_role, true);
  end if;
  begin execute p_sql into v; exception when others then v := 'ERR:' || sqlstate || ':' || sqlerrm; end;
  perform set_config('role', 'none', true); perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  return v;
end $f$;
-- o / x / a: run as owner / authenticated non-owner / anon; s: session role
create function pg_temp.o(p_sql text) returns text language sql as $f$ select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000a001', p_sql) $f$;
create function pg_temp.x(p_sql text) returns text language sql as $f$ select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000b002', p_sql) $f$;
create function pg_temp.a(p_sql text) returns text language sql as $f$ select pg_temp.run('anon', null, p_sql) $f$;
create function pg_temp.s(p_sql text) returns text language sql as $f$ select pg_temp.run(null, null, p_sql) $f$;
-- mm: the merge_merchants call for keep and a merge-array literal
create function pg_temp.mm(p_keep text, p_merge text) returns text language sql as $f$
  select format('select public.merge_merchants(%s, %s)::text', coalesce(quote_literal(p_keep), 'null'), p_merge) $f$;
-- snap: every ZZTEST MM merchant, transaction, subscription and link with its merchant (to prove "changed nothing")
create function pg_temp.snap() returns text language sql as $f$
  select concat_ws(' | ',
    (select string_agg(id, ',' order by id) from public.merchants where id like 'ZZTEST MM %'),
    (select string_agg(coalesce(statement_ref, id) || '=' || merchant_id, ',' order by coalesce(statement_ref, id) collate "C") from public.transactions where id like 'zztest-mm-%' or statement_ref = 'ZZTEST:zz-mm-1'),
    (select string_agg(id || '=' || merchant_id, ',' order by id) from public.subscriptions where id like 'zztest-mm-%'),
    (select string_agg(name || '=' || merchant_id, ',' order by name) from public.subscription_links where name like 'ZZTEST MM L %')) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '024 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:42501' for a permission error)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '024 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
declare
  before text := pg_temp.snap();
  k_before text;
  vm_want text;
begin
  -- ===== shape and grants =====
  perform pg_temp.eq('merge_merchants is security definer with search_path empty', pg_temp.s(
    $q$select (prosecdef and proconfig = array['search_path=""'])::text from pg_proc where oid = 'public.merge_merchants(text,text[])'::regprocedure$q$), 'true');
  perform pg_temp.eq('merge_merchants: execute for authenticated only', pg_temp.s(
    $q$select (has_function_privilege('authenticated', 'public.merge_merchants(text,text[])', 'execute')
       and not has_function_privilege('anon', 'public.merge_merchants(text,text[])', 'execute')
       and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.merge_merchants(text,text[])'::regprocedure and a.grantee = 0))::text$q$), 'true');
  perform pg_temp.eq('v_merchants is security_invoker', pg_temp.s(
    $q$select ('security_invoker=true' = any(reloptions))::text from pg_class where oid = 'public.v_merchants'::regclass$q$), 'true');
  perform pg_temp.eq('v_merchants: select for authenticated only', pg_temp.s(
    $q$select (has_table_privilege('authenticated', 'public.v_merchants', 'select')
       and not has_table_privilege('anon', 'public.v_merchants', 'select')
       and (select count(*) from information_schema.role_table_grants where table_name = 'v_merchants' and grantee in ('anon', 'PUBLIC')) = 0)::text$q$), 'true');
  perform pg_temp.eq('v_merchants columns', pg_temp.s(
    $q$select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = 'public.v_merchants'::regclass and attnum > 0$q$),
    'id,display_name,category_id,category_source,app_domain,logo_data,tx_count,spent_egp,last_seen');

  -- ===== v_merchants before the merge =====
  perform pg_temp.eq('merchant with no transactions: tx_count 0, spent 0, last_seen null', pg_temp.o(
    $q$select (tx_count = 0 and spent_egp = 0 and last_seen is null)::text from public.v_merchants where id = 'ZZTEST MM E'$q$), 'true');
  perform pg_temp.eq('hidden row not counted (A: s1 + manual)', pg_temp.o(
    $q$select tx_count || '/' || spent_egp || '/' || last_seen from public.v_merchants where id = 'ZZTEST MM A'$q$), '2/130.00/2000-05-14');
  perform pg_temp.eq('non-owner reads 0 v_merchants rows', pg_temp.x('select count(*) from public.v_merchants'), '0');
  perform pg_temp.starts('anon cannot read v_merchants', pg_temp.a('select count(*) from public.v_merchants'), 'ERR:42501');
  vm_want := pg_temp.o($q$select sum(tx_count) || '/' || sum(spent_egp) || '/' || max(last_seen) from public.v_merchants where id in ('ZZTEST MM K', 'ZZTEST MM A', 'ZZTEST MM B')$q$);
  k_before := pg_temp.s($q$select concat_ws('/', display_name, category_id, category_source, app_domain, logo_data) from public.merchants where id = 'ZZTEST MM K'$q$);

  -- ===== refused callers and bad input: each raises and changes nothing =====
  perform pg_temp.starts('anon refused', pg_temp.a(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A']$a$)), 'ERR:42501');
  perform pg_temp.starts('non-owner refused', pg_temp.x(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A']$a$)), 'ERR:42501:merge_merchants: owner only');
  perform pg_temp.starts('null keep', pg_temp.o(pg_temp.mm(null, $a$array['ZZTEST MM A']$a$)), 'ERR:P0001:merge_merchants: the merchant to keep');
  perform pg_temp.starts('unknown keep', pg_temp.o(pg_temp.mm('ZZTEST MM NOPE', $a$array['ZZTEST MM A']$a$)), 'ERR:P0001:merge_merchants: the merchant to keep');
  perform pg_temp.starts('null array', pg_temp.o(pg_temp.mm('ZZTEST MM K', 'null::text[]')), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('empty array', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$'{}'::text[]$a$)), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('51 ids', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array(select 'ZZTEST MM X' || g from generate_series(1, 51) g)$a$)), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('two-dimensional array', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array[['ZZTEST MM A'], ['ZZTEST MM B']]$a$)), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('null element', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', null]$a$)), 'ERR:P0001:merge_merchants: a merchant id is null');
  perform pg_temp.starts('duplicate id', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM A']$a$)), 'ERR:P0001:merge_merchants: a merchant id is repeated');
  perform pg_temp.starts('keep in merge', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM K']$a$)), 'ERR:P0001:merge_merchants: the kept merchant');
  perform pg_temp.starts('unknown merge id', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM NOPE']$a$)), 'ERR:P0001:merge_merchants: a merchant to merge');
  perform pg_temp.eq('bad calls changed nothing', pg_temp.snap(), before);
  perform pg_temp.eq('app.merging not left on by a failed call', coalesce(current_setting('app.merging', true), ''), '');

  -- ===== good merge (as owner) =====
  perform pg_temp.eq('merge result counts', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM B']$a$)),
    '{"moved_tx": 5, "moved_subs": 2, "moved_links": 3, "dropped_links": 3, "deleted": 2}'::jsonb::text);
  perform pg_temp.eq('app.merging is off after the merge', current_setting('app.merging', true), 'off');
  perform pg_temp.eq('everything moved, merged merchants deleted, links by the collision rule', pg_temp.snap(), concat_ws(' | ',
    'ZZTEST MM E,ZZTEST MM K,ZZTEST MM O',
    'ZZTEST:zz-mm-1=ZZTEST MM K,zztest-mm-m1=ZZTEST MM K,zztest-mm-s1=ZZTEST MM K,zztest-mm-s2=ZZTEST MM K,zztest-mm-s3=ZZTEST MM K,zztest-mm-s4=ZZTEST MM O,zztest-mm-s5=ZZTEST MM K',
    'zztest-mm-sub-a=ZZTEST MM K,zztest-mm-sub-b=ZZTEST MM K',
    'ZZTEST MM L a11=ZZTEST MM K,ZZTEST MM L a7 new=ZZTEST MM K,ZZTEST MM L b9=ZZTEST MM K,ZZTEST MM L k5=ZZTEST MM K'));
  perform pg_temp.eq('kept link wins over a newer merged link', pg_temp.s(
    $q$select string_agg(name, ',') from public.subscription_links where merchant_id = 'ZZTEST MM K' and currency = 'USD' and amount = 5$q$), 'ZZTEST MM L k5');
  perform pg_temp.eq('SMS edits untouched by the move (bank_values empty)', pg_temp.s(
    $q$select count(*) from public.transactions where id like 'zztest-mm-s%' and bank_values <> '{}'$q$), '0');
  perform pg_temp.eq('kept merchant fields unchanged', pg_temp.s(
    $q$select concat_ws('/', display_name, category_id, category_source, app_domain, logo_data) from public.merchants where id = 'ZZTEST MM K'$q$), k_before);
  perform pg_temp.eq('v_merchants: kept totals = sum of the old ones', pg_temp.o(
    $q$select tx_count || '/' || spent_egp || '/' || last_seen from public.v_merchants where id = 'ZZTEST MM K'$q$), vm_want);
  perform pg_temp.eq('v_merchants: merged merchants gone', pg_temp.o(
    $q$select count(*) from public.v_merchants where id in ('ZZTEST MM A', 'ZZTEST MM B')$q$), '0');

  -- ===== guard still freezes SMS and statement rows outside a merge =====
  perform pg_temp.starts('owner cannot change an SMS merchant_id', pg_temp.o(
    $q$update public.transactions set merchant_id = 'ZZTEST MM O' where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change an SMS amount', pg_temp.o(
    $q$update public.transactions set amount = 1 where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change an SMS date', pg_temp.o(
    $q$update public.transactions set occurred_at = occurred_at - interval '1 day' where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change an SMS currency', pg_temp.o(
    $q$update public.transactions set currency = 'USD' where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change a statement merchant_id', pg_temp.o(
    $q$update public.transactions set merchant_id = 'ZZTEST MM O' where statement_ref = 'ZZTEST:zz-mm-1'$q$), 'ERR:P0001:bank transactions are read-only');
  perform pg_temp.eq('owner can still move a manual row', pg_temp.o(
    $q$with r as (update public.transactions set merchant_id = 'ZZTEST MM O' where id = 'zztest-mm-m1' returning 1) select count(*) from r$q$), '1');

  -- ===== nothing else changed =====
  perform pg_temp.eq('merchant_categories() unchanged', (select string_agg(md5(pg_get_functiondef(p.oid)), ',' order by p.oid)
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'merchant_categories'), current_setting('live_check.fp', true));
  perform pg_temp.eq('ingest(): definer, search_path public, execute for anon only', pg_temp.s(
    $q$select (prosecdef and proconfig = array['search_path=public']
       and has_function_privilege('anon', 'public.ingest(jsonb)', 'execute')
       and not has_function_privilege('authenticated', 'public.ingest(jsonb)', 'execute')
       and not exists (select 1 from aclexplode(proacl) a where a.grantee = 0))::text
       from pg_proc where oid = 'public.ingest(jsonb)'::regprocedure$q$), 'true');

  -- ===== review 246 M1: the next sync still names the merged-away merchant in subscriptions =====
  perform pg_temp.starts('ingest() as anon with only subscriptions for a merged-away id succeeds', pg_temp.a(
    $q$select public.ingest('{"token":"zztest-token","subscriptions":[
         {"id":"zztest-mm-sub-a2","merchant_id":"ZZTEST MM A","cycle":"Monthly","currency":"USD","amount":"5","status":"active"}]}'::jsonb)::text$q$), '{');
  perform pg_temp.eq('merged-away merchant re-created, empty', pg_temp.o(
    $q$select concat_ws('/', display_name, coalesce(app_domain, '-'), tx_count, spent_egp) from public.v_merchants where id = 'ZZTEST MM A'$q$),
    'ZZTEST MM A/-/0/0');
  perform pg_temp.eq('subscription stored under the re-created id', pg_temp.s(
    $q$select merchant_id from public.subscriptions where id = 'zztest-mm-sub-a2'$q$), 'ZZTEST MM A');
  perform pg_temp.eq('merged transactions stay on the kept merchant', pg_temp.s(
    $q$select count(*) from public.transactions where merchant_id = 'ZZTEST MM A'$q$), '0');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '024 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
