-- Live check for migration 028 (stored transaction -> subscription link, link source, auto rule R1, link category), task 272.
-- Needs 001..027 live (guard below checks 020, 021 and 027). 028 is embedded verbatim and skipped when already live
-- (transactions.subscription_link_id exists); check_embed.py proves it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 028_check.sql 028_subscription_link_tx.sql
-- ONE transaction, never commits: the first failed assertion raises '028 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '028 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and names, year 2000. Real rows are never read, printed or changed (every query
-- filters on ZZTEST ids or names), except the owner_uid and ingest_token config rows, replaced inside this
-- transaction only (rollback restores them), and the backfill, which only runs when 028 is embedded (rolled back).
-- owner = 00..a001, non-owner = 00..b002. Link state is shown as '<link name or ->/<source>'.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.subscription_links') is null or to_regclass('public.account_tags') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'bank_values') then
    raise exception 'live guard: 001-027 are not live (020 bank_values, 021 subscription_links or 027 account_tags missing); apply them first';
  end if;
end $g$;
-- ===== fixtures made before 028, so the backfill has a row to link =====
-- ONE = 1 link, NONE = 0 links, TWO = 2 links, OTHER = 1 link
insert into public.categories (id, name, type) values ('zztest-sl-cat', 'ZZTEST Subscriptions', 'expense');
insert into public.accounts (id, bank, type) values ('ZZTEST:0281', 'ZZTEST', 'credit card');
insert into public.merchants (id) values ('ZZTEST SL ONE'), ('ZZTEST SL NONE'), ('ZZTEST SL TWO'), ('ZZTEST SL OTHER');
insert into public.subscription_links (merchant_id, currency, amount, name) values
  ('ZZTEST SL ONE', 'USD', 9.99, 'ZZTEST One'), ('ZZTEST SL TWO', 'EGP', 10, 'ZZTEST Two a'),
  ('ZZTEST SL TWO', 'EGP', 20, 'ZZTEST Two b'), ('ZZTEST SL OTHER', 'EGP', 5, 'ZZTEST Other');
insert into public.raw_sms (id, received_at, sender, body, parsed)
  values ('zztest-sl-b1', '2000-06-01 10:00+00', 'ZZTEST', 'Made-up SMS zztest-sl-b1', true);
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id)
  values ('zztest-sl-b1', '2000-06-01 10:00+00', 'ZZTEST', 'ZZTEST:0281', 'charge', 'EGP', 40, 'ZZTEST SL ONE');
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'subscription_link_id') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 028:live', true); return; end if;
  execute $sql028$
