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
