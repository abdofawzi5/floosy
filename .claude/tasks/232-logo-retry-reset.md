# 232 — One-off: retry logo misses after the fallback ships

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 231 (merged and pulled on the owner's Mac). **The owner must approve before the UPDATE runs on production.**
- **Can run in parallel with:** any web task

## Goal
Rows that missed a logo before 231 have `logo_checked_at` set and `logo_data` null. `fill_logos` will not retry them for 30 days. Clear `logo_checked_at` on those rows once, so the next sync retries them with the new fallback.

## Why no migration
This changes data, not the schema, and runs once. No role has a grant on `logo_checked_at`, so it runs as the DB owner through Supabase MCP `execute_sql` (project `samakrgrdarewmzlondm`). A fresh database does not need it, so it does not belong in `supabase/migrations/`.

## Context (read only these)
- `supabase/migrations/010_merchant_names_logos.sql` (`merchant_logo_todo` 30-day rule, around L78)
- `supabase/migrations/022_link_logos.sql` (`link_logo_todo`, around L58)

## Acceptance criteria
- [ ] Before the write, a read-only count goes in Result: rows with `app_domain is not null and logo_data is null and logo_checked_at is not null`, one count each for `merchants` and `subscription_links`. Counts only; no names or domains.
- [ ] After the owner says yes, run exactly these two statements and nothing else:
  `update public.merchants set logo_checked_at = null where app_domain is not null and logo_data is null and logo_checked_at is not null;`
  `update public.subscription_links set logo_checked_at = null where app_domain is not null and logo_data is null and logo_checked_at is not null;`
- [ ] The updated row counts match the counts from before.
- [ ] Result says the owner should now run `python3 -I mac-sync/sync.py` and check the "Logos" / "Link logos" lines.
- [ ] No other columns or rows change, and no migration file is added.

## Out of scope
- Links with no `app_domain`. They cannot get a logo until the owner sets one; that is case B in task 234.

## Result
Owner approved 2026-12-01. Count first: merchants 0, subscription_links 4. Ran `update subscription_links set logo_checked_at = null where app_domain is not null and logo_data is null and logo_checked_at is not null` via Supabase MCP execute_sql: 4 rows reset. Logos are fetched on the next owner sync (233 checks).
