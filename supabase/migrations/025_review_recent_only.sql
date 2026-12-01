-- 025: Review lists only uncategorised merchants with a transaction in the last month.
-- Older ones stay uncategorised and drop out; when categorised later, their old transactions follow
-- (category comes from the merchant). Same columns/order as 020; tx_count, total_egp, example_sms stay all-time.
create or replace view public.v_review with (security_invoker = true) as
select m.id as merchant_id, count(t.id) filter (where t.kind = 'charge') tx_count,
       coalesce(sum(case when t.kind='charge' then t.amount when t.kind='refund' then -t.amount end)
                filter (where t.currency='EGP'), 0) total_egp,
       max(t.occurred_at)::date last_seen,
       (select body from public.raw_sms r where r.id = max(t.id)) example_sms
from public.merchants m
join public.transactions t on t.merchant_id = m.id and t.source = 'sms' and not t.hidden
where m.category_id = 'uncategorised' and m.category_source <> 'manual'
group by m.id
having max(t.occurred_at) >= now() - interval '1 month'
order by total_egp desc;
grant select on public.v_review to authenticated;
