-- Live check for migration 030 (v_transactions: the linked subscription's category, link columns appended), task 282.
-- Needs 001..028 live (guard below checks 027 and 028). 030 is embedded verbatim and skipped when already live
-- (v_transactions.subscription_link_id exists); check_embed.py proves it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 030_check.sql 030_v_transactions_sub_category.sql
-- ONE transaction, never commits: the first failed assertion raises '030 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '030 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and names, year 2000. Real rows are never read, printed or changed (every query
-- filters on ZZTEST ids), except the owner_uid config row, replaced inside this transaction only (rollback
-- restores it). owner = 00..a001.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.account_tags') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'subscription_link_id') then
    raise exception 'live guard: 001-028 are not live (027 account_tags or 028 transactions.subscription_link_id missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if exists (select 1 from pg_attribute where attrelid = 'public.v_transactions'::regclass and attname = 'subscription_link_id' and not attisdropped) then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 030:live', true); return; end if;
  execute $sql030$
-- 030: a transaction linked to a subscription counts under that subscription's category (D2), and the
-- web can read the link from v_transactions.
-- NOT APPLIED by the task that wrote it (282). Task 274 applies it, after 028, 029 and review 273, with
-- the owner's go-ahead.
--
-- What changes and why:
--   * v_transactions: 027's body (028 and 029 do not redefine it), same columns, same order, plus
--     subscription_link_id and subscription_link_source (028) appended at the end. create or replace
--     only allows appending, so dependent views (v_spending, v_monthly_summary, v_monthly_totals,
--     v_month_rates, v_monthly_regret, v_merchants, v_accounts) keep their frozen column lists and are
--     not recreated; they read category_id, so they all follow the new precedence.
--   * Category precedence: category_override, then the kind case (atm stays cash, transfers, salary,
--     card repayment), then the linked subscription's category (subscription_links.category_id, 028),
--     then the merchant's, then 'uncategorised'. The link is joined by the stored
--     transactions.subscription_link_id, never by amount. A link without a category falls back to the
--     merchant's, so nothing changes until the owner sets one.
--   * Effects: category tags (category_tags) of the subscription's category apply to linked rows,
--     because the tag branch reads the computed category. v_monthly_totals.subscriptions_egp still
--     counts only the categories 'subscriptions' and 'dev_tools': a link with another category moves
--     its rows out of that total.
--   * security_invoker stays on: the owner reads subscription_links through its owner RLS policy (021).
-- Grants: unchanged (select to authenticated, restated as in 027). Manual steps: none.

-- ---------- v_transactions: 027's body, plus the linked subscription's category ----------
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
       t.bank_values,                                             -- 020: the bank's first values
       t.subscription_link_id,                                    -- 030 (028): null = not a subscription
       t.subscription_link_source                                 -- 030 (028): auto, manual or claude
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
$sql030$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 030:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
-- ===== fixtures: SUB = merchant with one link (auto-linked by 028), PLAIN = merchant without a link =====
insert into public.categories (id, name, type) values ('zztest-sc-sub', 'ZZTEST Sub cat', 'expense'),
  ('zztest-sc-mer', 'ZZTEST Merchant cat', 'expense'), ('zztest-sc-ovr', 'ZZTEST Override cat', 'expense');
insert into public.tags (id, name, name_ar, color, disabled) values ('zztest-sc-t1', 'ZZTEST Sub tag', 'ZZTEST وسم', 1, false);
insert into public.category_tags (category_id, tag_id) values ('zztest-sc-sub', 'zztest-sc-t1');
insert into public.accounts (id, bank, type) values ('ZZTEST:0301', 'ZZTEST', 'credit card');
-- category_source 'manual': otherwise merchants_categorise (001) replaces the category from the rules on insert.
insert into public.merchants (id, category_id, category_source) values ('ZZTEST SC SUB', 'zztest-sc-mer', 'manual'), ('ZZTEST SC PLAIN', 'zztest-sc-mer', 'manual');
insert into public.subscription_links (merchant_id, currency, amount, name, category_id)
  values ('ZZTEST SC SUB', 'EGP', 10, 'ZZTEST SC Link', 'zztest-sc-sub');
