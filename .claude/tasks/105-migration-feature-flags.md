# 105 — Migration 012: feature flags on settings

- **Role:** executor
- **Complexity:** complex   → model: opus (grants and policies: opus)
- **Status:** done (file written, not applied)
- **Depends on:** 083 (migration 011 file exists, so this is numbered 012)
- **Can run in parallel with:** 097–104, 150

## Goal
Write `supabase/migrations/012_feature_flags.sql`: add `features jsonb` to the one-row `settings` table, owner-update only, with validated keys, so web and the future mobile app share flags.

## Context (read only these)
- supabase/migrations/006_settings_fx_rates.sql (settings table, its grants and policies)
- supabase/migrations/011 file (from 083)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] `settings.features jsonb not null default '{}'`; a check (via an immutable SQL function) allows only a JSON object whose keys are in the fixed list `checkin`, `worth_it`, `letter`, `sub_watch`, `cash_check`, `fees`, `usd_view`, `trip_tags`, `heatmap`, `left_today`, `cash_shortcut` and whose values are booleans. A missing key means off.
- [ ] `grant update (features) on settings to authenticated`; the existing owner update policy covers it (add one only if missing).
- [ ] Comment lists every flag with a one-line meaning; adding a flag later means a new migration replacing the function.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web code.
- Applying it.

## Result
- Added `supabase/migrations/012_feature_flags.sql` (only file written; NOT applied).
  - `settings.features jsonb not null default '{}'` with `settings_features_check` -> `public.valid_features(jsonb)` (immutable SQL, `search_path = ''`): object only, keys in the 11-flag list, boolean values.
  - `grant update (features) on settings to authenticated`; 006 `owner_update` policy covers it (no new policy); 006 `settings_touch` trigger keeps `updated_at`.
  - Function: execute revoked from public/anon, granted to authenticated (check runs as the updater). Nothing to anon. No new table. ingest() not changed.
  - Header lists every flag with a one-line meaning (from docs/design/settings-tabs/DESIGN.md) and the "new migration replaces the function" rule.
- Checked: SQL text review against 006 grants/policies; no local Postgres, so not executed. A hand-run self-check select is in the file's footer for the apply task.
- For the apply task: run the footer self-check after applying.
