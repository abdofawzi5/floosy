# 057 — Apply migration 009 to live Supabase

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** done 2026-11-29 (applied live by manager)
- **Depends on:** 056 (no open critical findings) AND explicit user go-ahead
- **Can run in parallel with:** 054, 060, 061 (different files)

## Goal
Apply 009_custom_colors_icons.sql to project samakrgrdarewmzlondm and run the live checks. **Do not start without the user's explicit go-ahead in this session.**

## Context (read only these)
- supabase/migrations/009_custom_colors.sql, supabase/tests/rls_check.sql, views_check.sql
- Supabase MCP apply_migration, execute_sql, get_advisors

## Acceptance criteria
- [ ] User go-ahead quoted in Result.
- [ ] Applied once with apply_migration, same file text, name 009_custom_colors_icons.
- [ ] rls_check.sql and views_check.sql pass against the live state (marker shows 009 live).
- [ ] Security advisors run; no new warnings.
- [ ] Existing categories/tags rows still read fine; color_hex null on all; `icon` values unchanged; a test insert with `icon = 'shopping-cart'` is accepted (roll back or delete the test row).

## Out of scope
- Editing the migration. Web changes.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

- 2026-11-29 manager: compact live test `supabase/tests/live/009_010_check.sql` 177/177 PASS (009/010 embedded). Applied 009 as `009_custom_colors_icons` (version 20261129000205); stored md5 b20e7aa3f60da3d9359083d1c781010b = file md5 (trailing newline stripped).
- Go-ahead: owner, 2026-11-29 (relayed in manager brief): "continue until you finish everything, don't wait for my approval or review"; the brief allows applying 009–018 after their tests and opus review pass.
- Existing rows after apply: 24 categories, 0 with an icon failing `categories_icon_format`, 0 with color_hex; 0 tags. Nothing changed for existing rows.
- Security advisors after apply (2026-11-29): no new kind of finding. WARN anon_security_definer_function_executable for the token-gated sync RPCs (ingest, merchant_categories, pending_fx_dates, set_fx_rates, and 010's merchant_logo_todo / set_merchant_logos) — by design, fail-closed token (008 pattern). WARN is_owner() executable by authenticated — by design (RLS helper). WARN auth_allow_anonymous_sign_ins on owner tables — policies gate on is_owner(), anonymous users are not the owner. WARN leaked password protection disabled — not used (magic link only). None introduced by 009.
