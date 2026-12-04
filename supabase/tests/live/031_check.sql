-- Live check for migration 031 (merchant aliases: a merge stays permanent across syncs), task 330.
-- Needs 001..030 live (guard below checks 029's merge_merchants and 030's v_transactions.subscription_link_id).
-- 031 is embedded verbatim and skipped when already live (public.merchant_aliases exists); check_embed.py proves
-- it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 031_check.sql 031_merchant_aliases.sql
-- ONE transaction, never commits: the first failed assertion raises '031 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '031 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Safe before AND after the apply (before: 031 is created inside the transaction and rolled back).
-- Only made-up data: ZZTEST ids and names, year 2000. Real rows are never read, printed or changed (every query
-- filters on ZZTEST ids), except: the owner_uid and ingest_token config rows are replaced, and ingest() rebuilds
-- the subscriptions table (its normal behaviour). All inside this transaction (rollback restores).
-- owner = 00..a001, non-owner = 00..b002. Aliases are shown as '<id>><merchant_id>' without the 'ZZTEST AL ' prefix.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.subscription_links') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'subscription_link_id')
     or position('app.sub_relinking' in pg_get_functiondef(to_regprocedure('public.merge_merchants(text,text[])'))) = 0
     or not exists (select 1 from pg_attribute where attrelid = 'public.v_transactions'::regclass and attname = 'subscription_link_id' and not attisdropped) then
    raise exception 'live guard: 001-030 are not live (028 link column, 029 merge_merchants or 030 v_transactions column missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if to_regclass('public.merchant_aliases') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 031:live', true); return; end if;
  execute $sql031$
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
$sql031$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 031:embedded', true);
end $mig$;
insert into private.config (key, value) values ('ingest_token', 'zztest-token') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
-- ===== fixtures: A, B, C, D, E merchants; one account =====
insert into public.accounts (id, bank, type) values ('ZZTEST:0315', 'ZZTEST', 'credit card') on conflict (id) do nothing;
insert into public.merchants (id) values ('ZZTEST AL A'), ('ZZTEST AL B'), ('ZZTEST AL C'), ('ZZTEST AL D'), ('ZZTEST AL E');
-- SMS transactions need their raw_sms row (004: sms_id = id, FK); also for the tx ids sent to ingest() below.
insert into public.raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-03-01 10:00+00', 'ZZTEST', 'Made-up SMS ' || id, true
  from unnest(array['zztest-al-m1', 'zztest-al-m2', 'zztest-al-m3', 'zztest-al-t1', 'zztest-al-t2', 'zztest-al-t3',
                    'zztest-al-t4', 'zztest-al-t5', 'zztest-al-t6']) id;
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-al-m1', '2000-03-01 10:00+00', 'ZZTEST', 'ZZTEST:0315', 'charge', 'EGP', 11, 'ZZTEST AL A'),
  ('zztest-al-m2', '2000-03-02 10:00+00', 'ZZTEST', 'ZZTEST:0315', 'charge', 'EGP', 12, 'ZZTEST AL B'),
  ('zztest-al-m3', '2000-03-03 10:00+00', 'ZZTEST', 'ZZTEST:0315', 'charge', 'EGP', 13, 'ZZTEST AL C');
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
-- al: every ZZTEST AL alias, '<id>><merchant_id>'
create function pg_temp.al() returns text language sql as $f$
  select coalesce(string_agg(replace(id, 'ZZTEST AL ', '') || '>' || replace(merchant_id, 'ZZTEST AL ', ''), ',' order by id), '-')
  from public.merchant_aliases where id like 'ZZTEST AL %' $f$;
-- subs: '<id>=<merchant or ->' of every ZZTEST AL subscription
create function pg_temp.subs() returns text language sql as $f$
  select coalesce(string_agg(id || '=' || coalesce(replace(merchant_id, 'ZZTEST AL ', ''), '-'), ',' order by id), '-')
  from public.subscriptions where id like 'zztest-al-%' $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '031 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:42501' for a permission error)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '031 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
