# 231 — Sync: Google favicon as second logo source

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 234 (and any web task; touches only `mac-sync/` and one line of `docs/ARCHITECTURE.md`)

## Goal
Most subscriptions show no logo because `fetch_logo` in `mac-sync/sync.py` uses only DuckDuckGo. Add Google's favicon service as a second source, tried only when DuckDuckGo gives no usable image.

## Diagnosis (done by the manager; do not redo)
- `fetch_logo` uses only `https://icons.duckduckgo.com/ip3/{domain}.ico`, with `LOGO_MAX = 20480`.
- For some domains the DuckDuckGo icon is 22–24 KB, so it is over `LOGO_MAX` and rejected. For others DuckDuckGo returns 200 with an empty body.
- `https://www.google.com/s2/favicons?domain={domain}&sz=64` returns small PNGs (0.4–2.5 KB) for those same domains.

## Planner decision: keep `LOGO_MAX = 20480` (do NOT raise it)
The manager suggested raising it to about 64 KB. That would not work without a schema change:
- `merchants_logo_data_check` (010) and the `subscription_links` check (022) cap `logo_data` at 28,000 chars, which is about 20 KB raw.
- `set_merchant_logos` / `set_link_logos` skip any logo over that cap.
- So a 64 KB logo would be fetched, then skipped by the DB, and saved as nothing.
Raising the cap needs a new migration that changes both checks and both token RPCs. That is security-sensitive work for no gain, because the Google fallback returns small icons for these same domains.
If the owner still wants bigger logos, plan a separate task. That task needs a migration 024 and at least sonnet.

## Context (read only these)
- `mac-sync/sync.py` lines ~222–262 (`LOGO_URL`, `LOGO_MAX`, `sniff_mime`, `logo_data_uri`, `fetch_logo`)
- `mac-sync/tests/test_link_logos.py`, `mac-sync/test_logos.py` (existing logo tests, style to follow)
- `docs/ARCHITECTURE.md` line ~110 (privacy note on the logo step) and the Decisions list

## Acceptance criteria
- [ ] `fetch_logo(domain)` tries DuckDuckGo first, then `https://www.google.com/s2/favicons?domain={domain}&sz=64` only when the first gives `None`. `None` covers: non-200, HTTP error, network error, empty body, over `LOGO_MAX`, or not a known image. It returns the first usable data URI, or `None`.
- [ ] Both URLs live in one module-level tuple (for example `LOGO_URLS`). The single `LOGO_URL` constant goes away, and no other caller still uses it (grep first).
- [ ] `LOGO_MAX` stays at 20480, with a one-line comment: the DB cap is 28,000 chars (migrations 010/022).
- [ ] Unchanged: magic-byte sniffing (never trust Content-Type), the generic `User-Agent: Mozilla/5.0`, `timeout=10`, and reading at most `LOGO_MAX + 1` bytes. Only the domain is sent, as a URL-encoded query value; no name, token or email goes out.
- [ ] Google's 404 for an unknown domain (a default globe image) gives `None`, not a logo. Add a test for this.
- [ ] Tests in `mac-sync/tests/` use made-up domains (`example.com`) and made-up bytes, with `urllib.request.urlopen` mocked (no network). Cover these cases:
  - first source OK, so the second is not called;
  - first gives an empty body, second gives a PNG;
  - first is oversize, second gives a PNG;
  - first raises `OSError`, second gives a PNG;
  - both fail, so the result is `None`;
  - second gives 404, so the result is `None`;
  - each request sends the generic User-Agent, and its URL holds only the domain.
- [ ] `docs/ARCHITECTURE.md`: change the logo privacy line to say "icon services (DuckDuckGo, then Google)". Add one Decisions line dated 2026-12-01 saying why there is a fallback and why `LOGO_MAX` stays as it is.
- [ ] Tests pass: `python3 -I -m unittest discover mac-sync/tests` and `python3 -I mac-sync/test_logos.py`
- [ ] `python3 -I mac-sync/sync.py --dry-run` still runs.

## Out of scope
- DB changes, `ingest()`, the token RPCs, the 30-day retry rule (task 232 handles the one-off retry).
- Web code.

## Result
Files: `mac-sync/sync.py` (`LOGO_URLS` tuple replaces `LOGO_URL`; `fetch_logo` loops, URL-quotes domain; `LOGO_MAX` comment; `urllib.parse` import), new `mac-sync/tests/test_fetch_logo.py` (7 tests, urlopen mocked), `docs/ARCHITECTURE.md` (privacy lines + Decisions line).
Checked: unittest discover OK, `mac-sync/test_logos.py` OK, `sync.py --dry-run` runs. No live network call made.
Verify (233, 2026-12-01): PENDING. Code criteria and both test suites pass (41 + 5 tests OK, dry run OK). DB logo counts and the owner's sync run are not yet done; see 233 Result.
