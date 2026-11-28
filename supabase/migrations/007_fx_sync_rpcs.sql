-- 007: token-gated RPCs so the Mac sync can fill FX rates (EGP per 1 unit of a foreign currency).
--   * pending_fx_dates(token): (currency, day) pairs that still need a rate. Dates only.
--   * set_fx_rates(p): stores fetched rates on rows with no rate yet, and the month rate.
-- Works for any foreign currency, not only USD. A hand ('manual') rate always wins.
-- ingest() and merchant_categories() are not changed here.
-- Token check is fail-closed, same form as 008: empty/missing token, missing config row or a
-- mismatch all raise 'bad token'.

-- ---------- pending_fx_dates ----------
-- 1. Cairo dates of foreign rows without a rate: spending and flow rows (ATM, transfers, salary,
--    card repayments). Declined rows never count anywhere, so they are not fetched.
-- 2. USD month rate (used to show totals in USD): the last day of each month that has
--    transactions (today for the current month), unless that month has a manual row or an
--    api row already fetched on or after that day. So the current month refreshes daily and
--    a month whose rate was fetched mid-month is fetched again once it has ended.
-- Days before api_first_day are never listed: the rate API has no data for them, so those rows
-- stay pending (rate_pending) until the owner enters a rate by hand.
create function public.pending_fx_dates(token text) returns table (currency text, day date)
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  api_first_day constant date := '2024-03-02';  -- first day the rate API has data (earlier days 404)
begin
  if coalesce(token, '') = ''
     or token is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  return query
  select q.currency, q.day from (
  select t.currency::text as currency, (t.occurred_at at time zone 'Africa/Cairo')::date as day
  from public.transactions t
  where t.currency <> 'EGP' and t.fx_rate is null and t.kind <> 'declined'
  union
  select 'USD', m.target
  from (select distinct mm.month,
               least((mm.month + interval '1 month - 1 day')::date, today) as target
        from (select date_trunc('month', t.occurred_at at time zone 'Africa/Cairo')::date as month
              from public.transactions t) mm) m
  where not exists (
    select 1 from public.fx_rates f
    where f.currency = 'USD' and f.month = m.month
      and (f.source = 'manual' or (f.updated_at at time zone 'Africa/Cairo')::date >= m.target))
  ) q
  where q.day >= api_first_day
  order by 1, 2;
end $$;
revoke all on function public.pending_fx_dates(text) from public, authenticated;
grant execute on function public.pending_fx_dates(text) to anon;

-- ---------- set_fx_rates ----------
-- p = {token, rates: [{currency: 'USD', day: 'YYYY-MM-DD', egp_per_unit: number}]}, at most 1,000.
-- The whole call is rejected if any item is bad; nothing is written before every item is checked.
-- Only rows with no rate are filled, and a manual month row is never overwritten.
create function public.set_fx_rates(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  x jsonb; cur text; d date; r numeric; n int;
  n_rows int := 0; n_months int := 0;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if jsonb_typeof(p->'rates') is distinct from 'array' or jsonb_array_length(p->'rates') > 1000 then
    raise exception 'rates must be an array of at most 1000 items';
  end if;

  -- Validate everything first.
  for x in select e from jsonb_array_elements(p->'rates') e loop
    if jsonb_typeof(x) is distinct from 'object'
       or coalesce(x->>'currency', '') !~ '^[A-Z]{3}$' or x->>'currency' = 'EGP'
       or coalesce(x->>'day', '') !~ '^\d{4}-\d{2}-\d{2}$'
       or jsonb_typeof(x->'egp_per_unit') is distinct from 'number' then
      raise exception 'bad rate item';
    end if;
    d := (x->>'day')::date;  -- an impossible date (e.g. 2026-02-30) raises here
    r := (x->>'egp_per_unit')::numeric;
    if d > today then
      raise exception 'rate day is in the future';
    end if;
    -- USD bounds from the task; other currencies (e.g. JPY < 1 EGP, KWD > 100 EGP) get wider ones.
    if (x->>'currency' = 'USD' and r not between 1 and 1000)
       or (x->>'currency' <> 'USD' and r not between 0.001 and 10000) then
      raise exception 'rate out of range';
    end if;
  end loop;

  for x in select e from jsonb_array_elements(p->'rates') e loop
    cur := x->>'currency';
    d := (x->>'day')::date;
    r := round((x->>'egp_per_unit')::numeric, 8);  -- fx_rate / egp_per_unit are numeric(18,8)

    -- fx_rate is null: never touches a row that already has a rate, so manual wins.
    update public.transactions t set fx_rate = r, fx_source = 'api'
    where t.currency = cur and t.fx_rate is null
      and (t.occurred_at at time zone 'Africa/Cairo')::date = d;
    get diagnostics n = row_count;
    n_rows := n_rows + n;

    if d = today or extract(day from d + 1) = 1 then
      insert into public.fx_rates as f (currency, month, egp_per_unit, source)
      values (cur, date_trunc('month', d)::date, r, 'api')
      on conflict (currency, month) do update
        set egp_per_unit = excluded.egp_per_unit, source = 'api'
        where f.source <> 'manual';
      get diagnostics n = row_count;
      n_months := n_months + n;
    end if;
  end loop;

  return jsonb_build_object('rows_filled', n_rows, 'months_set', n_months);
end $$;
revoke all on function public.set_fx_rates(jsonb) from public, authenticated;
grant execute on function public.set_fx_rates(jsonb) to anon;