insert into public.raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-07-01 10:00+00', 'ZZTEST', 'Made-up SMS ' || id, true
  from unnest(array['zztest-sc-1', 'zztest-sc-2', 'zztest-sc-3', 'zztest-sc-4']) id;
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, category_override) values
  ('zztest-sc-1', '2000-07-01 10:00+00', 'ZZTEST', 'ZZTEST:0301', 'charge', 'EGP', 10, 'ZZTEST SC SUB', null),
  ('zztest-sc-2', '2000-07-01 10:00+00', 'ZZTEST', 'ZZTEST:0301', 'charge', 'EGP', 11, 'ZZTEST SC SUB', 'zztest-sc-ovr'),
  ('zztest-sc-3', '2000-07-01 10:00+00', 'ZZTEST', 'ZZTEST:0301', 'atm', 'EGP', 500, 'ZZTEST SC SUB', null),
  ('zztest-sc-4', '2000-07-01 10:00+00', 'ZZTEST', 'ZZTEST:0301', 'charge', 'EGP', 12, 'ZZTEST SC PLAIN', null);
-- the rule never links an atm row; link it by hand (028 marks it manual)
update public.transactions set subscription_link_id = (select id from public.subscription_links where name = 'ZZTEST SC Link')
  where id = 'zztest-sc-3';
-- s: one scalar as text from the session role; o: the same as the owner (authenticated, RLS on)
create function pg_temp.s(p_sql text) returns text language plpgsql as $f$
declare v text; begin execute p_sql into v; return v; end $f$;
create function pg_temp.o(p_sql text) returns text language plpgsql as $f$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-00000000a001', 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a001', true); perform set_config('role', 'authenticated', true);
  begin execute p_sql into v; exception when others then v := 'ERR:' || sqlstate || ':' || sqlerrm; end;
  perform set_config('role', 'none', true); perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  return v;
end $f$;
-- vt: '<category>/<tag_ids>/<inherited_tag_ids>/<link name or ->/<source>' of one row in v_transactions
create function pg_temp.vt(p_id text) returns text language sql as $f$
  select v.category_id || '/' || v.tag_ids::text || '/' || v.inherited_tag_ids::text || '/'
         || coalesce(l.name, '-') || '/' || v.subscription_link_source
  from public.v_transactions v left join public.subscription_links l on l.id = v.subscription_link_id where v.id = p_id $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '030 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
begin
  -- ===== shape =====
  perform pg_temp.eq('columns are 027''s plus the two link columns at the end', pg_temp.s(
    $q$select string_agg(attname, ',' order by attnum) from pg_attribute
       where attrelid = 'public.v_transactions'::regclass and attnum > 0 and not attisdropped$q$),
    'id,occurred_at,bank,account_id,kind,currency,amount,merchant_id,category_override,note,source,description,'
    'fx_rate,fx_source,amount_egp,sms_id,category_id,month,spend_amount,rate_pending,tag_ids,inherited_tag_ids,'
    'worth_it,edited,bank_values,subscription_link_id,subscription_link_source');
  perform pg_temp.eq('v_transactions is still security_invoker', pg_temp.s(
    $q$select ('security_invoker=true' = any(reloptions))::text from pg_class where oid = 'public.v_transactions'::regclass$q$), 'true');

  -- ===== precedence =====
  perform pg_temp.eq('linked row takes the link category, and its category tags', pg_temp.vt('zztest-sc-1'),
    'zztest-sc-sub/{zztest-sc-t1}/{zztest-sc-t1}/ZZTEST SC Link/auto');
  perform pg_temp.eq('linked row in v_spending under the link category', pg_temp.s(
    $q$select category_id || '/' || category_name || '/' || spend_amount from public.v_spending where id = 'zztest-sc-1'$q$),
    'zztest-sc-sub/ZZTEST Sub cat/10.00');
  perform pg_temp.eq('owner (RLS) sees the link category too', pg_temp.o(
    $q$select category_id from public.v_transactions where id = 'zztest-sc-1'$q$), 'zztest-sc-sub');
  perform pg_temp.eq('category_override wins over the link', pg_temp.vt('zztest-sc-2'), 'zztest-sc-ovr/{}/{}/ZZTEST SC Link/auto');
  perform pg_temp.eq('linked atm row stays cash', pg_temp.vt('zztest-sc-3'), 'cash/{}/{}/ZZTEST SC Link/manual');
  perform pg_temp.eq('unlinked row keeps the merchant category', pg_temp.vt('zztest-sc-4'), 'zztest-sc-mer/{}/{}/-/auto');
  update public.subscription_links set category_id = null where name = 'ZZTEST SC Link';
  perform pg_temp.eq('link without a category falls back to the merchant', pg_temp.vt('zztest-sc-1'),
    'zztest-sc-mer/{}/{}/ZZTEST SC Link/auto');
  perform pg_temp.eq('v_spending follows the fallback', pg_temp.s(
    $q$select category_id from public.v_spending where id = 'zztest-sc-1'$q$), 'zztest-sc-mer');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '030 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