-- 028: each transaction stores the subscription link it belongs to, and who set it; links get a category.
-- NOT APPLIED by the task that wrote it (272). Task 274 applies it, after review 273, with the owner's
-- go-ahead. Decisions D7-D12 (task 271, owner-approved 2026-12-01): D7 = R1.
--
-- What changes and why:
--   * subscription_links.category_id (FK categories, nullable): the category of the subscription.
--   * transactions.subscription_link_id (FK subscription_links, on delete set null, indexed): the link.
--     transactions.subscription_link_source 'auto' | 'manual' | 'claude' (default 'auto'): who set it.
--     The web writes 'manual', the MCP server writes 'claude' (D11). Same idea as merchants.category_source
--     and merchants_categorise (001).
--   * sub_link_rule(merchant_id, kind) is the ONLY home of the auto rule (R1): a charge, refund or declined
--     row is linked to its merchant's link when that merchant has exactly one link; amount and currency
--     are ignored. Otherwise null. Both triggers and the backfill call it.
--   * Trigger transactions_sub_link, before insert or update on transactions. Row triggers of one event
--     fire in name order, so it runs AFTER transactions_guard ('g' < 's'); the guard never reads or
--     freezes these two columns (they are in none of its frozen tuples), so sms, manual and statement
--     rows can all be relinked.
--       - insert: source 'auto', link = the rule. Clients have no insert grant on these columns anyway.
--         ingest() inserts as the function owner; the trigger fires there too. ingest()'s
--         "on conflict do update set fee_egp" changes neither column, merchant nor kind, so it keeps the link.
--       - update, client changes the source:
--           'auto'   -> the rule decides the link ("Automatic");
--           'claude' over 'manual' -> refused (D11): the owner's hand choice wins;
--             not a security boundary: it relies on the client sending 'claude', so the MCP must always
--             send 'claude' together with the link;
--           'manual' or 'claude' otherwise -> the client's link is kept (null = "Not a subscription", D10).
--       - update, link changed, source not changed: source becomes 'manual' (merchants pattern), except
--         a 'claude' row stays 'claude': the DB cannot tell "MCP sent 'claude' again" from "not sent", and
--         the web always sends source 'manual' explicitly.
--       - update of merchant_id or kind on an 'auto' row (an SMS kind edit, merge_merchants): the rule
--         runs again. 'manual' and 'claude' rows are never changed by the rule.
--       - app.sub_relinking = 'on' (transaction-local, set only by subscription_links_relink below, like
--         app.reapplying in 001): the trigger keeps what the bulk update wrote.
--   * Triggers on subscription_links, one function subscription_links_relink():
--       - after insert, update of merchant_id, or delete: the rule runs again on the 'auto' rows of the
--         old and new merchant (D8: a second link unlinks the merchant's auto rows; deleting it relinks).
--       - before delete (D9): rows that point at the link become 'auto' (manual and claude too, since the
--         subscription is gone). This must be BEFORE: the FK's "set null" fires as an after trigger and
--         would hide which rows pointed at it. A row of another merchant gets the rule's result now (that
--         merchant's link count does not change); a row of the link's merchant gets null, and the
--         after-delete run above sets it once the link is gone.
--   * Backfill: one update sets the rule's result on every existing row; all rows stay 'auto'. It runs
--     before the trigger exists, so it is not marked 'manual'.
--
-- Grants: subscription_links insert (category_id) and update (category_id) to authenticated (021's
--   column grants are kept). transactions update (subscription_link_id, subscription_link_source) to
--   authenticated; no insert grant (new rows always start 'auto'). Existing owner RLS policies cover both
--   tables. sub_link_rule and both trigger functions: revoke all from public, anon, authenticated; the two
--   trigger functions are security definer (as rules_changed, 003) because the owner has no execute on
--   sub_link_rule. Nothing granted to anon or public. ingest() and the sync token RPCs are unchanged.
--
-- Cost: one count of links per inserted transaction, by merchant (subscription_links_match's leading
--   column is merchant_id); a link insert/delete re-runs the rule on that merchant's auto rows only
--   (transactions merchant_id index).
-- Manual steps: none.

-- ---------- columns ----------
alter table public.subscription_links
  add column category_id text references public.categories(id);
grant insert (category_id) on public.subscription_links to authenticated;
grant update (category_id) on public.subscription_links to authenticated;

alter table public.transactions
  add column subscription_link_id bigint references public.subscription_links(id) on delete set null,
  add column subscription_link_source text not null default 'auto'
    check (subscription_link_source in ('auto','manual','claude'));
create index on public.transactions (subscription_link_id);  -- the FK delete and the before-delete lookup
grant update (subscription_link_id, subscription_link_source) on public.transactions to authenticated;

-- ---------- the rule (R1) ----------
create function public.sub_link_rule(p_merchant text, p_kind text) returns bigint
language sql stable set search_path = '' as $$
  select case when p_kind in ('charge','refund','declined') then
    (select min(l.id) from public.subscription_links l where l.merchant_id = p_merchant having count(*) = 1)
  end;
$$;
revoke all on function public.sub_link_rule(text, text) from public, anon, authenticated;

-- ---------- backfill (before the trigger, so nothing is marked manual) ----------
update public.transactions t set subscription_link_id = r.link
from (select x.id, public.sub_link_rule(x.merchant_id, x.kind) as link from public.transactions x) r
where r.id = t.id and r.link is not null;

-- ---------- transactions: keep the link ----------
-- Named so it fires after transactions_guard (same event, name order).
create function public.transactions_sub_link() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.subscription_link_source := 'auto';
    new.subscription_link_id := public.sub_link_rule(new.merchant_id, new.kind);
    return new;
  end if;
  if coalesce(current_setting('app.sub_relinking', true), '') = 'on' then
    return new;
  end if;
  if new.subscription_link_source is distinct from old.subscription_link_source then
    if new.subscription_link_source = 'claude' and old.subscription_link_source = 'manual' then
      raise exception 'the owner set this subscription link by hand; Claude cannot change it';
    end if;
    if new.subscription_link_source = 'auto' then
      new.subscription_link_id := public.sub_link_rule(new.merchant_id, new.kind);
    end if;
  elsif new.subscription_link_id is distinct from old.subscription_link_id then
    if new.subscription_link_source <> 'claude' then
      new.subscription_link_source := 'manual';
    end if;
  elsif new.subscription_link_source = 'auto'
        and (new.merchant_id, new.kind) is distinct from (old.merchant_id, old.kind) then
    new.subscription_link_id := public.sub_link_rule(new.merchant_id, new.kind);
  end if;
  return new;
end $$;
revoke all on function public.transactions_sub_link() from public, anon, authenticated;
create trigger transactions_sub_link before insert or update on public.transactions
  for each row execute function public.transactions_sub_link();

-- ---------- subscription_links: re-run the rule when a merchant's links change ----------
create function public.subscription_links_relink() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ms text[];
begin
  perform set_config('app.sub_relinking', 'on', true);
  if tg_when = 'BEFORE' then  -- delete (D9)
    update public.transactions t
       set subscription_link_source = 'auto',
           subscription_link_id = case when t.merchant_id is distinct from old.merchant_id
                                       then public.sub_link_rule(t.merchant_id, t.kind) end
     where t.subscription_link_id = old.id;
  else
    ms := array_remove(array[case when tg_op <> 'INSERT' then old.merchant_id end,
                             case when tg_op <> 'DELETE' then new.merchant_id end], null);
    update public.transactions t set subscription_link_id = r.link
      from (select x.id, public.sub_link_rule(x.merchant_id, x.kind) as link from public.transactions x
            where x.merchant_id = any(ms) and x.subscription_link_source = 'auto') r
     where t.id = r.id and t.subscription_link_id is distinct from r.link;
  end if;
  perform set_config('app.sub_relinking', 'off', true);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.subscription_links_relink() from public, anon, authenticated;
create trigger subscription_links_unlink before delete on public.subscription_links
  for each row execute function public.subscription_links_relink();
create trigger subscription_links_relink after insert or update of merchant_id or delete on public.subscription_links
  for each row execute function public.subscription_links_relink();
$sql028$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 028:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('ingest_token', 'zztest-token') on conflict (key) do update set value = excluded.value;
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
-- lid: id of a ZZTEST link by name; st: '<link name or ->/<source>' of one transaction
create function pg_temp.lid(p_name text) returns text language sql as $f$
  select id::text from public.subscription_links where name = p_name $f$;
create function pg_temp.st(p_id text) returns text language sql as $f$
  select coalesce(l.name, '-') || '/' || t.subscription_link_source
  from public.transactions t left join public.subscription_links l on l.id = t.subscription_link_id where t.id = p_id $f$;
-- tx: one made-up SMS row (raw_sms + transaction) inserted as the session role
create function pg_temp.tx(p_id text, p_kind text, p_cur text, p_amount numeric, p_merchant text) returns void language sql as $f$
  insert into public.raw_sms (id, received_at, sender, body, parsed) values (p_id, '2000-06-02 10:00+00', 'ZZTEST', 'Made-up SMS ' || p_id, true);
  insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id)
    values (p_id, '2000-06-02 10:00+00', 'ZZTEST', 'ZZTEST:0281', p_kind, p_cur, p_amount, p_merchant) $f$;
