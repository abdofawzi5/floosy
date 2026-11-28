-- Owner-only access: one signed-in Supabase Auth user (the owner) can read all bank data
-- and make the few writes the dashboard needs. anon still reads nothing; the Mac sync
-- (ingest / merchant_categories with the token) is unchanged.
--
-- Manual steps (done by the owner, never committed):
--   1. Supabase dashboard -> Authentication: disable new sign-ups and anonymous sign-ins,
--      then create the owner user by email only (login is by magic link).
--   2. In the SQL editor, store that user's id (paste the uuid exactly, lowercase):
--        insert into private.config (key, value) values ('owner_uid', '<uuid>')
--        on conflict (key) do update set value = excluded.value;
-- Until step 2 is done, is_owner() is false for everyone and every policy denies.
--
-- RLS is not forced: ingest() runs as the table owner and must bypass it.

-- ---------- who is the owner ----------
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    auth.uid()::text = (select value from private.config where key = 'owner_uid'),
    false);
$$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- ---------- grants (defense in depth, on top of RLS) ----------
revoke all on all tables in schema public from anon, authenticated;   -- tables and views
revoke all on all sequences in schema public from anon, authenticated;
-- Future objects: later migrations must grant explicitly.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
alter default privileges for role postgres revoke execute on functions from public;  -- PUBLIC's execute is a global default; a per-schema revoke cannot remove it

grant select on categories, rules, accounts, merchants, raw_sms, transactions, subscriptions
  to authenticated;
grant select on v_transactions, v_spending, v_monthly_summary, v_monthly_totals, v_review
  to authenticated;

grant update (category_id) on merchants to authenticated;
grant update (category_override, note) on transactions to authenticated;
grant insert (priority, pattern, category_id, note) on rules to authenticated;

-- ---------- policies (owner only; no delete, nothing for anon) ----------
create policy owner_select on categories    for select to authenticated using ((select public.is_owner()));
create policy owner_select on rules         for select to authenticated using ((select public.is_owner()));
create policy owner_select on accounts      for select to authenticated using ((select public.is_owner()));
create policy owner_select on merchants     for select to authenticated using ((select public.is_owner()));
create policy owner_select on raw_sms       for select to authenticated using ((select public.is_owner()));
create policy owner_select on transactions  for select to authenticated using ((select public.is_owner()));
create policy owner_select on subscriptions for select to authenticated using ((select public.is_owner()));

create policy owner_update on merchants for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_update on transactions for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

create policy owner_insert on rules for insert to authenticated
  with check ((select public.is_owner()));

-- ---------- rule inserts from the dashboard ----------
-- 002 revoked reapply_rules/rule_category from authenticated, so the rules trigger must run
-- as its owner. Trigger functions cannot be called over the API.
alter function rules_changed() security definer;
revoke all on function rules_changed() from public, anon, authenticated;
revoke execute on function merchants_categorise() from public, anon, authenticated;
