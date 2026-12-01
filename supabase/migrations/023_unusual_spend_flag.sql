-- 023: new feature flag `unusual_spend` (Unusual spending), shared by the web and the future mobile app.
-- Written by task 226; APPLIED 2026-12-01 after review 229 with the owner's go-ahead (self-check below: all true; anon has no execute).
--
-- What changes and why:
--   * public.valid_features gets the 012 key list plus `unusual_spend`
--     (create or replace, as 012 says a later flag must do). The settings_features_check constraint keeps
--     calling it by name, so it picks up the new list with no table change.
--   * Grants are re-stated exactly as in 012 (pure check; authenticated keeps execute, anon and public have none).
--   * No RLS, no new table, no ingest() or token change.
-- Manual steps: none.
--
-- Flag (key: meaning):
--   unusual_spend  Unusual spending: points out categories well above their usual level for this point in the month.

create or replace function public.valid_features(f jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(f) = 'object'
     and not exists (
       select 1 from jsonb_each(f) e
       where e.key not in ('checkin','worth_it','letter','sub_watch','cash_check','fees',
                           'usd_view','trip_tags','heatmap','left_today','cash_shortcut','unusual_spend')
          or jsonb_typeof(e.value) <> 'boolean')
$$;
revoke all on function public.valid_features(jsonb) from public, anon;
grant execute on function public.valid_features(jsonb) to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select public.valid_features('{}'), public.valid_features('{"fees":true,"heatmap":false}'),
--          public.valid_features('{"unusual_spend":true}'),
--          not public.valid_features('{"nope":true}'), not public.valid_features('{"unusual_spend":"yes"}'),
--          not public.valid_features('[]');
