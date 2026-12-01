-- 021: owner-owned subscription links: the owner's name, plan, price, cycle and next renewal for a
-- detected subscription, or for an App Store subscription that has no SMS charge yet.
-- NOT APPLIED by the task that wrote it (191). Task 193 applies it, after 020, with the owner's go-ahead.
--
-- Why a new table and not columns on subscriptions:
--   * ingest() deletes and rebuilds subscriptions on every sync (001), so owner data there would be lost.
--   * Every App Store charge has the same merchant (the Apple bill descriptor); the Mac sync splits it
--     into one subscriptions row per amount. So a link matches a subscriptions row on
--     (merchant_id, currency, amount), not on the merchant alone.
--     shortcut: a price change stops the match until the link amount is updated; upgrade to a price
--     history only if this happens often.
--   * merchant_id null = an App Store subscription with no SMS yet (shown from the link alone).
--
-- Columns: id; merchant_id (FK merchants, nullable); currency (3 upper letters); amount (> 0, the
-- current price); name (1..80, trimmed, no control chars); plan (same rule, optional); cycle (fixed
-- list, optional: null = use the detected cycle); next_renewal (optional); app_domain (same check as
-- 010, optional, for the logo); note (optional, at most 500 chars); updated_at (trigger-kept).
-- One link per detected subscription: unique (merchant_id, currency, amount) where merchant_id is not null.
--
-- RLS on, owner-only select/insert/update/delete via (select public.is_owner()).
-- Column grants: select, delete; insert and update only on the owner-editable columns (not id,
-- not updated_at). Nothing granted to anon. ingest() and the sync token RPCs are not changed.
-- Manual steps: none.

create table public.subscription_links (
  id           bigint generated always as identity primary key,
  merchant_id  text references public.merchants(id),
  currency     text not null check (currency ~ '^[A-Z]{3}$'),
  amount       numeric(14,2) not null check (amount > 0),
  name         text not null check (char_length(name) between 1 and 80
                                    and name = btrim(name) and name !~ '[[:cntrl:]]'),
  plan         text check (plan is null or (char_length(plan) between 1 and 80
                                    and plan = btrim(plan) and plan !~ '[[:cntrl:]]')),
  cycle        text check (cycle is null or cycle in ('Weekly','Monthly','Quarterly','Half-yearly','Yearly')),
  next_renewal date,
  app_domain   text check (app_domain is null
                           or (char_length(app_domain) <= 253
                               and app_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$')),
  note         text check (note is null or char_length(note) <= 500),
  updated_at   timestamptz not null default now()
);

create unique index subscription_links_match on public.subscription_links (merchant_id, currency, amount)
  where merchant_id is not null;

alter table public.subscription_links enable row level security;

revoke all on public.subscription_links from anon, authenticated;  -- 003 default privileges already do this; explicit for clarity
grant select, delete on public.subscription_links to authenticated;
grant insert (merchant_id, currency, amount, name, plan, cycle, next_renewal, app_domain, note)
  on public.subscription_links to authenticated;
grant update (merchant_id, currency, amount, name, plan, cycle, next_renewal, app_domain, note)
  on public.subscription_links to authenticated;

create policy owner_select on public.subscription_links for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.subscription_links for insert to authenticated
  with check ((select public.is_owner()));
create policy owner_update on public.subscription_links for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_delete on public.subscription_links for delete to authenticated
  using ((select public.is_owner()));

-- updated_at is not in the update grant; touch_updated_at() is from 006.
create trigger subscription_links_touch before update on public.subscription_links
  for each row execute function public.touch_updated_at();
