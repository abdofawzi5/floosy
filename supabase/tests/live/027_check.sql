-- Live check for migration 027 (account_tags, v_transactions account branch, v_accounts, accounts.label rename), task 259.
-- Needs 001..026 live (guard below checks 020, 024 and 026's transactions_cash_manual_only). 027 is embedded verbatim and
-- skipped when already live (account_tags exists); check_embed.py proves it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 027_check.sql 027_account_tags.sql
-- ONE transaction, never commits: the first failed assertion raises '027 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '027 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and names, year 2000. Real rows are never read, printed or changed (every query
-- filters on ZZTEST ids), except the owner_uid config row, replaced inside this transaction only (rollback restores
-- it). owner = 00..a001, non-owner = 00..b002.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.v_merchants') is null or to_regprocedure('public.is_owner()') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'bank_values') then
    raise exception 'live guard: 001-024 are not live (v_merchants, is_owner or 020 bank_values missing); apply them first';
  end if;
  if not exists (select 1 from pg_constraint where conname = 'transactions_cash_manual_only' and conrelid = 'public.transactions'::regclass) then
    raise exception 'live guard: 026 is not live (transactions_cash_manual_only missing); apply 026 first';
  end if;
end $g$;
-- v_transactions columns before 027, compared after (027 must not change them).
select set_config('live_check.vt_cols', (select string_agg(attname, ',' order by attnum) from pg_attribute
  where attrelid = 'public.v_transactions'::regclass and attnum > 0 and not attisdropped), true);
do $mig$ begin
  if to_regclass('public.account_tags') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 027:live', true); return; end if;
  execute $sql027$
-- 027: Accounts tab data. Account tags inherited by every transaction of the account, v_accounts, and
-- the owner may rename an account (accounts.label).
-- NOT APPLIED by the task that wrote it (259). Task 261 applies it, after 026 and review 260, with the
-- owner's go-ahead.
--
-- What changes and why:
--   * account_tags(account_id, tag_id): a tag on an account shows on every old and new transaction of
--     that account. Nothing is copied onto transactions; v_transactions computes it, as category_tags
--     (005) and tag_ranges (015) do. Deleting an account or a tag deletes its rows (on delete cascade).
--     The owner may select, insert and delete (no update: untag and tag again). An insert needs an
--     enabled tag, as for transaction_tags, category_tags and tag_ranges.
--   * v_transactions: 020's body (021..026 do not redefine it), same columns, same order. The tag union
--     gains a fourth branch: account_tags where account_id = t.account_id. Account tags are not
--     hand-added, so they count as inherited, exactly like the category branch (no disabled-tag filter
--     there either; a disabled tag stays on rows that already carry it). A hand-added tag that is also
--     an account tag stays hand-added (the not exists below). array_agg(distinct ...) removes
--     duplicates across the four sources. Columns are unchanged, so dependent views (v_spending,
--     v_monthly_summary, v_monthly_totals, v_month_rates, v_monthly_regret, v_merchants) keep their
--     frozen column lists and are not recreated.
--   * v_accounts: one row per account, including accounts with no visible transaction (left join):
--     id, bank, type, label, tag_ids (text[], '{}' when none), tx_count (visible rows in v_transactions,
--     so hidden rows are out), spent_egp (sum(spend_amount), 0 when none; a pending foreign row adds
--     nothing), last_seen (Cairo date of the newest visible row, null when none). security_invoker, so
--     the owner RLS of accounts (003), account_tags and transactions applies to the caller.
--   * Rename: update (label) on accounts for the owner. Check accounts_label: null, or 1..60 characters,
--     not blank, no control characters. Plain add constraint, so it validates existing rows: labels had
--     no grant before this migration and ingest() never writes one, so every live label is null (if one
--     fails, the migration fails and changes nothing).
--
-- Grants: account_tags: revoke all from anon, authenticated; select, delete and insert (account_id,
--   tag_id) to authenticated. accounts: update (label) to authenticated (003's select is kept; id, bank,
--   type stay read-only). v_accounts: select to authenticated only. Every policy uses is_owner().
--   Nothing granted to anon or public. ingest() is not changed.
--
-- Cost (explain-level): the account branch is one lookup per transaction row in the lateral join, on the
-- account_tags primary key (account_id, tag_id), whose leading column is account_id. No change to the
-- hand-added, category or range branches.
-- Manual steps: none.

-- ---------- account_tags ----------
create table public.account_tags (
  account_id text not null references public.accounts(id) on delete cascade,
  tag_id     text not null references public.tags(id) on delete cascade,
  primary key (account_id, tag_id)
);
create index on public.account_tags (tag_id);  -- the FK cascade from tags
alter table public.account_tags enable row level security;

revoke all on public.account_tags from anon, authenticated;
grant select, delete on public.account_tags to authenticated;
grant insert (account_id, tag_id) on public.account_tags to authenticated;

create policy owner_select on public.account_tags for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.account_tags for insert to authenticated
  with check ((select public.is_owner())
              and exists (select 1 from public.tags g where g.id = tag_id and not g.disabled));
create policy owner_delete on public.account_tags for delete to authenticated
  using ((select public.is_owner()));

-- ---------- rename: accounts.label ----------
alter table public.accounts add constraint accounts_label
  check (label is null or (btrim(label) <> '' and char_length(label) <= 60 and label !~ '[[:cntrl:]]'));
grant update (label) on public.accounts to authenticated;
create policy owner_update on public.accounts for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- ---------- v_transactions: 020's body, plus tags from account_tags ----------
create or replace view public.v_transactions with (security_invoker = true) as
select t.id, t.occurred_at, t.bank, t.account_id, t.kind, t.currency, t.amount, t.merchant_id,
       t.category_override, t.note, t.source, t.description, t.fx_rate, t.fx_source, t.amount_egp,
       t.sms_id,
       c.category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. ATM and the rest are 0; a pending foreign row gives null.
       case when t.kind in ('charge','cash_expense') then t.amount_egp
            when t.kind = 'refund' then -t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending,  -- spending and flow rows
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added, category, range and account
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- category, range and account, minus hand-added
       t.worth_it,                                                -- 013: null = not rated
       (t.source = 'sms' and t.bank_values <> '{}'::jsonb) as edited,  -- 020: kind, account, rate or description
       t.bank_values                                              -- 020: the bank's first values
from public.transactions t
left join public.merchants m on m.id = t.merchant_id
cross join lateral (
  select coalesce(t.category_override,
                  case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                              when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                              when 'card_payment' then 'card_repayment' end,
                  m.category_id, 'uncategorised') as category_id) c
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

-- ---------- v_accounts: one row per account, with its tags and visible totals ----------
create view public.v_accounts with (security_invoker = true) as
select a.id, a.bank, a.type, a.label,
       coalesce((select array_agg(ag.tag_id order by ag.tag_id) from public.account_tags ag
                 where ag.account_id = a.id), '{}') as tag_ids,
       count(t.id) as tx_count,
       coalesce(sum(t.spend_amount), 0) as spent_egp,
       (max(t.occurred_at) at time zone 'Africa/Cairo')::date as last_seen
from public.accounts a
left join public.v_transactions t on t.account_id = a.id
group by a.id;
revoke all on public.v_accounts from public, anon;
grant select on public.v_accounts to authenticated;
$sql027$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 027:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
-- ===== fixtures =====
-- A = tagged account, B = other account, E = empty (no transactions)
insert into public.accounts (id, bank, type) values ('ZZTEST:0271', 'ZZTEST', 'credit card'),
  ('ZZTEST:0272', 'ZZTEST', 'debit card'), ('ZZTEST:0273', 'ZZTEST', 'account');
insert into public.tags (id, name, name_ar, color, disabled) values
  ('zztest-at-1', 'ZZTEST Tag 1', 'ZZTEST وسم 1', 1, false),
  ('zztest-at-2', 'ZZTEST Tag 2', 'ZZTEST وسم 2', 2, false),
  ('zztest-at-off', 'ZZTEST Tag off', 'ZZTEST وسم off', 3, true);
insert into public.merchants (id) values ('ZZTEST AT SHOP');
insert into public.raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-05-10 10:00+00', 'ZZTEST', 'Made-up SMS ' || id, true
  from unnest(array['zztest-at-s1', 'zztest-at-s2', 'zztest-at-s3', 'zztest-at-s4', 'zztest-at-s5']) id;
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-at-s1', '2000-05-10 10:00+00', 'ZZTEST', 'ZZTEST:0271', 'charge', 'EGP', 100, 'ZZTEST AT SHOP'),
  ('zztest-at-s2', '2000-05-11 10:00+00', 'ZZTEST', 'ZZTEST:0271', 'charge', 'EGP', 50,  'ZZTEST AT SHOP'),
  ('zztest-at-s3', '2000-05-12 10:00+00', 'ZZTEST', 'ZZTEST:0272', 'charge', 'EGP', 7,   'ZZTEST AT SHOP'),
  ('zztest-at-s5', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0271', 'charge', 'EGP', 999, 'ZZTEST AT SHOP');
update public.transactions set hidden = true where id = 'zztest-at-s5';  -- hidden: never counted in v_accounts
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
-- tags: 'tag_ids/inherited_tag_ids' of one transaction in v_transactions, read as the owner
create function pg_temp.tags(p_id text) returns text language sql as $f$
  select pg_temp.o(format('select tag_ids::text || ''/'' || inherited_tag_ids::text from public.v_transactions where id = %L', p_id)) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '027 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:42501' for a permission error)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '027 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
begin
  -- ===== shape and grants =====
  perform pg_temp.eq('v_transactions columns unchanged', (select string_agg(attname, ',' order by attnum) from pg_attribute
    where attrelid = 'public.v_transactions'::regclass and attnum > 0 and not attisdropped), current_setting('live_check.vt_cols'));
  perform pg_temp.eq('v_accounts is security_invoker', pg_temp.s(
    $q$select ('security_invoker=true' = any(reloptions))::text from pg_class where oid = 'public.v_accounts'::regclass$q$), 'true');
  perform pg_temp.eq('v_accounts columns', pg_temp.s(
    $q$select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = 'public.v_accounts'::regclass and attnum > 0$q$),
    'id,bank,type,label,tag_ids,tx_count,spent_egp,last_seen');
  perform pg_temp.eq('nothing on account_tags, v_accounts or accounts for anon or PUBLIC', pg_temp.s(
    $q$select ((select count(*) from information_schema.role_table_grants
                where table_schema = 'public' and table_name in ('account_tags', 'v_accounts', 'accounts') and grantee in ('anon', 'PUBLIC'))
             + (select count(*) from information_schema.role_column_grants
                where table_schema = 'public' and table_name in ('account_tags', 'accounts') and grantee in ('anon', 'PUBLIC')))::text$q$), '0');
  perform pg_temp.eq('authenticated: account_tags select/insert/delete, no update', pg_temp.s(
    $q$select (has_table_privilege('authenticated', 'public.account_tags', 'select')
       and has_table_privilege('authenticated', 'public.account_tags', 'delete')
       and has_column_privilege('authenticated', 'public.account_tags', 'tag_id', 'insert')
       and not has_table_privilege('authenticated', 'public.account_tags', 'update')
       and has_table_privilege('authenticated', 'public.v_accounts', 'select'))::text$q$), 'true');
  perform pg_temp.eq('accounts: only label is updatable', pg_temp.s(
    $q$select (has_column_privilege('authenticated', 'public.accounts', 'label', 'update')
       and not has_column_privilege('authenticated', 'public.accounts', 'id', 'update')
       and not has_column_privilege('authenticated', 'public.accounts', 'bank', 'update')
       and not has_column_privilege('authenticated', 'public.accounts', 'type', 'update')
       and not has_table_privilege('authenticated', 'public.accounts', 'insert')
       and not has_table_privilege('authenticated', 'public.accounts', 'delete'))::text$q$), 'true');
  perform pg_temp.eq('every new policy uses is_owner()', pg_temp.s(
    $q$select count(*)::text from pg_policies where schemaname = 'public'
       and ((tablename = 'account_tags') or (tablename = 'accounts' and policyname = 'owner_update'))
       and coalesce(qual, '') || coalesce(with_check, '') like '%is_owner()%'$q$), '4');

  -- ===== tag an account: old rows inherit, other account does not =====
  perform pg_temp.eq('before: no tags', pg_temp.tags('zztest-at-s1'), '{}/{}');
  perform pg_temp.eq('owner tags account A', pg_temp.o(
    $q$with r as (insert into public.account_tags (account_id, tag_id) values ('ZZTEST:0271', 'zztest-at-1') returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('old row of A inherits the tag', pg_temp.tags('zztest-at-s1'), '{zztest-at-1}/{zztest-at-1}');
  perform pg_temp.eq('second old row of A inherits the tag', pg_temp.tags('zztest-at-s2'), '{zztest-at-1}/{zztest-at-1}');
  perform pg_temp.eq('row of account B does not get it', pg_temp.tags('zztest-at-s3'), '{}/{}');
  insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id)
    values ('zztest-at-s4', '2000-05-13 10:00+00', 'ZZTEST', 'ZZTEST:0271', 'charge', 'EGP', 25, 'ZZTEST AT SHOP');
  perform pg_temp.eq('row added after tagging inherits it', pg_temp.tags('zztest-at-s4'), '{zztest-at-1}/{zztest-at-1}');

  -- ===== hand-added + account tag: one entry, stays hand-added =====
  insert into public.transaction_tags (transaction_id, tag_id) values ('zztest-at-s1', 'zztest-at-1');
  perform pg_temp.eq('hand-added and account tag: one entry, not inherited', pg_temp.tags('zztest-at-s1'), '{zztest-at-1}/{}');

  -- ===== v_accounts =====
  perform pg_temp.eq('v_accounts A: tags, visible count, spent, last seen (hidden row out)', pg_temp.o(
    $q$select concat_ws('/', tag_ids::text, tx_count, spent_egp, last_seen) from public.v_accounts where id = 'ZZTEST:0271'$q$),
    '{zztest-at-1}/3/175.00/2000-05-13');
  perform pg_temp.eq('v_accounts E: no transactions gives 0, 0, null, {}', pg_temp.o(
    $q$select (tx_count = 0 and spent_egp = 0 and last_seen is null and tag_ids = '{}')::text from public.v_accounts where id = 'ZZTEST:0273'$q$), 'true');

  -- ===== refused: disabled tag, non-owner, anon =====
  perform pg_temp.starts('owner cannot add a disabled tag', pg_temp.o(
    $q$insert into public.account_tags (account_id, tag_id) values ('ZZTEST:0271', 'zztest-at-off')$q$), 'ERR:42501');
  perform pg_temp.eq('non-owner sees no account_tags', pg_temp.x('select count(*) from public.account_tags'), '0');
  perform pg_temp.eq('non-owner sees no v_accounts', pg_temp.x('select count(*) from public.v_accounts'), '0');
  perform pg_temp.starts('non-owner cannot tag', pg_temp.x(
    $q$insert into public.account_tags (account_id, tag_id) values ('ZZTEST:0272', 'zztest-at-2')$q$), 'ERR:42501');
  perform pg_temp.eq('non-owner delete removes nothing', pg_temp.x(
    $q$with r as (delete from public.account_tags where account_id = 'ZZTEST:0271' returning 1) select count(*) from r$q$), '0');
  perform pg_temp.eq('non-owner rename changes nothing', pg_temp.x(
    $q$with r as (update public.accounts set label = 'ZZTEST x' where id = 'ZZTEST:0271' returning 1) select count(*) from r$q$), '0');
  perform pg_temp.starts('anon cannot read account_tags', pg_temp.a('select count(*) from public.account_tags'), 'ERR:42501');
  perform pg_temp.starts('anon cannot read v_accounts', pg_temp.a('select count(*) from public.v_accounts'), 'ERR:42501');
  perform pg_temp.starts('anon cannot tag', pg_temp.a(
    $q$insert into public.account_tags (account_id, tag_id) values ('ZZTEST:0272', 'zztest-at-2')$q$), 'ERR:42501');
  perform pg_temp.starts('anon cannot rename', pg_temp.a(
    $q$update public.accounts set label = 'ZZTEST x' where id = 'ZZTEST:0271'$q$), 'ERR:42501');
  perform pg_temp.eq('account A still tagged, label null', pg_temp.s(
    $q$select (select count(*) from public.account_tags where account_id = 'ZZTEST:0271') || '/' || coalesce(label, 'null') from public.accounts where id = 'ZZTEST:0271'$q$), '1/null');

  -- ===== rename =====
  perform pg_temp.eq('owner renames', pg_temp.o(
    $q$with r as (update public.accounts set label = 'ZZTEST Main card' where id = 'ZZTEST:0271' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('v_accounts shows the new label', pg_temp.o(
    $q$select label from public.v_accounts where id = 'ZZTEST:0271'$q$), 'ZZTEST Main card');
  perform pg_temp.eq('60 characters allowed', pg_temp.o(
    $q$with r as (update public.accounts set label = repeat('z', 60) where id = 'ZZTEST:0271' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.starts('61 characters refused', pg_temp.o(
    $q$update public.accounts set label = repeat('z', 61) where id = 'ZZTEST:0271'$q$), 'ERR:23514');
  perform pg_temp.starts('control character refused', pg_temp.o(
    $q$update public.accounts set label = 'ZZTEST' || chr(10) || 'x' where id = 'ZZTEST:0271'$q$), 'ERR:23514');
  perform pg_temp.starts('blank label refused', pg_temp.o(
    $q$update public.accounts set label = '   ' where id = 'ZZTEST:0271'$q$), 'ERR:23514');
  perform pg_temp.eq('label back to null allowed', pg_temp.o(
    $q$with r as (update public.accounts set label = null where id = 'ZZTEST:0271' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.starts('owner cannot update id', pg_temp.o(
    $q$update public.accounts set id = 'ZZTEST:0279' where id = 'ZZTEST:0271'$q$), 'ERR:42501');
  perform pg_temp.starts('owner cannot update bank', pg_temp.o(
    $q$update public.accounts set bank = 'ZZOTHER' where id = 'ZZTEST:0271'$q$), 'ERR:42501');
  perform pg_temp.starts('owner cannot update type', pg_temp.o(
    $q$update public.accounts set type = 'x' where id = 'ZZTEST:0271'$q$), 'ERR:42501');

  -- ===== untag =====
  perform pg_temp.eq('owner untags account A', pg_temp.o(
    $q$with r as (delete from public.account_tags where account_id = 'ZZTEST:0271' and tag_id = 'zztest-at-1' returning 1) select count(*) from r$q$), '1');
  perform pg_temp.eq('untag removes the inherited tag', pg_temp.tags('zztest-at-s2'), '{}/{}');
  perform pg_temp.eq('untag removes it from the newer row too', pg_temp.tags('zztest-at-s4'), '{}/{}');
  perform pg_temp.eq('hand-added tag survives the untag', pg_temp.tags('zztest-at-s1'), '{zztest-at-1}/{}');
  perform pg_temp.eq('v_accounts A: no tags after untag', pg_temp.o(
    $q$select tag_ids::text from public.v_accounts where id = 'ZZTEST:0271'$q$), '{}');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '027 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
