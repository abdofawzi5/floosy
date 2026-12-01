# 200 — Sync: fetch logos for subscription link domains (migration 022)

- **Role:** executor
- **Complexity:** complex   → model: opus (changes token-gated RPCs + sync (security-sensitive))
- **Status:** done (not applied; task 202 applies 022)
- **Depends on:** 199 (approved), 193
- **Can run in parallel with:** 203

## Goal
Extend the existing logo pipeline so links with an `app_domain` get a `logo_data` filled by the Mac sync, exactly like merchants (010). New migration 022 for the column and RPC changes.

## Context (read only these)
- supabase/migrations/010_merchant_names_logos.sql (`merchant_logo_todo`, `set_merchant_logos`, checks, clear-on-domain-change trigger), 021, mac-sync/sync.py (`fill_logos`), mac-sync/tests/
- docs/design/subscription-logos/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] `supabase/migrations/022_link_logos.sql`: `logo_data`, `logo_checked_at` on `subscription_links` with the 010 checks; no grant on them for anyone; domain change clears the logo.
- [x] Token RPCs return and accept link domains too (or new RPCs with the same token check, fail-closed); still only the domain leaves the Mac.
- [x] Owner decision 2026-12-01: no icon column on `subscription_links` (icon choice dropped); 022 adds only the logo columns.
- [x] ingest() untouched. Sync token scope not widened beyond logos.
- [x] `mac-sync/tests/` cover the new path with made-up domains; tests pass: `python3 -I -m unittest discover mac-sync/tests`
- [x] Live check script `supabase/tests/live/022_check.sql`; ARCHITECTURE updated (not applied yet).
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Applying (202), web UI (203).

## Result
Files:
- `supabase/migrations/022_link_logos.sql` (new, NOT applied): `subscription_links.logo_data`, `logo_checked_at` + `subscription_links_logo_data_check` (same pattern/length as 010); trigger `subscription_links_logo_reset` (new/cleared `app_domain` clears both); new RPCs `link_logo_todo(token)` -> `(link_id bigint, app_domain text)`, max 100, and `set_link_logos(p)` -> `{saved, empty, skipped}`. Same fail-closed `ingest_token` check as 010, security definer, `search_path=''`, execute revoked from public/authenticated, granted to anon only. `link_id` must be a JSON whole number of 1..18 digits (else skipped, never a cast error). No icon column. No insert/update grant on the logo columns; owner reads them via 021's table select. ingest(), `merchant_logo_todo`, `set_merchant_logos` untouched (new RPCs instead of widening the merchant ones).
- `mac-sync/sync.py`: `LOGO_KINDS` (merchant, link); `fill_logos(cfg, kind=merchants)` generalised (id key/type per kind; `type() is` so JSON `true` is not a link id); `fill_logos_safe` runs each kind in its own try, so one failing never stops the other. 404 (022 not applied) prints a skip line. Only id + domain go to the RPC; only the domain goes to the icon service (unchanged `fetch_logo`).
- `mac-sync/tests/test_link_logos.py` (new, 9 tests, made-up domains, RPCs and fetch mocked).
- `supabase/tests/live/022_check.sql` (new): guard 001..021, embeds 022 verbatim (check_embed.py: IDENTICAL), skips when live; ~60 assertions (columns, no icon column, grants, checks, trigger, RPC grants, bad/missing/empty token and missing stored token fail closed, todo filter/cap/shape, set saved/empty/skipped incl. 13 bad entries, >100 raises, ingest/010 RPC fingerprints unchanged, no real link written). Only ZZTEST rows; never reads real link names/amounts. Ends with deliberate `022 PASS` error + rollback.
- `supabase/tests/live/README.md`, `docs/ARCHITECTURE.md` (022 entry, flow, security line, decision).

Checks: `python3 -I -m unittest discover mac-sync/tests` -> 34 OK; `mac-sync/test_logos.py` OK; `sync.py --dry-run` OK; `check_embed.py 022_check.sql 022_link_logos.sql` IDENTICAL; `graphify update .`.
Not checked: 022 SQL and the live check were NOT executed anywhere (no local Postgres); task 202 runs `022_check.sql` before applying.
Notes for later: the sync writing a link logo bumps `updated_at` (021 touch trigger). Logo time budget is now 60 s per kind (up to 120 s total). Web (203) must select `logo_data` from `subscription_links`.
