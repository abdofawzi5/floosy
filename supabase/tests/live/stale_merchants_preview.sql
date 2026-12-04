-- Task 331: list stale merchants left behind by merges done before migration 031.
-- READ-ONLY: one select, no writes. Run as one execute_sql query.
-- It only SUGGESTS pairs (stale S -> keep K). The owner confirms each pair by hand;
-- task 335 then re-merges the confirmed ones. A merchant with no candidate is left alone.
-- Stale S = zero transactions (any source, hidden too) but has subscriptions or subscription_links rows.
-- Keep K = a different merchant with transactions, where: one id starts with the other
-- (case-insensitive), or ids match after dropping non-alphanumerics, or display names match.
-- link_conflicts = S links whose (currency, amount) already exists on K (the merge drops these).
with tx as (
  select merchant_id, count(*) n from public.transactions where merchant_id is not null group by 1
), subs as (
  select merchant_id, count(*) n from public.subscriptions where merchant_id is not null group by 1
), links as (
  select merchant_id, count(*) n from public.subscription_links where merchant_id is not null group by 1
), stale as (
  select m.id, m.display_name, coalesce(s.n, 0) subs, coalesce(l.n, 0) links
  from public.merchants m
  left join tx t on t.merchant_id = m.id
  left join subs s on s.merchant_id = m.id
  left join links l on l.merchant_id = m.id
  where t.merchant_id is null and (s.n > 0 or l.n > 0)
)
select
  s.id           as stale_id,
  s.display_name as stale_display_name,
  s.subs         as stale_subs,
  s.links        as stale_links,
  k.id           as keep_id,
  k.display_name as keep_display_name,
  t.n            as keep_tx,
  (select count(*) from public.subscription_links sl
    where sl.merchant_id = s.id
      and exists (select 1 from public.subscription_links kl
                  where kl.merchant_id = k.id
                    and kl.currency = sl.currency and kl.amount = sl.amount)) as link_conflicts
from stale s
join public.merchants k on k.id <> s.id
join tx t on t.merchant_id = k.id
where upper(k.id) like upper(s.id) || '%'
   or upper(s.id) like upper(k.id) || '%'
   or regexp_replace(upper(k.id), '[^A-Z0-9]', '', 'g') = regexp_replace(upper(s.id), '[^A-Z0-9]', '', 'g')
   or (s.display_name is not null and lower(k.display_name) = lower(s.display_name))
order by s.id, t.n desc;
