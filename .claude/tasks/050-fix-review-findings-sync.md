# 050 — Fix 020 review findings in the sync rate fetch

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 020
- **Can run in parallel with:** 049 (`supabase/` only)

## Do (finding numbers are from 020's Result)
1. **#1:** skip dates before `2024-03-02`, the rate API's first day, without any HTTP call. Print the count only, for example "N dates need a rate by hand". The DB side (049) also stops listing them; keep this guard anyway.
2. **#2:** no exception from the FX step may escape. `http.client.HTTPException`, `json` errors and `socket.timeout` count as a failed fetch. Wrap the whole `fill_rates` call sites so that any unexpected exception prints one line and the sync still exits 0. That is the one place a broad catch is right; keep a comment saying why.
3. **#3:** time budget. Stop fetching after the first pair where both URLs fail with a network error, and cap the whole FX step at 60 s. The rest stays pending for the next sync.
4. **#5:** refuse redirects to non-https. Check `r.geturl().startswith('https://')`, or use a no-redirect handler.
5. **#6:** use a generic User-Agent (e.g. `Mozilla/5.0`), not `floosy-sync`.
6. **#7:** `rate_from_reply` accepts only `int`/`float` that are not `bool`.

## Acceptance criteria
- [ ] One test per item in `mac-sync/tests/test_fx.py`, with urllib mocked and no network. All old tests still pass.
- [ ] `python3 -I -m unittest discover mac-sync/tests` passes, and `python3 -I mac-sync/sync.py --dry-run` still runs with no network calls.
- [ ] Nothing prints the token, amounts or SMS text.
- [ ] Only `mac-sync/sync.py` and `mac-sync/tests/test_fx.py` change.

## Result
Changed `mac-sync/sync.py`, `mac-sync/tests/test_fx.py` only.
- #1 dates < 2024-03-02 skipped with no HTTP; prints count "N dates need a rate by hand".
- #2 `fill_rates_safe` wraps both call sites (broad catch, one line, exit 0); `fetch_rate` also treats `HTTPException` as a failed fetch.
- #3 `fetch_rate` raises `FxDown` when both URLs fail with non-HTTP network errors; `fill_rates` stops. 60 s `FX_BUDGET` cap.
- #5 `HttpsOnlyRedirect` handler installed as the global opener; refuses non-https redirects.
- #6 UA `Mozilla/5.0`. #7 only int/float, not bool.
- Old `test_both_down` changed to expect `FxDown` (new contract). 9 new tests. Unit tests: Ran 20 tests, OK. Dry run OK.
- Risk: global opener applies to all urllib calls in sync.py (Supabase is https, fine).
