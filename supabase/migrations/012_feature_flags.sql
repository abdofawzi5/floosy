-- 012: feature flags on the one-row settings table, shared by the web and the future mobile app.
-- NOT APPLIED by the task that wrote it (105). Applied after 011.
--
-- What changes and why:
--   * settings.features jsonb not null default '{}': a JSON object of flag -> boolean.
--     A missing key means off, so '{}' is "everything off".
--   * A check (public.valid_features, immutable SQL) allows only a JSON object whose keys are in the
--     fixed list below and whose values are booleans. Unknown keys, nulls, strings, numbers are refused.
--   * The owner may update features (column grant). 006's owner_update policy on settings already
--     covers every column, so no new policy. 006's settings_touch trigger keeps updated_at current.
--   * No new table. Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.
--
-- Flags (key: meaning):
--   checkin        Daily check-in: a short evening prompt to confirm today's spending.
--   worth_it       Worth it?: mark a purchase as worth it or not, and see the totals.
--   letter         Monthly letter: a short written summary of the month, shown on the 1st.
--   sub_watch      Subscription watch: flags price rises and subscriptions that look stopped.
--   cash_check     Cash check: compares cash you logged with cash you withdrew.
--   fees           Bank fees: shows fees and charges apart from your spending.
--   usd_view       US dollar view: show totals in US dollars using the saved monthly rates.
--   trip_tags      Trip tags: groups travel spending under a trip tag with its own total.
--   heatmap        Spending heatmap: a calendar that shades busy spending days.
--   left_today     Left today: how much you can still spend today within budget.
--   cash_shortcut  Cash shortcut: a quick "Add cash expense" button on every screen.
-- Adding a flag later = a new migration that replaces public.valid_features (create or replace)
-- with the longer list. Removing a flag needs the stored key cleared first, or the check fails.

create function public.valid_features(f jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(f) = 'object'
     and not exists (
       select 1 from jsonb_each(f) e
       where e.key not in ('checkin','worth_it','letter','sub_watch','cash_check','fees',
                           'usd_view','trip_tags','heatmap','left_today','cash_shortcut')
          or jsonb_typeof(e.value) <> 'boolean')
$$;
-- Pure check, no data access; authenticated keeps execute because the check runs as the updater.
revoke all on function public.valid_features(jsonb) from public, anon;
grant execute on function public.valid_features(jsonb) to authenticated;

alter table settings
  add column features jsonb not null default '{}'::jsonb
  constraint settings_features_check check (public.valid_features(features));

grant update (features) on settings to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select public.valid_features('{}'), public.valid_features('{"fees":true,"heatmap":false}'),
--          not public.valid_features('{"nope":true}'), not public.valid_features('{"fees":"yes"}'),
--          not public.valid_features('{"fees":null}'), not public.valid_features('[]');
