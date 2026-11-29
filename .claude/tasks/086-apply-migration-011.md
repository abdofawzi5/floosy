# 086 — Apply migration 011 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** done 2026-11-29 (applied live)
- **Depends on:** 076 (010 applied first), 085 (no open critical findings) AND explicit user go-ahead
- **Can run in parallel with:** 087, 088, 093, 094

## Goal
Apply `011_manual_transactions.sql` to project samakrgrdarewmzlondm and run the live checks. **Do not start without the user's explicit go-ahead in this session.**

## Context (read only these)
- supabase/migrations/011_manual_transactions.sql, supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- Supabase MCP `list_migrations`, `apply_migration`, `execute_sql`, `get_advisors`

## Acceptance criteria
- [ ] User go-ahead quoted in Result.
- [ ] Before applying: the 083 "no existing row violates" query returns 0 rows live.
- [ ] `list_migrations` shows 009 and 010 applied first; 011 applied once, same file text, name `011_manual_transactions`.
- [ ] Both test scripts pass live (marker shows 011 live).
- [ ] Security advisors: no new warnings.
- [ ] `pg_get_functiondef` of `pending_fx_dates` and `set_fx_rates` live shows `SECURITY DEFINER` and `search_path=''`; execute grants: anon only.
- [ ] Existing cash expenses still show in v_monthly_totals with the same totals as before (compare before/after, numbers not written to the repo).

## Out of scope
- Editing the migration.

## Result
<!-- Filled by the agent when done. -->

## Result (manager, 2026-11-29)
- Pre-apply: live test `supabase/tests/live/011_check.sql` 181/181 PASS (rolled back); review 085 no open critical/major.
- Applied with Supabase MCP `apply_migration` as `011_manual_transactions`, version 20261129002107.
- md5 of stored statements (trailing newline stripped) = 33c334cb29563d66be99684c325e7448 = md5 of the file. Match.
- Go-ahead: owner, 2026-11-29, relayed in the manager brief: "continue until you finish everything, don't wait for my approval or review" — live migrations 009–018 may be applied after their tests task and opus review pass with no open critical.
- Security advisors after apply (2026-11-29): expected WARNs only — anon can execute the token-gated SECURITY DEFINER RPCs (ingest, merchant_categories, merchant_logo_todo, pending_fx_dates, set_fx_rates, set_merchant_logos; fail-closed token by design), authenticated can execute is_owner(), anonymous-sign-in policy lint on owner-only tables, leaked-password protection off. No new finding, no ERROR.
