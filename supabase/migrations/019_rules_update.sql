-- 019: let the owner edit rules (needed by the MCP edit_rule tool).
-- NOT APPLIED by the task that wrote it (099 follow-up, review 102). Applying it is an owner step.
--
-- What changes and why:
--   * 003 granted only INSERT on rules, so an UPDATE is refused. This grants UPDATE on the four
--     editable columns (priority, pattern, category_id, note), like the other owner-edited tables.
--   * New owner_update policy on rules: only is_owner() may update, using and with check.
--   * The rules_changed trigger (001) is "after insert or update or delete ... for each statement",
--     and 003 made it security definer. So an update already re-runs reapply_rules(); no trigger change.
--   * Nothing granted to anon. No new table. ingest() is not changed.
-- Manual steps: none.

grant update (priority, pattern, category_id, note) on public.rules to authenticated;

create policy owner_update on public.rules for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- Self-check after applying (expect 1 row each, and no anon row):
--   select 1 from information_schema.column_privileges where table_name='rules' and privilege_type='UPDATE' and grantee='authenticated' and column_name='pattern';
--   select 1 from pg_policies where tablename='rules' and policyname='owner_update';
--   select 1 from information_schema.role_table_grants where table_name='rules' and grantee='anon';  -- expect 0 rows
