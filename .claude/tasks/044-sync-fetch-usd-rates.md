# 044 — Mac sync: fetch missing USD→EGP rates from the online API

- **Role:** executor
- **Complexity:** normal   → model: sonnet (sync path and a third-party call; never below sonnet)
- **Status:** done
- **Depends on:** 043
- **Can run in parallel with:** 016, 045, web tasks 024–037

## Goal
After each sync, `sync.py` asks the DB which dates need a USD rate, fetches them from a keyless API, and sends them back with `set_fx_rates`. Standard library only.

## Context (read only these)
- `mac-sync/sync.py` (how it calls RPCs, config, error style)
- Task 043 → Design (RPC contract)
- `docs/ARCHITECTURE.md` → Conventions

## Design (decided by planner)
- **API (checked by the planner on 2026-11-28, with only a date in the request: historical USD→EGP works and needs no key):**
  - Primary: `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{YYYY-MM-DD}/v1/currencies/usd.json`, value `usd.egp`.
  - Fallback mirror: `https://{YYYY-MM-DD}.currency-api.pages.dev/v1/currencies/usd.json`.
  - Not Frankfurter or other ECB-based APIs: they have no EGP.
- **Privacy:** the request contains only the date in the URL (the pair is fixed, USD with EGP read from the reply). Send no cookies, query strings, tokens or user data, and use a generic `User-Agent` such as `floosy-sync`. Use HTTPS only, with a 10 s timeout.
- **Flow** (in a small function, e.g. `fill_rates(cfg)`, called at the end of a normal run and skipped by `--dry-run`, which only prints how many dates it would fetch):
  1. Call `rpc/pending_fx_dates`.
  2. For each date, try the primary URL, then the mirror. Parse the JSON and accept the value only if `1 <= egp <= 1000`.
  3. Call `rpc/set_fx_rates` once with all good values, in chunks of 1,000.
  4. Print counts only.
- **On failure:** a date that fails on both URLs is skipped and stays pending; the next sync retries it. A rate failure never stops or undoes the SMS sync, and the run still exits 0 (print a one-line warning).
- Keep parsing pure where possible: `rate_from_reply(json_obj) -> float | None`.

## Acceptance criteria
- [ ] `mac-sync/tests/test_fx.py` (stdlib `unittest`, no network: patch `urllib.request.urlopen`) covers: a primary success; primary down with mirror success; both down (date skipped, no exception); out-of-range and malformed replies rejected; the request URL holds only the date.
- [ ] `python3 -I -m unittest discover mac-sync/tests` passes; `python3 -I mac-sync/sync.py --dry-run` runs with no network calls to the RPCs or the API.
- [ ] No token, URL with secrets or real amount is printed; the existing SMS sync behaviour is unchanged.
- [ ] Only `mac-sync/sync.py` and `mac-sync/tests/test_fx.py` changed.

## Out of scope
- Back-filling with another provider. A Supabase scheduled job.

## Result
Changed `mac-sync/sync.py` (rate_from_reply, fetch_rate, fx_rpc, fill_rates; called after a normal sync, also when there are no new SMS) and added `mac-sync/tests/test_fx.py` (11 tests, urllib mocked). Works for any currency via `{cur}.json`; bounds 1..1000 for USD, 0.001..10000 otherwise (match 007). If `pending_fx_dates` returns 404 it logs one line and skips. All FX failures are caught, so the SMS sync is unaffected. `--dry-run` makes no calls. Follow-up: malformed pending rows (non-dict, bad currency/day, EGP) are skipped and counted; non-list reply skips the FX step; 2 tests added (13 total). Checked: unittest OK, dry run OK.

## Note from 015 (2026-11-28)
Migration 004 leaves any non-USD foreign charge (e.g. EUR) pending forever, and counts it in `usd_pending_*`. Fetch rates per transaction currency (the API has `{cur}.json` for any code), not only USD, or report the gap.
