-- Live check for migration 029 (merge_merchants keeps transaction -> subscription links), task 281.
-- Needs 001..027 live (guard below checks 020, 021 and 027). 028 and 029 are embedded verbatim, in order, each
-- skipped when already live (028: transactions.subscription_link_id exists; 029: merge_merchants sets
-- app.sub_relinking); check_embed.py proves both are byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 029_check.sql 028_subscription_link_tx.sql 029_merge_keeps_sub_links.sql
-- ONE transaction, never commits: the first failed assertion raises '029 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '029 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and names, example.com domains, year 2000. Real rows are never read, printed or
-- changed (every query filters on ZZTEST ids or names), except: one expense category id is read (as 024_check);
-- the owner_uid and ingest_token config rows are replaced and the subscriptions rebuilt by the ingest() case;
-- 028's backfill updates every transaction when 028 is embedded. All inside this transaction (rollback restores).
-- Part 1 = 024_check's fixtures and assertions, unchanged, plus link state on its rows. Part 2 = two small merges
-- where the kept merchant ends with exactly one link (rule R1 links auto rows). owner = 00..a001, non-owner = 00..b002.
-- Link state is shown as '<tx id>=<link name or ->/<source>'.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.subscription_links') is null or to_regclass('public.account_tags') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'bank_values') then
    raise exception 'live guard: 001-027 are not live (020 bank_values, 021 subscription_links or 027 account_tags missing); apply them first';
  end if;
end $g$;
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
-- Fingerprint of the functions 029 must not change, taken after 028 and before 029; compared at the end.
select set_config('live_check.fp', (select string_agg(md5(pg_get_functiondef(p.oid)), ',' order by p.oid)
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
  ('merchant_categories', 'ingest', 'transactions_guard', 'transactions_sub_link', 'subscription_links_relink', 'sub_link_rule')), true);
do $mig$ begin
  if pg_get_functiondef('public.merge_merchants(text,text[])'::regprocedure) like '%app.sub_relinking%' then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 029:live', true); return; end if;
  execute $sql029$
-- 029: merge_merchants keeps each transaction's subscription link (stored since 028).
-- NOT APPLIED by the task that wrote it (281). Task 274 applies it after 028, after review 273, with the
-- owner's go-ahead.
--
-- What changed versus 024 and why:
--   * 024's step 3 deletes duplicate links (per currency and amount, the kept merchant's link wins). Since 028,
--     transactions store subscription_link_id, and 028's before-delete trigger turns every row on a deleted
--     link into 'auto' (D9: the subscription is gone). In a merge the subscription is not gone: the duplicate
--     is the same subscription as the winning link. So a hand-set ('manual') or Claude-set ('claude') link
--     was lost.
--   * Now: the losers and their winners are worked out once (same ordering as 024). Before the delete, the
--     'manual' and 'claude' rows on a losing link are repointed to its winner, source kept, with
--     app.sub_relinking = 'on' (so 028's transactions_sub_link keeps what is written and does not mark the
--     row 'manual'), then the flag goes back to 'off'. Rows of any merchant are repointed, not only merged
--     ones: a hand link from another merchant's row follows the same subscription.
--   * 'auto' rows are NOT repointed here; 028's triggers already give them the rule (R1) for the kept merchant:
--       - step 1 moves merchant_id to keep, so transactions_sub_link re-runs the rule on each moved auto row;
--       - an auto row still on a losing link gets the rule from subscription_links_unlink (before delete);
--       - when links move to keep, subscription_links_relink (after update of merchant_id) re-runs the rule on
--         all of keep's auto rows, so they see keep's final link count;
--       - when no link moves, keep's link count never changed (keep's links are never deleted), so the rule
--         results from step 1 and from the before-delete trigger are already final.
--   * Everything else is 024's body: validation, locks, app.merging, the other steps and the result json.
--
-- Grants and security as 024: security definer, search_path = '', revoke all from public, anon; execute to
--   authenticated (is_owner() refuses every non-owner). create or replace keeps them; they are repeated here.
--   Why a client cannot set app.sub_relinking: same reasoning as app.merging (024) and app.reapplying (001).
-- Manual steps: none.

