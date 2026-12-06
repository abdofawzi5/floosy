-- 033: the owner can mark a merchant "not a subscription" (task 433).
--
-- What changes and why:
--   * The sync rebuilds `subscriptions` from SMS on every run, so deleting a wrong row does not stick.
--     merchants.not_subscription (default false) is the owner's lasting "no": the web hides
--     subscriptions of flagged merchants (one filter in web/src/services/subscriptionsData.ts).
--     The sync keeps writing the row; ingest() is NOT changed. subscription_links are never hidden.
--   * v_merchants: 024's body, same columns, same order, plus not_subscription appended at the end
--     (the merchant edit dialog reads it).
--   * Grants: authenticated may update only this new column (column grant, like 010's display_name,
--     app_domain). RLS unchanged. Manual steps: none.

alter table public.merchants add column not_subscription boolean not null default false;

grant update (not_subscription) on public.merchants to authenticated;

-- ---------- v_merchants: 024's body, plus not_subscription ----------
create or replace view public.v_merchants with (security_invoker = true) as
select m.id, m.display_name, m.category_id, m.category_source, m.app_domain, m.logo_data,
       count(t.id) as tx_count,
       coalesce(sum(t.spend_amount), 0) as spent_egp,
       (max(t.occurred_at) at time zone 'Africa/Cairo')::date as last_seen,
       m.not_subscription
from public.merchants m
left join public.v_transactions t on t.merchant_id = m.id
group by m.id;
revoke all on public.v_merchants from public, anon;
grant select on public.v_merchants to authenticated;
