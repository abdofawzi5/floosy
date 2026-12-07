-- 035: a hidden transaction is never reviewed (task 447 fix, owner decision).
-- NOT APPLIED by the task that wrote it. The main session applies it with Supabase MCP apply_migration.
-- Hidden rows cannot be edited or unhidden from the web while reviewed (034 lock), so: unmark them and forbid the pair.
-- The backfill update is an unmark with no other change, which the 034 lock allows (diff is empty).
-- Manual steps: none.

update public.transactions set reviewed = false where hidden and reviewed;

alter table public.transactions
  add constraint transactions_hidden_not_reviewed check (not (hidden and reviewed));
