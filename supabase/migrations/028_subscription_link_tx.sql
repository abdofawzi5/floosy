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
