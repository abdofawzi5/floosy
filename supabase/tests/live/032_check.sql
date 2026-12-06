-- Live check for migration 032 (xfer_out counts as spending when categorised or hand-tagged), task 337.
-- Run AFTER 032 is applied (the guard stops otherwise). Read-only: selects only, no fixtures, in ONE transaction
-- that ends with `rollback;`. A clean run ends with the deliberate error '032 PASS: N assertions, 0 FAIL'; the first
-- failed assertion raises '032 FAIL: <name> ...'. Send as ONE execute_sql query. Prints no real row, only
-- column names and true/false. The behaviour cases (made-up data) are in ../views_check.sql.
begin;
do $g$ begin
  if not exists (select 1 from pg_attribute where attrelid = 'public.v_transactions'::regclass and attname = 'is_spend' and not attisdropped) then
    raise exception 'live guard: 032 is not live (v_transactions.is_spend missing); apply it first';
  end if;
end $g$;
create function pg_temp.s(p_sql text) returns text language plpgsql as $f$
declare v text; begin execute p_sql into v; return v; end $f$;
create function pg_temp.cols(p_view text) returns text language sql as $f$
  select string_agg(attname, ',' order by attnum) from pg_attribute
  where attrelid = ('public.' || p_view)::regclass and attnum > 0 and not attisdropped $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '032 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
begin
  -- ===== shape: unchanged columns and order, plus the appended ones =====
  perform pg_temp.eq('v_transactions: 030''s columns plus is_spend at the end', pg_temp.cols('v_transactions'),
    'id,occurred_at,bank,account_id,kind,currency,amount,merchant_id,category_override,note,source,description,'
    'fx_rate,fx_source,amount_egp,sms_id,category_id,month,spend_amount,rate_pending,tag_ids,inherited_tag_ids,'
    'worth_it,edited,bank_values,subscription_link_id,subscription_link_source,is_spend');
  perform pg_temp.eq('v_spending: frozen column list unchanged', pg_temp.cols('v_spending'),
    'id,occurred_at,bank,account_id,kind,currency,amount,merchant_id,category_override,note,source,description,'
    'fx_rate,fx_source,amount_egp,sms_id,category_id,month,spend_amount,rate_pending,category_name,category_type');
  perform pg_temp.eq('v_monthly_totals: 020''s columns plus transfers_spent_egp at the end', pg_temp.cols('v_monthly_totals'),
    'month,spent_egp,card_egp,foreign_egp,foreign_count,cash_spent_egp,refunds_egp,subscriptions_egp,installments_egp,'
    'tx_count,cash_withdrawn_egp,transfers_out_egp,transfers_in_egp,salary_egp,card_repayments_egp,'
    'foreign_pending_count,foreign_pending,fees_egp,fee_count,transfers_spent_egp');
  perform pg_temp.eq('recreated views keep security_invoker', pg_temp.s(
    $q$select bool_and('security_invoker=true' = any(reloptions))::text from pg_class
       where oid in ('public.v_transactions'::regclass, 'public.v_spending'::regclass, 'public.v_monthly_totals'::regclass)$q$), 'true');
  perform pg_temp.eq('recreated views: select to authenticated, nothing to anon', pg_temp.s(
    $q$select (bool_and(has_table_privilege('authenticated', v, 'select')) and not bool_or(has_table_privilege('anon', v, 'select')))::text
       from unnest(array['public.v_transactions', 'public.v_spending', 'public.v_monthly_totals']) v$q$), 'true');

  -- ===== invariants on live rows (counts only) =====
  perform pg_temp.eq('no non-spending xfer_out has spend_amount <> 0', pg_temp.s(
    $q$select count(*)::text from public.v_transactions where kind = 'xfer_out' and not is_spend and spend_amount <> 0$q$), '0');
  perform pg_temp.eq('is_spend is never null', pg_temp.s(
    $q$select count(*)::text from public.v_transactions where is_spend is null$q$), '0');
  perform pg_temp.eq('spent_egp identity holds in every month', pg_temp.s(
    $q$select count(*)::text from public.v_monthly_totals
       where spent_egp is distinct from coalesce(card_egp,0) + coalesce(foreign_egp,0) + coalesce(cash_spent_egp,0)
                                        + coalesce(transfers_spent_egp,0) - coalesce(refunds_egp,0)
         and spent_egp is not null$q$), '0');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '032 PASS: % assertions, 0 FAIL', current_setting('live_check.n', true);
end $$;
rollback;
