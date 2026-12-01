# 233 — Verify: subscription logos after the fallback

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** todo
- **Depends on:** 231, 232, and one sync run by the owner
- **Can run in parallel with:** any web task

## Goal
Check 231's acceptance criteria and that the earlier misses now have logos.

## Context (read only these)
- `.claude/tasks/231-sync-logo-fallback.md`, `.claude/tasks/232-logo-retry-reset.md`

## Acceptance criteria
- [ ] Every criterion in 231 is checked against the diff, and its tests pass: `python3 -I -m unittest discover mac-sync/tests` and `python3 -I mac-sync/test_logos.py`
- [ ] Read-only count via `execute_sql`: of `subscription_links` with an `app_domain`, how many now have `logo_data`. Record the counts only (before is about 11 with a domain, 3 of them missing a logo). Any link with a domain that still has no logo is listed by id only, with the likely reason.
- [ ] Pass/fail recorded in 231 and 233 Result. One WORKLOG entry.

## Out of scope
- Fixing anything. A failure goes back to 231.

## Result
Verdict: PENDING (not PASS). Code criteria pass; DB counts and the owner's sync are not yet proven.
- [x] 231 criteria against diff: `LOGO_URLS` tuple (DuckDuckGo, then Google s2 favicons) in `mac-sync/sync.py` L223-224; `fetch_logo` L254-265 loops and returns the first usable data URI, else None; `LOGO_URL` gone (grep of mac-sync/, web/, supabase/, docs/ finds no caller); `LOGO_MAX = 20480` with comment L225; magic-byte sniffing, `User-Agent: Mozilla/5.0`, `timeout=10`, `read(LOGO_MAX + 1)` unchanged; domain sent `urllib.parse.quote(domain, safe='')`; `docs/ARCHITECTURE.md` L44/L110 privacy lines and L122 Decisions line dated 2026-12-01.
- [x] Tests: `python3 -I -m unittest discover mac-sync/tests` -> Ran 41 tests, OK (includes 7 in `test_fetch_logo.py`: first ok, empty then PNG, oversize then PNG, OSError then PNG, both fail, Google 404 -> None, request URL and User-Agent). One ResourceWarning from the test's HTTPError mock, harmless. `python3 -I mac-sync/test_logos.py` -> Ran 5 tests, OK.
- [x] `python3 -I mac-sync/sync.py --dry-run` runs ("0 new bank SMS, 0 transactions, 0 accounts"). No live network call made.
- [ ] PENDING: DB counts via Supabase `execute_sql` (subscription_links with `app_domain`, and how many have `logo_data`). This verifier session has no `execute_sql` tool, so no counts were taken. Owner or a session with Supabase MCP must run: `select count(*) filter (where app_domain is not null) as with_domain, count(*) filter (where app_domain is not null and logo_data is not null) as with_logo from public.subscription_links;` and list ids of any linked row with a domain and no logo, with the likely reason. Expected context: before 232, about 11 with domain and 3 missing logo; 232 reset 4 rows.
- [ ] PENDING owner check: the owner runs `python3 -I mac-sync/sync.py` and confirms the "Logos" and "Link logos" lines.
- [x] Pass/fail recorded here and in 231 Result. One WORKLOG entry appended.
Next: owner runs the sync and the count query; if any domain row still has no logo after that, reopen 231 (do not fix here).

- Coordinator check 2026-12-01: DB has 11 links with app_domain, 7 with logo_data. Missing: ids 4, 8 (apple.com), 7 (getcontact.com), 9 (adobe.com). `fetch_logo` returns a data URI for all three domains now, so the gap is from before the fallback. Remaining: owner runs `python3 -I mac-sync/sync.py`, then recount.
