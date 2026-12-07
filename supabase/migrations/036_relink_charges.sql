-- 036: Review can link reviewed charges to an app (task 449).
-- NOT APPLIED by the task that wrote it (449). The main session applies it with Supabase MCP apply_migration.
--
-- What changes and why:
--   * Bug: Review's "Link N charges to <app>" (and "not this, a normal transaction") updated transactions from
--     the client. The charges are reviewed (034 backfill), so transactions_z_reviewed_lock raised
--     'transaction is reviewed'. Owner decision: Review may set the subscription link on a reviewed charge
--     only while the charge is still automatic and unlinked. Nothing else on a reviewed row may change.
--   * relink_charges(p_ids text[], p_link bigint) returns int (rows written):
--       - security definer, search_path = '', is_owner() first (same check as merge_merchants and
--         delete_statement_batch; raises 42501 otherwise);
--       - p_link not null must exist in subscription_links, else raises; null = "a normal transaction";
--       - sets app.sub_relinking on (transaction-local), writes subscription_link_id = p_link and
--         subscription_link_source = 'manual' only where source = 'auto' and the link is null, sets it off.
--   * Why the lock lets this through with no change to it: inside the function current_user is the function
--     owner (sys), app.sub_relinking is on, and the diff is only the two link columns. transactions_guard
--     writes no other column here (bank_values is reset to old, bank on an sms/manual row is the same value),
--     and transactions_sub_link returns NEW unchanged while app.sub_relinking is on.
--   * Grants: execute to authenticated only; revoked from public and anon.
--
-- Not changed: the lock (034), transactions_guard, transactions_sub_link, subscription_links_relink, policies,
--   column grants. A client update of the link on a reviewed row is still locked.
-- Manual steps: none.

create function public.relink_charges(p_ids text[], p_link bigint) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not coalesce((select public.is_owner()), false) then
    raise exception 'relink_charges: owner only' using errcode = '42501';
  end if;
  if p_link is not null and not exists (select 1 from public.subscription_links l where l.id = p_link) then
    raise exception 'relink_charges: the subscription link does not exist';
  end if;
  perform set_config('app.sub_relinking', 'on', true);
  update public.transactions t
     set subscription_link_id = p_link, subscription_link_source = 'manual'
   where t.id = any(p_ids) and t.subscription_link_source = 'auto' and t.subscription_link_id is null;
  get diagnostics n = row_count;
  perform set_config('app.sub_relinking', 'off', true);
  return n;
end $$;
revoke all on function public.relink_charges(text[], bigint) from public, anon;
grant execute on function public.relink_charges(text[], bigint) to authenticated;