-- upd: an update of one transaction as the given runner; returns the row count or the error
create function pg_temp.upd(p_set text, p_id text) returns text language sql as $f$
  select format('with r as (update public.transactions set %s where id = %L returning 1) select count(*) from r', p_set, p_id) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '028 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:42501' for a permission error)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '028 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
begin
  -- ===== shape, grants, trigger order =====
  perform pg_temp.eq('transactions triggers fire guard first, then sub_link', pg_temp.s(
    $q$select string_agg(tgname, ',' order by tgname) from pg_trigger where tgrelid = 'public.transactions'::regclass and not tgisinternal$q$),
    'transactions_guard,transactions_sub_link');
  perform pg_temp.eq('authenticated: update but no insert on the two transaction columns', pg_temp.s(
    $q$select (has_column_privilege('authenticated', 'public.transactions', 'subscription_link_id', 'update')
       and has_column_privilege('authenticated', 'public.transactions', 'subscription_link_source', 'update')
       and not has_column_privilege('authenticated', 'public.transactions', 'subscription_link_id', 'insert')
       and not has_column_privilege('authenticated', 'public.transactions', 'subscription_link_source', 'insert')
       and has_column_privilege('authenticated', 'public.subscription_links', 'category_id', 'insert')
       and has_column_privilege('authenticated', 'public.subscription_links', 'category_id', 'update'))::text$q$), 'true');
  perform pg_temp.eq('nothing on the new columns for anon or PUBLIC', pg_temp.s(
    $q$select count(*)::text from information_schema.column_privileges where table_schema = 'public' and grantee in ('anon', 'PUBLIC')
       and ((table_name = 'transactions' and column_name in ('subscription_link_id', 'subscription_link_source'))
            or (table_name = 'subscription_links' and column_name = 'category_id'))$q$), '0');
  perform pg_temp.eq('rule and trigger functions: no execute for anon or authenticated; triggers are definer', pg_temp.s(
    $q$select (not has_function_privilege('anon', 'public.sub_link_rule(text,text)', 'execute')
       and not has_function_privilege('authenticated', 'public.sub_link_rule(text,text)', 'execute')
       and not has_function_privilege('authenticated', 'public.transactions_sub_link()', 'execute')
       and not has_function_privilege('authenticated', 'public.subscription_links_relink()', 'execute')
       and (select bool_and(prosecdef) from pg_proc where oid in ('public.transactions_sub_link()'::regprocedure,
                                                                  'public.subscription_links_relink()'::regprocedure)))::text$q$), 'true');

  -- ===== backfill / insert: the rule (R1) =====
  perform pg_temp.eq('row from before 028 is linked (backfill, or the trigger when 028 was live)', pg_temp.st('zztest-sl-b1'), 'ZZTEST One/auto');
  perform pg_temp.tx('zztest-sl-s1', 'charge', 'USD', 3.50, 'ZZTEST SL ONE');
  perform pg_temp.tx('zztest-sl-s2', 'refund', 'EGP', 123.45, 'ZZTEST SL ONE');
  perform pg_temp.tx('zztest-sl-s3', 'declined', 'EUR', 1, 'ZZTEST SL ONE');
  perform pg_temp.tx('zztest-sl-s4', 'charge', 'EGP', 10, 'ZZTEST SL NONE');
  perform pg_temp.tx('zztest-sl-s5', 'charge', 'EGP', 10, 'ZZTEST SL TWO');
  perform pg_temp.tx('zztest-sl-s6', 'atm', 'EGP', 500, 'ZZTEST SL ONE');
  perform pg_temp.tx('zztest-sl-s7', 'xfer_out', 'EGP', 500, 'ZZTEST SL ONE');
  perform pg_temp.tx('zztest-sl-s8', 'charge', 'EGP', 11, 'ZZTEST SL NONE');
  perform pg_temp.tx('zztest-sl-s9', 'charge', 'EGP', 12, 'ZZTEST SL ONE');
  perform pg_temp.tx('zztest-sl-s11', 'charge', 'EGP', 13, 'ZZTEST SL OTHER');
  perform pg_temp.eq('charge, one link, any amount and currency: linked auto', pg_temp.st('zztest-sl-s1'), 'ZZTEST One/auto');
  perform pg_temp.eq('refund: linked auto', pg_temp.st('zztest-sl-s2'), 'ZZTEST One/auto');
  perform pg_temp.eq('declined: linked auto', pg_temp.st('zztest-sl-s3'), 'ZZTEST One/auto');
  perform pg_temp.eq('merchant with 0 links: not linked', pg_temp.st('zztest-sl-s4'), '-/auto');
  perform pg_temp.eq('merchant with 2 links: not linked', pg_temp.st('zztest-sl-s5'), '-/auto');
  perform pg_temp.eq('atm: not linked', pg_temp.st('zztest-sl-s6'), '-/auto');
  perform pg_temp.eq('xfer_out: not linked', pg_temp.st('zztest-sl-s7'), '-/auto');
  insert into public.raw_sms (id, received_at, sender, body, parsed) values ('zztest-sl-s12', '2000-06-02 10:00+00', 'ZZTEST', 'Made-up SMS zztest-sl-s12', true);
  insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, subscription_link_id, subscription_link_source)
    values ('zztest-sl-s12', '2000-06-02 10:00+00', 'ZZTEST', 'ZZTEST:0281', 'charge', 'EGP', 14, 'ZZTEST SL ONE',
            pg_temp.lid('ZZTEST Other')::bigint, 'manual');
  perform pg_temp.eq('insert ignores a given link and source: rule and auto', pg_temp.st('zztest-sl-s12'), 'ZZTEST One/auto');

  -- ===== ingest(): the sync path is auto-linked =====
  perform pg_temp.starts('ingest() as anon with the test token', pg_temp.a(
    $q$select public.ingest('{"token":"zztest-token",
         "sms":[{"sms_id":"zztest-sl-i1","datetime":"2000-06-03T10:00:00+00:00","sender":"ZZTEST","text":"Made-up SMS zztest-sl-i1","parsed":true}],
         "tx":[{"tx_id":"zztest-sl-i1","datetime":"2000-06-03T10:00:00+00:00","bank":"ZZTEST","account_id":"ZZTEST:0281",
                "kind":"charge","currency":"USD","amount":"7.25","merchant_id":"ZZTEST SL ONE"}]}'::jsonb)::text$q$), '{');
  perform pg_temp.eq('row inserted by ingest() is linked auto', pg_temp.st('zztest-sl-i1'), 'ZZTEST One/auto');

  -- ===== owner: hand link, Automatic, Not a subscription (D10) =====
  perform pg_temp.eq('owner sets only the link', pg_temp.o(pg_temp.upd(format('subscription_link_id = %s', pg_temp.lid('ZZTEST Other')), 'zztest-sl-s4')), '1');
  perform pg_temp.eq('a link-only update marks the row manual', pg_temp.st('zztest-sl-s4'), 'ZZTEST Other/manual');
  perform pg_temp.eq('a link edit leaves bank_values alone (not edited)', pg_temp.s(
    $q$select bank_values::text from public.transactions where id = 'zztest-sl-s4'$q$), '{}');
  perform pg_temp.eq('owner chooses Automatic', pg_temp.o(pg_temp.upd($s$subscription_link_source = 'auto'$s$, 'zztest-sl-s4')), '1');
  perform pg_temp.eq('Automatic re-runs the rule (0 links: none)', pg_temp.st('zztest-sl-s4'), '-/auto');
  perform pg_temp.eq('owner chooses Not a subscription', pg_temp.o(pg_temp.upd($s$subscription_link_id = null, subscription_link_source = 'manual'$s$, 'zztest-sl-s4')), '1');
  perform pg_temp.eq('Not a subscription is manual + null', pg_temp.st('zztest-sl-s4'), '-/manual');
  perform pg_temp.eq('owner adds a first link, with a category, to NONE', pg_temp.o(
    $q$with r as (insert into public.subscription_links (merchant_id, currency, amount, name, category_id)
                  values ('ZZTEST SL NONE', 'EGP', 15, 'ZZTEST None now', 'zztest-sl-cat') returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('new first link: the merchant''s auto row is linked', pg_temp.st('zztest-sl-s8'), 'ZZTEST None now/auto');
  perform pg_temp.eq('new first link: manual + null stays null (D10)', pg_temp.st('zztest-sl-s4'), '-/manual');

  -- ===== claude (D11) =====
  perform pg_temp.eq('claude over auto works', pg_temp.o(pg_temp.upd(
    format('subscription_link_id = %s, subscription_link_source = ''claude''', pg_temp.lid('ZZTEST Other')), 'zztest-sl-s3')), '1');
  perform pg_temp.eq('claude row', pg_temp.st('zztest-sl-s3'), 'ZZTEST Other/claude');
  perform pg_temp.eq('claude relinks its own row', pg_temp.o(pg_temp.upd(
    format('subscription_link_id = %s, subscription_link_source = ''claude''', pg_temp.lid('ZZTEST One')), 'zztest-sl-s3')), '1');
  perform pg_temp.eq('claude relinking its own row stays claude', pg_temp.st('zztest-sl-s3'), 'ZZTEST One/claude');
  perform pg_temp.eq('claude confirms an auto link (source only)', pg_temp.o(pg_temp.upd($s$subscription_link_source = 'claude'$s$, 'zztest-sl-s2')), '1');
  perform pg_temp.eq('confirmed auto link kept as claude', pg_temp.st('zztest-sl-s2'), 'ZZTEST One/claude');
  perform pg_temp.eq('owner links by hand (web sends manual)', pg_temp.o(pg_temp.upd(
    format('subscription_link_id = %s, subscription_link_source = ''manual''', pg_temp.lid('ZZTEST One')), 'zztest-sl-s9')), '1');
  perform pg_temp.starts('claude over manual is refused', pg_temp.o(pg_temp.upd(
    format('subscription_link_id = %s, subscription_link_source = ''claude''', pg_temp.lid('ZZTEST Other')), 'zztest-sl-s9')), 'ERR:P0001');
  perform pg_temp.eq('refused claude write changed nothing', pg_temp.st('zztest-sl-s9'), 'ZZTEST One/manual');
  perform pg_temp.eq('owner edits a manual row''s kind to atm', pg_temp.o(pg_temp.upd($s$kind = 'atm'$s$, 'zztest-sl-s9')), '1');
  perform pg_temp.eq('kind change on a manual row keeps link and source', pg_temp.st('zztest-sl-s9'), 'ZZTEST One/manual');
  perform pg_temp.eq('owner edits the manual row''s kind back to charge', pg_temp.o(pg_temp.upd($s$kind = 'charge'$s$, 'zztest-sl-s9')), '1');
  perform pg_temp.starts('unknown source refused', pg_temp.o(pg_temp.upd($s$subscription_link_source = 'robot'$s$, 'zztest-sl-s9')), 'ERR:23514');
  perform pg_temp.starts('unknown link id refused', pg_temp.o(pg_temp.upd($s$subscription_link_id = -1$s$, 'zztest-sl-s9')), 'ERR:23503');

  -- ===== merchant or kind change on an auto row re-runs the rule =====
  perform pg_temp.eq('owner edits an auto SMS row''s kind to atm', pg_temp.o(pg_temp.upd($s$kind = 'atm'$s$, 'zztest-sl-s1')), '1');
  perform pg_temp.eq('kind atm: the rule unlinks', pg_temp.st('zztest-sl-s1'), '-/auto');
  perform pg_temp.eq('owner edits the kind back to charge', pg_temp.o(pg_temp.upd($s$kind = 'charge'$s$, 'zztest-sl-s1')), '1');
  perform pg_temp.eq('kind charge: the rule links again', pg_temp.st('zztest-sl-s1'), 'ZZTEST One/auto');

  -- ===== D8: a second link for the merchant; deleting it brings the auto link back =====
  perform pg_temp.eq('owner adds a second link to ONE', pg_temp.o(
    $q$with r as (insert into public.subscription_links (merchant_id, currency, amount, name)
                  values ('ZZTEST SL ONE', 'EGP', 50, 'ZZTEST One b') returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('second link: auto row unlinked', pg_temp.st('zztest-sl-s1'), '-/auto');
  perform pg_temp.eq('second link: backfilled auto row unlinked', pg_temp.st('zztest-sl-b1'), '-/auto');
  perform pg_temp.eq('second link: ingest row unlinked', pg_temp.st('zztest-sl-i1'), '-/auto');
  perform pg_temp.eq('second link: manual row kept', pg_temp.st('zztest-sl-s9'), 'ZZTEST One/manual');
  perform pg_temp.eq('second link: claude row kept', pg_temp.st('zztest-sl-s3'), 'ZZTEST One/claude');
  perform pg_temp.eq('owner deletes the second link', pg_temp.o(
    $q$with r as (delete from public.subscription_links where name = 'ZZTEST One b' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('second link gone: auto link back', pg_temp.st('zztest-sl-s1'), 'ZZTEST One/auto');
  perform pg_temp.eq('second link gone: backfilled row linked again', pg_temp.st('zztest-sl-b1'), 'ZZTEST One/auto');

  -- ===== D9: deleting a link =====
  perform pg_temp.eq('owner links an OTHER row to ONE by hand', pg_temp.o(pg_temp.upd(
    format('subscription_link_id = %s', pg_temp.lid('ZZTEST One')), 'zztest-sl-s11')), '1');
  perform pg_temp.eq('cross-merchant hand link', pg_temp.st('zztest-sl-s11'), 'ZZTEST One/manual');
  perform pg_temp.eq('owner deletes link One', pg_temp.o(
    $q$with r as (delete from public.subscription_links where name = 'ZZTEST One' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('deleted link: auto row of its merchant has none', pg_temp.st('zztest-sl-s1'), '-/auto');
  perform pg_temp.eq('deleted link: manual row becomes auto', pg_temp.st('zztest-sl-s9'), '-/auto');
  perform pg_temp.eq('deleted link: claude row becomes auto', pg_temp.st('zztest-sl-s3'), '-/auto');
  perform pg_temp.eq('deleted link: other merchant''s hand row gets its rule result', pg_temp.st('zztest-sl-s11'), 'ZZTEST Other/auto');

  -- ===== a link moved to another merchant =====
  perform pg_temp.eq('owner moves link Other to ONE', pg_temp.o(
    $q$with r as (update public.subscription_links set merchant_id = 'ZZTEST SL ONE' where name = 'ZZTEST Other' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('moved link: old merchant''s auto row unlinked', pg_temp.st('zztest-sl-s11'), '-/auto');
  perform pg_temp.eq('moved link: new merchant''s auto row linked', pg_temp.st('zztest-sl-s1'), 'ZZTEST Other/auto');
  perform pg_temp.eq('moved link: manual + null kept', pg_temp.st('zztest-sl-s4'), '-/manual');

  -- ===== non-owner and anon =====
  perform pg_temp.eq('non-owner update changes nothing', pg_temp.x(pg_temp.upd($s$subscription_link_id = null, subscription_link_source = 'manual'$s$, 'zztest-sl-s1')), '0');
  perform pg_temp.eq('non-owner update left the row', pg_temp.st('zztest-sl-s1'), 'ZZTEST Other/auto');
  perform pg_temp.starts('anon cannot update the link', pg_temp.a(pg_temp.upd($s$subscription_link_id = null$s$, 'zztest-sl-s1')), 'ERR:42501');
  perform pg_temp.starts('anon cannot call the rule', pg_temp.a($q$select public.sub_link_rule('ZZTEST SL ONE', 'charge')::text$q$), 'ERR:42501');
  perform pg_temp.starts('owner cannot call the rule over the API', pg_temp.o($q$select public.sub_link_rule('ZZTEST SL ONE', 'charge')::text$q$), 'ERR:42501');

  -- ===== link category (FK and grants as in 021) =====
  perform pg_temp.eq('owner sets a link category', pg_temp.o(
    $q$with r as (update public.subscription_links set category_id = 'zztest-sl-cat' where name = 'ZZTEST Other' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('category stored', pg_temp.s($q$select category_id from public.subscription_links where name = 'ZZTEST None now'$q$), 'zztest-sl-cat');
  perform pg_temp.starts('unknown category refused', pg_temp.o(
    $q$update public.subscription_links set category_id = 'zztest-sl-nope' where name = 'ZZTEST Other'$q$), 'ERR:23503');
  perform pg_temp.eq('non-owner category update changes nothing', pg_temp.x(
    $q$with r as (update public.subscription_links set category_id = null where name = 'ZZTEST Other' returning 1) select count(*) from r$q$), '0');
  perform pg_temp.starts('anon cannot set a category', pg_temp.a(
    $q$update public.subscription_links set category_id = null where name = 'ZZTEST Other'$q$), 'ERR:42501');
  perform pg_temp.eq('category kept', pg_temp.s($q$select category_id from public.subscription_links where name = 'ZZTEST Other'$q$), 'zztest-sl-cat');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '028 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