declare r record; al_before text;
begin
  -- ===== shape and lock-down =====
  perform pg_temp.eq('merchant_aliases exists, RLS on, no policies', pg_temp.s(
    $q$select (c.relrowsecurity and not exists (select 1 from pg_policy p where p.polrelid = c.oid))::text
       from pg_class c where c.oid = 'public.merchant_aliases'::regclass$q$), 'true');
  perform pg_temp.eq('no table privilege for public, anon or authenticated', pg_temp.s(
    $q$select count(*) from pg_class c, aclexplode(c.relacl) a where c.oid = 'public.merchant_aliases'::regclass
       and (a.grantee = 0 or a.grantee in (select oid from pg_roles where rolname in ('anon', 'authenticated')))$q$), '0');
  perform pg_temp.eq('columns are id, merchant_id (both not null)', pg_temp.s(
    $q$select string_agg(attname || ':' || attnotnull::text, ',' order by attnum) from pg_attribute
       where attrelid = 'public.merchant_aliases'::regclass and attnum > 0 and not attisdropped$q$),
    'id:true,merchant_id:true');
  perform pg_temp.eq('self-alias is refused by the table (check id <> merchant_id)', pg_temp.s(
    $q$insert into public.merchant_aliases (id, merchant_id) values ('ZZTEST AL D', 'ZZTEST AL D')$q$),
    'ERR:23514:new row for relation "merchant_aliases" violates check constraint "merchant_aliases_check"');  -- 23514 = check_violation
  perform pg_temp.starts('alias to a missing merchant is refused by the FK', pg_temp.s(
    $q$insert into public.merchant_aliases (id, merchant_id) values ('ZZTEST AL Z', 'ZZTEST AL NOPE')$q$), 'ERR:23503');
  perform pg_temp.eq('nothing was written by the refused inserts', pg_temp.al(), '-');
  perform pg_temp.eq('merge_merchants: definer, search_path empty, execute for authenticated only', pg_temp.s(
    $q$select (prosecdef and proconfig = array['search_path=""']
       and has_function_privilege('authenticated', 'public.merge_merchants(text,text[])', 'execute')
       and not has_function_privilege('anon', 'public.merge_merchants(text,text[])', 'execute')
       and not exists (select 1 from aclexplode(proacl) a where a.grantee = 0))::text
       from pg_proc where oid = 'public.merge_merchants(text,text[])'::regprocedure$q$), 'true');
  perform pg_temp.eq('ingest(): definer, search_path public, execute for anon only', pg_temp.s(
    $q$select (prosecdef and proconfig = array['search_path=public']
       and has_function_privilege('anon', 'public.ingest(jsonb)', 'execute')
       and not has_function_privilege('authenticated', 'public.ingest(jsonb)', 'execute')
       and not exists (select 1 from aclexplode(proacl) a where a.grantee = 0))::text
       from pg_proc where oid = 'public.ingest(jsonb)'::regprocedure$q$), 'true');

  -- ===== merge writes the alias =====
  perform pg_temp.eq('merge A into B: result json unchanged', pg_temp.o(
    $q$select (public.merge_merchants('ZZTEST AL B', array['ZZTEST AL A'])
       = '{"deleted":1,"moved_tx":1,"moved_subs":0,"moved_links":0,"dropped_links":0}'::jsonb)::text$q$), 'true');
  perform pg_temp.eq('alias A>B written', pg_temp.al(), 'A>B');
  perform pg_temp.eq('merchant A is gone', pg_temp.s($q$select count(*) from public.merchants where id = 'ZZTEST AL A'$q$), '0');
  -- ===== chain: B into C gives A>C and B>C =====
  perform pg_temp.starts('merge B into C', pg_temp.o(pg_temp.mm('ZZTEST AL C', $a$array['ZZTEST AL B']$a$)), '{');
  perform pg_temp.eq('chain stays flat: A>C, B>C', pg_temp.al(), 'A>C,B>C');
  perform pg_temp.eq('no alias points at a missing merchant', pg_temp.s(
    $q$select count(*) from public.merchant_aliases a where a.id like 'ZZTEST AL %' and not exists (select 1 from public.merchants m where m.id = a.merchant_id)$q$), '0');
  perform pg_temp.eq('transactions of A and B followed to C', pg_temp.s(
    $q$select string_agg(id || '=' || replace(merchant_id, 'ZZTEST AL ', ''), ',' order by id) from public.transactions where id like 'zztest-al-m%'$q$),
    'zztest-al-m1=C,zztest-al-m2=C,zztest-al-m3=C');

  -- ===== ingest(): tx path =====
  perform pg_temp.eq('ingest tx: A and B map to C, a new merchant N is the only one added', pg_temp.a(
    $q$select concat_ws('/', r->>'sms_added', r->>'tx_added', r->>'merchants_added') from (select public.ingest('{"token":"zztest-token","tx":[
         {"tx_id":"zztest-al-t1","datetime":"2000-04-01T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"21","merchant_id":"ZZTEST AL A"},
         {"tx_id":"zztest-al-t2","datetime":"2000-04-02T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"22","merchant_id":"ZZTEST AL B"},
         {"tx_id":"zztest-al-t3","datetime":"2000-04-03T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"23","merchant_id":"ZZTEST AL N"}]}'::jsonb) r) q$q$),
    '0/3/1');
  perform pg_temp.eq('ingest tx: rows landed on C, N unchanged', pg_temp.s(
    $q$select string_agg(id || '=' || replace(merchant_id, 'ZZTEST AL ', ''), ',' order by id) from public.transactions where id like 'zztest-al-t%'$q$),
    'zztest-al-t1=C,zztest-al-t2=C,zztest-al-t3=N');
  perform pg_temp.eq('ingest tx: merchants A and B not re-created', pg_temp.s(
    $q$select count(*) from public.merchants where id in ('ZZTEST AL A', 'ZZTEST AL B')$q$), '0');
  perform pg_temp.eq('ingest tx: aliases unchanged', pg_temp.al(), 'A>C,B>C');

  -- ===== ingest(): subscriptions path =====
  perform pg_temp.starts('ingest subscriptions succeeds', pg_temp.a(
    $q$select public.ingest('{"token":"zztest-token","subscriptions":[
         {"id":"zztest-al-s1","merchant_id":"ZZTEST AL A","cycle":"Monthly","currency":"USD","amount":"5","last_charge":"2000-02-01","status":"active"},
         {"id":"zztest-al-s2","merchant_id":"ZZTEST AL C","cycle":"Monthly","currency":"USD","amount":"5","last_charge":"2000-03-01","status":"active"},
         {"id":"zztest-al-s3","merchant_id":"ZZTEST AL B","cycle":"Monthly","currency":"EUR","amount":"7","last_charge":"2000-01-01","status":"active"},
         {"id":"zztest-al-s4","merchant_id":"ZZTEST AL C","cycle":"Monthly","currency":"EUR","amount":"7","last_charge":"2000-01-01","status":"active"},
         {"id":"zztest-al-s5","merchant_id":"ZZTEST AL N","cycle":"Monthly","currency":"USD","amount":"5","last_charge":"2000-03-01","status":"active"},
         {"id":"zztest-al-s6","merchant_id":"ZZTEST AL C","cycle":"Monthly","currency":"USD","amount":"9","last_charge":"2000-03-01","status":"active"},
         {"id":"zztest-al-s7","cycle":"Monthly","currency":"USD","amount":"3","last_charge":"2000-03-01","status":"active"},
         {"id":"zztest-al-s8","cycle":"Monthly","currency":"USD","amount":"3","last_charge":"2000-03-01","status":"active"},
         {"id":"zztest-al-s9","merchant_id":"","cycle":"Monthly","currency":"USD","amount":"4","last_charge":"2000-03-01","status":"active"}]}'::jsonb)::text$q$), '{');
  perform pg_temp.eq('subscriptions: A/B map to C; collisions keep newest last_charge, tie lowest id; unaliased and no-merchant rows kept',
    pg_temp.subs(), 'zztest-al-s2=C,zztest-al-s3=C,zztest-al-s5=N,zztest-al-s6=C,zztest-al-s7=-,zztest-al-s8=-,zztest-al-s9=-');
  perform pg_temp.eq('subscriptions: merchant_id "" is stored as null (review 332)', pg_temp.s(
    $q$select (merchant_id is null)::text from public.subscriptions where id = 'zztest-al-s9'$q$), 'true');
  perform pg_temp.eq('subscriptions: A and B not re-created', pg_temp.s(
    $q$select count(*) from public.merchants where id in ('ZZTEST AL A', 'ZZTEST AL B')$q$), '0');

  -- ===== bad or missing token: refused, nothing written =====
  al_before := pg_temp.al();
  for r in select * from (values ('{"token":"wrong"'), ('{"token":""'), ('{"token":null'), ('{"x":1')) v(pre) loop
    perform pg_temp.starts('bad or missing token raises bad token: ' || r.pre, pg_temp.a(
      format($q$select public.ingest((%L || ',"tx":[{"tx_id":"zztest-al-bad","datetime":"2000-04-09T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"1","merchant_id":"ZZTEST AL X"}],"subscriptions":[{"id":"zztest-al-badsub","merchant_id":"ZZTEST AL X"}]}')::jsonb)::text$q$,
             r.pre)), 'ERR:P0001:bad token');
  end loop;
  perform pg_temp.eq('bad token wrote nothing', pg_temp.s(
    $q$select (select count(*) from public.merchants where id = 'ZZTEST AL X')
        || '/' || (select count(*) from public.transactions where id = 'zztest-al-bad')
        || '/' || (select count(*) from public.subscriptions where id = 'zztest-al-badsub')
        || '/' || (select count(*) from public.subscriptions where id like 'zztest-al-s%')$q$), '0/0/0/7');
  perform pg_temp.eq('bad token left aliases unchanged', pg_temp.al(), al_before);

  -- ===== re-created merchant merged again: alias updated (on conflict path) =====
  insert into public.merchants (id) values ('ZZTEST AL A');
  perform pg_temp.starts('merge re-created A into D', pg_temp.o(pg_temp.mm('ZZTEST AL D', $a$array['ZZTEST AL A']$a$)), '{');
  perform pg_temp.eq('alias A repointed to D, B>C untouched', pg_temp.al(), 'A>D,B>C');
  -- ===== keep that has an alias row of its own id: that row is removed =====
  insert into public.merchant_aliases (id, merchant_id) values ('ZZTEST AL E', 'ZZTEST AL C');
  perform pg_temp.starts('merge C into E (E has its own alias row)', pg_temp.o(pg_temp.mm('ZZTEST AL E', $a$array['ZZTEST AL C']$a$)), '{');
  perform pg_temp.eq('alias E removed; B and C follow to E; A>D kept', pg_temp.al(), 'A>D,B>E,C>E');
  perform pg_temp.eq('no alias has id = merchant_id, none points at a missing merchant, none has a live id', pg_temp.s(
    $q$select count(*) from public.merchant_aliases a where a.id like 'ZZTEST AL %'
       and (a.id = a.merchant_id or not exists (select 1 from public.merchants m where m.id = a.merchant_id)
            or exists (select 1 from public.merchants m where m.id = a.id))$q$), '0');
  perform pg_temp.eq('ingest after the later merges: A goes to D, C to E', pg_temp.a(
    $q$select concat_ws('/', r->>'tx_added', r->>'merchants_added') from (select public.ingest('{"token":"zztest-token","tx":[
         {"tx_id":"zztest-al-t4","datetime":"2000-04-04T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"24","merchant_id":"ZZTEST AL A"},
         {"tx_id":"zztest-al-t5","datetime":"2000-04-05T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"25","merchant_id":"ZZTEST AL C"}]}'::jsonb) r) q$q$),
    '2/0');
  perform pg_temp.eq('those rows landed on D and E', pg_temp.s(
    $q$select string_agg(id || '=' || replace(merchant_id, 'ZZTEST AL ', ''), ',' order by id) from public.transactions where id in ('zztest-al-t4', 'zztest-al-t5')$q$),
    'zztest-al-t4=D,zztest-al-t5=E');
  -- ===== a tx mapped through an alias gets 028's auto link (its kept merchant has exactly one link) =====
  insert into public.subscription_links (merchant_id, currency, amount, name) values ('ZZTEST AL D', 'EGP', 26, 'ZZTEST link D');
  perform pg_temp.eq('ingest A (alias to D) with D holding one link', pg_temp.a(
    $q$select r->>'tx_added' from (select public.ingest('{"token":"zztest-token","tx":[
         {"tx_id":"zztest-al-t6","datetime":"2000-04-06T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0315","kind":"charge","currency":"EGP","amount":"26","merchant_id":"ZZTEST AL A"}]}'::jsonb) r) q$q$),
    '1');
  perform pg_temp.eq('aliased row is on D with D''s link, source auto', pg_temp.s(
    $q$select replace(t.merchant_id, 'ZZTEST AL ', '') || '/' || (t.subscription_link_id = l.id)::text || '/' || t.subscription_link_source
       from public.transactions t, public.subscription_links l
       where t.id = 'zztest-al-t6' and l.merchant_id = 'ZZTEST AL D'$q$), 'D/true/auto');

  -- ===== clients cannot touch merchant_aliases; non-owner and anon cannot merge =====
  al_before := pg_temp.al();
  for r in select * from (values ('anon', null), ('authenticated', '00000000-0000-4000-8000-00000000a001'),
                                 ('authenticated', '00000000-0000-4000-8000-00000000b002')) v(role, uid) loop
    perform pg_temp.starts('select refused for ' || r.role || coalesce(r.uid, ''), pg_temp.run(r.role, r.uid, 'select count(*) from public.merchant_aliases'), 'ERR:42501');
    perform pg_temp.starts('insert refused for ' || r.role || coalesce(r.uid, ''), pg_temp.run(r.role, r.uid,
      $q$insert into public.merchant_aliases (id, merchant_id) values ('ZZTEST AL Z', 'ZZTEST AL D')$q$), 'ERR:42501');
    perform pg_temp.starts('update refused for ' || r.role || coalesce(r.uid, ''), pg_temp.run(r.role, r.uid,
      $q$update public.merchant_aliases set merchant_id = 'ZZTEST AL D' where id like 'ZZTEST AL %'$q$), 'ERR:42501');
    perform pg_temp.starts('delete refused for ' || r.role || coalesce(r.uid, ''), pg_temp.run(r.role, r.uid,
      $q$delete from public.merchant_aliases where id like 'ZZTEST AL %'$q$), 'ERR:42501');
  end loop;
  perform pg_temp.eq('refused statements changed nothing', pg_temp.al(), al_before);
  perform pg_temp.starts('anon cannot merge', pg_temp.a(pg_temp.mm('ZZTEST AL D', $a$array['ZZTEST AL E']$a$)), 'ERR:42501');
  perform pg_temp.eq('non-owner merge refused with 42501', pg_temp.x(pg_temp.mm('ZZTEST AL D', $a$array['ZZTEST AL E']$a$)),
    'ERR:42501:merge_merchants: owner only');
  perform pg_temp.eq('refused merges changed nothing (E alive, aliases same)', pg_temp.al() || '/' || pg_temp.s(
    $q$select count(*) from public.merchants where id = 'ZZTEST AL E'$q$), al_before || '/1');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '031 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