create or replace function public.merge_merchants(keep text, merge text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  n_tx int; n_subs int; n_links int; n_drop int; n_del int;
  drop_ids bigint[]; win_ids bigint[];
begin
  if not coalesce(public.is_owner(), false) then
    raise exception 'merge_merchants: owner only' using errcode = '42501';
  end if;
  if keep is null or not exists (select 1 from public.merchants m where m.id = keep) then
    raise exception 'merge_merchants: the merchant to keep does not exist';
  end if;
  -- An empty array has no dimensions, so array_ndims is null for it.
  if merge is null or array_ndims(merge) is distinct from 1 or cardinality(merge) > 50 then
    raise exception 'merge_merchants: merge 1 to 50 merchants';
  end if;
  if exists (select 1 from unnest(merge) x where x is null) then
    raise exception 'merge_merchants: a merchant id is null';
  end if;
  if (select count(distinct x) from unnest(merge) x) <> cardinality(merge) then
    raise exception 'merge_merchants: a merchant id is repeated';
  end if;
  if keep = any(merge) then
    raise exception 'merge_merchants: the kept merchant is in the merge list';
  end if;
  if (select count(*) from public.merchants m where m.id = any(merge)) <> cardinality(merge) then
    raise exception 'merge_merchants: a merchant to merge does not exist';
  end if;

  perform 1 from public.merchants m where m.id = keep or m.id = any(merge) for update;
  perform set_config('app.merging', 'on', true);

  update public.transactions t set merchant_id = keep where t.merchant_id = any(merge);
  get diagnostics n_tx = row_count;

  update public.subscriptions s set merchant_id = keep where s.merchant_id = any(merge);
  get diagnostics n_subs = row_count;

  -- Per (currency, amount): the kept link first, then the newest merged link, then the lowest id.
  -- rn > 1 loses; win is the partition's first link.
  select array_agg(r.id), array_agg(r.win) into drop_ids, win_ids
  from (select x.id, row_number() over w as rn, first_value(x.id) over w as win
        from public.subscription_links x
        where x.merchant_id = keep or x.merchant_id = any(merge)
        window w as (partition by x.currency, x.amount
                     order by (x.merchant_id = keep) desc, x.updated_at desc, x.id)) r
  where r.rn > 1;

  -- 029: hand and Claude links follow the winner, source kept (auto rows: see the header).
  perform set_config('app.sub_relinking', 'on', true);
  update public.transactions t set subscription_link_id = d.win
  from unnest(drop_ids, win_ids) d(id, win)
  where t.subscription_link_id = d.id and t.subscription_link_source <> 'auto';
  perform set_config('app.sub_relinking', 'off', true);

  delete from public.subscription_links l where l.id = any(drop_ids);
  get diagnostics n_drop = row_count;

  update public.subscription_links l set merchant_id = keep where l.merchant_id = any(merge);
  get diagnostics n_links = row_count;

  delete from public.merchants m where m.id = any(merge);
  get diagnostics n_del = row_count;

  perform set_config('app.merging', 'off', true);
  return jsonb_build_object('moved_tx', n_tx, 'moved_subs', n_subs, 'moved_links', n_links,
                            'dropped_links', n_drop, 'deleted', n_del);
end $$;
revoke all on function public.merge_merchants(text, text[]) from public, anon;
grant execute on function public.merge_merchants(text, text[]) to authenticated;
$sql029$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 029:embedded', true);
end $mig$;
insert into private.config (key, value) values ('ingest_token', 'zztest-token') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
-- ===== part 1 fixtures (024_check) =====
-- K = kept, A and B = merged, O = other (untouched), E = empty (no transactions)
insert into public.accounts (id, bank, type) values ('ZZTEST:0245', 'ZZTEST', 'credit card') on conflict (id) do nothing;
insert into public.merchants (id) values ('ZZTEST MM K'), ('ZZTEST MM A'), ('ZZTEST MM B'), ('ZZTEST MM O'), ('ZZTEST MM E');
select set_config('live_check.cat', (select id from public.categories where type = 'expense' order by id limit 1), true);
update public.merchants set display_name = 'ZZTEST Kept', app_domain = 'keep.example.com',
       category_id = current_setting('live_check.cat') where id = 'ZZTEST MM K';
update public.merchants set logo_data = 'data:image/png;base64,AAAA' where id = 'ZZTEST MM K';
update public.merchants set display_name = 'ZZTEST A name', app_domain = 'a.example.com' where id = 'ZZTEST MM A';
insert into public.raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-05-10 10:00+00', 'ZZTEST', 'Made-up SMS ' || id, true
  from unnest(array['zztest-mm-s1', 'zztest-mm-s2', 'zztest-mm-s3', 'zztest-mm-s4', 'zztest-mm-s5']) id;
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-mm-s1', '2000-05-10 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 100, 'ZZTEST MM A'),
  ('zztest-mm-s2', '2000-05-11 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 50,  'ZZTEST MM B'),
  ('zztest-mm-s3', '2000-05-12 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 10,  'ZZTEST MM K'),
  ('zztest-mm-s4', '2000-05-12 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 7,   'ZZTEST MM O'),
  ('zztest-mm-s5', '2000-05-13 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge', 'EGP', 999, 'ZZTEST MM A');
update public.transactions set hidden = true where id = 'zztest-mm-s5';  -- hidden: moves, but never counts
insert into public.transactions (id, source, kind, currency, occurred_at, amount, description, category_override, account_id, merchant_id)
  values ('zztest-mm-m1', 'manual', 'charge', 'EGP', '2000-05-14 10:00+00', 30, 'ZZTEST manual', current_setting('live_check.cat'), 'ZZTEST:0245', 'ZZTEST MM A');
insert into public.transactions (source, kind, currency, occurred_at, amount, account_id, merchant_id, statement_ref, statement_batch)
  values ('statement', 'charge', 'EGP', '2000-05-15 10:00+00', 20, 'ZZTEST:0245', 'ZZTEST MM B', 'ZZTEST:zz-mm-1', gen_random_uuid());
insert into public.subscriptions (id, merchant_id, currency, amount) values
  ('zztest-mm-sub-a', 'ZZTEST MM A', 'USD', 5), ('zztest-mm-sub-b', 'ZZTEST MM B', 'USD', 6);
-- links, in id order: kept (USD 5); A loses to it; newest merged wins (USD 7); B alone (USD 9); tie on updated_at -> lowest id (USD 11)
insert into public.subscription_links (merchant_id, currency, amount, name, updated_at) values
  ('ZZTEST MM K', 'USD', 5,  'ZZTEST MM L k5',     '2000-01-01'),
  ('ZZTEST MM A', 'USD', 5,  'ZZTEST MM L a5',     '2000-06-01'),
  ('ZZTEST MM A', 'USD', 7,  'ZZTEST MM L a7 new', '2000-01-02'),
  ('ZZTEST MM B', 'USD', 7,  'ZZTEST MM L b7 old', '2000-01-01'),
  ('ZZTEST MM B', 'USD', 9,  'ZZTEST MM L b9',     '2000-01-01'),
  ('ZZTEST MM A', 'USD', 11, 'ZZTEST MM L a11',    '2000-01-03'),
  ('ZZTEST MM B', 'USD', 11, 'ZZTEST MM L b11',    '2000-01-03');
-- 029: hand and Claude links on dropped (a5, b7 old, b11) and moved (a7 new) links; K's own row is auto on k5
update public.transactions set subscription_link_id = (select id from public.subscription_links where name = 'ZZTEST MM L a5') where id = 'zztest-mm-s1';
update public.transactions set subscription_link_id = (select id from public.subscription_links where name = 'ZZTEST MM L b7 old'),
       subscription_link_source = 'claude' where id = 'zztest-mm-s2';
update public.transactions set subscription_link_id = (select id from public.subscription_links where name = 'ZZTEST MM L b11') where id = 'zztest-mm-s4';
update public.transactions set subscription_link_id = (select id from public.subscription_links where name = 'ZZTEST MM L a7 new') where id = 'zztest-mm-m1';
-- ===== part 2 fixtures =====
-- R = kept with link r3, S = merged with link s3 (same amount: s3 is dropped, no link moves);
-- P = kept with no link, Q = merged with link q4 (q4 moves to P)
insert into public.merchants (id) values ('ZZTEST SK R'), ('ZZTEST SK S'), ('ZZTEST SK P'), ('ZZTEST SK Q');
insert into public.subscription_links (merchant_id, currency, amount, name) values
  ('ZZTEST SK R', 'USD', 3, 'ZZTEST SK L r3'), ('ZZTEST SK S', 'USD', 3, 'ZZTEST SK L s3'), ('ZZTEST SK Q', 'USD', 4, 'ZZTEST SK L q4');
insert into public.raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-05-20 10:00+00', 'ZZTEST', 'Made-up SMS ' || id, true
  from unnest(array['zztest-sk-r1', 'zztest-sk-sa', 'zztest-sk-sm', 'zztest-sk-sc', 'zztest-sk-sx', 'zztest-sk-p1', 'zztest-sk-q1']) id;
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-sk-r1', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge',   'USD', 3,  'ZZTEST SK R'),
  ('zztest-sk-sa', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge',   'USD', 3,  'ZZTEST SK S'),
  ('zztest-sk-sm', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge',   'USD', 3,  'ZZTEST SK S'),
  ('zztest-sk-sc', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'refund',   'USD', 3,  'ZZTEST SK S'),
  ('zztest-sk-sx', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'atm',      'EGP', 50, 'ZZTEST SK S'),
  ('zztest-sk-p1', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'charge',   'USD', 4,  'ZZTEST SK P'),
  ('zztest-sk-q1', '2000-05-20 10:00+00', 'ZZTEST', 'ZZTEST:0245', 'declined', 'USD', 4,  'ZZTEST SK Q');
update public.transactions set subscription_link_source = 'manual' where id = 'zztest-sk-sm';  -- keeps its auto link s3
update public.transactions set subscription_link_source = 'claude' where id = 'zztest-sk-sc';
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
-- mm: the merge_merchants call for keep and a merge-array literal
create function pg_temp.mm(p_keep text, p_merge text) returns text language sql as $f$
  select format('select public.merge_merchants(%s, %s)::text', coalesce(quote_literal(p_keep), 'null'), p_merge) $f$;
-- snap: every ZZTEST MM merchant, transaction, subscription and link with its merchant (to prove "changed nothing")
create function pg_temp.snap() returns text language sql as $f$
  select concat_ws(' | ',
    (select string_agg(id, ',' order by id) from public.merchants where id like 'ZZTEST MM %'),
    (select string_agg(coalesce(statement_ref, id) || '=' || merchant_id, ',' order by coalesce(statement_ref, id) collate "C") from public.transactions where id like 'zztest-mm-%' or statement_ref = 'ZZTEST:zz-mm-1'),
    (select string_agg(id || '=' || merchant_id, ',' order by id) from public.subscriptions where id like 'zztest-mm-%'),
    (select string_agg(name || '=' || merchant_id, ',' order by name) from public.subscription_links where name like 'ZZTEST MM L %')) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '029 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:42501' for a permission error)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '029 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- links: link state of every ZZTEST MM (p = 'mm') or ZZTEST SK (p = 'sk') transaction
create function pg_temp.links(p text) returns text language sql as $f$
  select string_agg(coalesce(t.statement_ref, t.id) || '=' || coalesce(l.name, '-') || '/' || t.subscription_link_source, ','
                    order by coalesce(t.statement_ref, t.id) collate "C")
  from public.transactions t left join public.subscription_links l on l.id = t.subscription_link_id
  where t.id like 'zztest-' || p || '-%' or (p = 'mm' and t.statement_ref = 'ZZTEST:zz-mm-1') $f$;

do $$
declare
  before text := pg_temp.snap();
  links_before text := pg_temp.links('mm');
  k_before text;
  vm_want text;
begin
  -- ===== shape and grants (024, unchanged by 029) =====
  perform pg_temp.eq('merge_merchants is security definer with search_path empty', pg_temp.s(
    $q$select (prosecdef and proconfig = array['search_path=""'])::text from pg_proc where oid = 'public.merge_merchants(text,text[])'::regprocedure$q$), 'true');
  perform pg_temp.eq('merge_merchants: execute for authenticated only', pg_temp.s(
    $q$select (has_function_privilege('authenticated', 'public.merge_merchants(text,text[])', 'execute')
       and not has_function_privilege('anon', 'public.merge_merchants(text,text[])', 'execute')
       and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.merge_merchants(text,text[])'::regprocedure and a.grantee = 0))::text$q$), 'true');
  perform pg_temp.eq('merge_merchants: one function, same signature and result type', pg_temp.s(
    $q$select string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') ' || format_type(p.prorettype, null), ',') from pg_proc p
       where p.pronamespace = 'public'::regnamespace and p.proname = 'merge_merchants'$q$), 'merge_merchants(keep text, merge text[]) jsonb');
  perform pg_temp.eq('v_merchants is security_invoker', pg_temp.s(
    $q$select ('security_invoker=true' = any(reloptions))::text from pg_class where oid = 'public.v_merchants'::regclass$q$), 'true');
  perform pg_temp.eq('v_merchants: select for authenticated only', pg_temp.s(
    $q$select (has_table_privilege('authenticated', 'public.v_merchants', 'select')
       and not has_table_privilege('anon', 'public.v_merchants', 'select')
       and (select count(*) from information_schema.role_table_grants where table_name = 'v_merchants' and grantee in ('anon', 'PUBLIC')) = 0)::text$q$), 'true');
  perform pg_temp.eq('v_merchants columns', pg_temp.s(
    $q$select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = 'public.v_merchants'::regclass and attnum > 0$q$),
    'id,display_name,category_id,category_source,app_domain,logo_data,tx_count,spent_egp,last_seen');

  -- ===== link state before the merge (proves the fixtures) =====
  perform pg_temp.eq('part 1 links before the merge', links_before,
    'ZZTEST:zz-mm-1=-/auto,zztest-mm-m1=ZZTEST MM L a7 new/manual,zztest-mm-s1=ZZTEST MM L a5/manual,zztest-mm-s2=ZZTEST MM L b7 old/claude,'
    'zztest-mm-s3=ZZTEST MM L k5/auto,zztest-mm-s4=ZZTEST MM L b11/manual,zztest-mm-s5=-/auto');
  perform pg_temp.eq('part 2 links before the merges', pg_temp.links('sk'),
    'zztest-sk-p1=-/auto,zztest-sk-q1=ZZTEST SK L q4/auto,zztest-sk-r1=ZZTEST SK L r3/auto,zztest-sk-sa=ZZTEST SK L s3/auto,'
    'zztest-sk-sc=ZZTEST SK L s3/claude,zztest-sk-sm=ZZTEST SK L s3/manual,zztest-sk-sx=-/auto');

  -- ===== v_merchants before the merge =====
  perform pg_temp.eq('merchant with no transactions: tx_count 0, spent 0, last_seen null', pg_temp.o(
    $q$select (tx_count = 0 and spent_egp = 0 and last_seen is null)::text from public.v_merchants where id = 'ZZTEST MM E'$q$), 'true');
  perform pg_temp.eq('hidden row not counted (A: s1 + manual)', pg_temp.o(
    $q$select tx_count || '/' || spent_egp || '/' || last_seen from public.v_merchants where id = 'ZZTEST MM A'$q$), '2/130.00/2000-05-14');
  perform pg_temp.eq('non-owner reads 0 v_merchants rows', pg_temp.x('select count(*) from public.v_merchants'), '0');
  perform pg_temp.starts('anon cannot read v_merchants', pg_temp.a('select count(*) from public.v_merchants'), 'ERR:42501');
  vm_want := pg_temp.o($q$select sum(tx_count) || '/' || sum(spent_egp) || '/' || max(last_seen) from public.v_merchants where id in ('ZZTEST MM K', 'ZZTEST MM A', 'ZZTEST MM B')$q$);
  k_before := pg_temp.s($q$select concat_ws('/', display_name, category_id, category_source, app_domain, logo_data) from public.merchants where id = 'ZZTEST MM K'$q$);

  -- ===== refused callers and bad input: each raises and changes nothing =====
  perform pg_temp.starts('anon refused', pg_temp.a(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A']$a$)), 'ERR:42501');
  perform pg_temp.starts('non-owner refused', pg_temp.x(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A']$a$)), 'ERR:42501:merge_merchants: owner only');
  perform pg_temp.starts('null keep', pg_temp.o(pg_temp.mm(null, $a$array['ZZTEST MM A']$a$)), 'ERR:P0001:merge_merchants: the merchant to keep');
  perform pg_temp.starts('unknown keep', pg_temp.o(pg_temp.mm('ZZTEST MM NOPE', $a$array['ZZTEST MM A']$a$)), 'ERR:P0001:merge_merchants: the merchant to keep');
  perform pg_temp.starts('null array', pg_temp.o(pg_temp.mm('ZZTEST MM K', 'null::text[]')), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('empty array', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$'{}'::text[]$a$)), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('51 ids', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array(select 'ZZTEST MM X' || g from generate_series(1, 51) g)$a$)), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('two-dimensional array', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array[['ZZTEST MM A'], ['ZZTEST MM B']]$a$)), 'ERR:P0001:merge_merchants: merge 1 to 50');
  perform pg_temp.starts('null element', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', null]$a$)), 'ERR:P0001:merge_merchants: a merchant id is null');
  perform pg_temp.starts('duplicate id', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM A']$a$)), 'ERR:P0001:merge_merchants: a merchant id is repeated');
  perform pg_temp.starts('keep in merge', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM K']$a$)), 'ERR:P0001:merge_merchants: the kept merchant');
  perform pg_temp.starts('unknown merge id', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM NOPE']$a$)), 'ERR:P0001:merge_merchants: a merchant to merge');
  perform pg_temp.eq('bad calls changed nothing', pg_temp.snap(), before);
  perform pg_temp.eq('bad calls changed no link', pg_temp.links('mm'), links_before);
  perform pg_temp.eq('app.merging not left on by a failed call', coalesce(current_setting('app.merging', true), ''), '');
  perform pg_temp.eq('app.sub_relinking not left on by a failed call', (coalesce(current_setting('app.sub_relinking', true), '') <> 'on')::text, 'true');  -- '' or 'off': link triggers in the fixtures already set it 'off'

  -- ===== good merge (as owner) =====
  perform pg_temp.eq('merge result counts', pg_temp.o(pg_temp.mm('ZZTEST MM K', $a$array['ZZTEST MM A', 'ZZTEST MM B']$a$)),
    '{"moved_tx": 5, "moved_subs": 2, "moved_links": 3, "dropped_links": 3, "deleted": 2}'::jsonb::text);
  perform pg_temp.eq('app.merging is off after the merge', current_setting('app.merging', true), 'off');
  perform pg_temp.eq('app.sub_relinking is off after the merge', current_setting('app.sub_relinking', true), 'off');
  perform pg_temp.eq('everything moved, merged merchants deleted, links by the collision rule', pg_temp.snap(), concat_ws(' | ',
    'ZZTEST MM E,ZZTEST MM K,ZZTEST MM O',
    'ZZTEST:zz-mm-1=ZZTEST MM K,zztest-mm-m1=ZZTEST MM K,zztest-mm-s1=ZZTEST MM K,zztest-mm-s2=ZZTEST MM K,zztest-mm-s3=ZZTEST MM K,zztest-mm-s4=ZZTEST MM O,zztest-mm-s5=ZZTEST MM K',
    'zztest-mm-sub-a=ZZTEST MM K,zztest-mm-sub-b=ZZTEST MM K',
    'ZZTEST MM L a11=ZZTEST MM K,ZZTEST MM L a7 new=ZZTEST MM K,ZZTEST MM L b9=ZZTEST MM K,ZZTEST MM L k5=ZZTEST MM K'));
  perform pg_temp.eq('kept link wins over a newer merged link', pg_temp.s(
    $q$select string_agg(name, ',') from public.subscription_links where merchant_id = 'ZZTEST MM K' and currency = 'USD' and amount = 5$q$), 'ZZTEST MM L k5');
  -- 029: manual on a5 -> k5, claude on b7 old -> a7 new, other merchant's manual on b11 -> a11, manual on moved a7 new kept;
  -- auto rows: K now has 4 links, so the rule links none (k5 is dropped from s3)
  perform pg_temp.eq('links after the merge: hand and Claude links follow the winner, source kept; auto rows by the rule', pg_temp.links('mm'),
    'ZZTEST:zz-mm-1=-/auto,zztest-mm-m1=ZZTEST MM L a7 new/manual,zztest-mm-s1=ZZTEST MM L k5/manual,zztest-mm-s2=ZZTEST MM L a7 new/claude,'
    'zztest-mm-s3=-/auto,zztest-mm-s4=ZZTEST MM L a11/manual,zztest-mm-s5=-/auto');
  perform pg_temp.eq('SMS edits untouched by the move (bank_values empty)', pg_temp.s(
    $q$select count(*) from public.transactions where id like 'zztest-mm-s%' and bank_values <> '{}'$q$), '0');
  perform pg_temp.eq('kept merchant fields unchanged', pg_temp.s(
    $q$select concat_ws('/', display_name, category_id, category_source, app_domain, logo_data) from public.merchants where id = 'ZZTEST MM K'$q$), k_before);
  perform pg_temp.eq('v_merchants: kept totals = sum of the old ones', pg_temp.o(
    $q$select tx_count || '/' || spent_egp || '/' || last_seen from public.v_merchants where id = 'ZZTEST MM K'$q$), vm_want);
  perform pg_temp.eq('v_merchants: merged merchants gone', pg_temp.o(
    $q$select count(*) from public.v_merchants where id in ('ZZTEST MM A', 'ZZTEST MM B')$q$), '0');

  -- ===== part 2: the kept merchant ends with exactly one link =====
  perform pg_temp.eq('merge S into R (s3 dropped, no link moves)', pg_temp.o(pg_temp.mm('ZZTEST SK R', $a$array['ZZTEST SK S']$a$)),
    '{"moved_tx": 4, "moved_subs": 0, "moved_links": 0, "dropped_links": 1, "deleted": 1}'::jsonb::text);
  perform pg_temp.eq('merge Q into P (q4 moves to P)', pg_temp.o(pg_temp.mm('ZZTEST SK P', $a$array['ZZTEST SK Q']$a$)),
    '{"moved_tx": 1, "moved_subs": 0, "moved_links": 1, "dropped_links": 0, "deleted": 1}'::jsonb::text);
  perform pg_temp.eq('part 2 links: manual and claude kept on the winner; auto rows follow the kept merchant''s one link; atm none', pg_temp.links('sk'),
    'zztest-sk-p1=ZZTEST SK L q4/auto,zztest-sk-q1=ZZTEST SK L q4/auto,zztest-sk-r1=ZZTEST SK L r3/auto,zztest-sk-sa=ZZTEST SK L r3/auto,'
    'zztest-sk-sc=ZZTEST SK L r3/claude,zztest-sk-sm=ZZTEST SK L r3/manual,zztest-sk-sx=-/auto');

  -- ===== guard still freezes SMS and statement rows outside a merge =====
  perform pg_temp.starts('owner cannot change an SMS merchant_id', pg_temp.o(
    $q$update public.transactions set merchant_id = 'ZZTEST MM O' where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change an SMS amount', pg_temp.o(
    $q$update public.transactions set amount = 1 where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change an SMS date', pg_temp.o(
    $q$update public.transactions set occurred_at = occurred_at - interval '1 day' where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change an SMS currency', pg_temp.o(
    $q$update public.transactions set currency = 'USD' where id = 'zztest-mm-s1'$q$), 'ERR:P0001:SMS transactions:');
  perform pg_temp.starts('owner cannot change a statement merchant_id', pg_temp.o(
    $q$update public.transactions set merchant_id = 'ZZTEST MM O' where statement_ref = 'ZZTEST:zz-mm-1'$q$), 'ERR:P0001:bank transactions are read-only');
  perform pg_temp.eq('owner can still move a manual row', pg_temp.o(
    $q$with r as (update public.transactions set merchant_id = 'ZZTEST MM O' where id = 'zztest-mm-m1' returning 1) select count(*) from r$q$), '1');

  -- ===== nothing else changed =====
  perform pg_temp.eq('029 changes no other function (ingest, guard, 028 rule and triggers, merchant_categories)', (
    select string_agg(md5(pg_get_functiondef(p.oid)), ',' order by p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('merchant_categories', 'ingest', 'transactions_guard', 'transactions_sub_link', 'subscription_links_relink', 'sub_link_rule')),
    current_setting('live_check.fp', true));
  perform pg_temp.eq('ingest(): definer, search_path public, execute for anon only', pg_temp.s(
    $q$select (prosecdef and proconfig = array['search_path=public']
       and has_function_privilege('anon', 'public.ingest(jsonb)', 'execute')
       and not has_function_privilege('authenticated', 'public.ingest(jsonb)', 'execute')
       and not exists (select 1 from aclexplode(proacl) a where a.grantee = 0))::text
       from pg_proc where oid = 'public.ingest(jsonb)'::regprocedure$q$), 'true');

  -- ===== review 246 M1: the next sync still names the merged-away merchant in subscriptions =====
  perform pg_temp.starts('ingest() as anon with only subscriptions for a merged-away id succeeds', pg_temp.a(
    $q$select public.ingest('{"token":"zztest-token","subscriptions":[
         {"id":"zztest-mm-sub-a2","merchant_id":"ZZTEST MM A","cycle":"Monthly","currency":"USD","amount":"5","status":"active"}]}'::jsonb)::text$q$), '{');
  perform pg_temp.eq('merged-away merchant re-created, empty', pg_temp.o(
    $q$select concat_ws('/', display_name, coalesce(app_domain, '-'), tx_count, spent_egp) from public.v_merchants where id = 'ZZTEST MM A'$q$),
    'ZZTEST MM A/-/0/0');
  perform pg_temp.eq('subscription stored under the re-created id', pg_temp.s(
    $q$select merchant_id from public.subscriptions where id = 'zztest-mm-sub-a2'$q$), 'ZZTEST MM A');
  perform pg_temp.eq('merged transactions stay on the kept merchant', pg_temp.s(
    $q$select count(*) from public.transactions where merchant_id = 'ZZTEST MM A'$q$), '0');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '029 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
