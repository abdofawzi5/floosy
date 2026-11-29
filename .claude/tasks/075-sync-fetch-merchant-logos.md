# 075 — Mac sync: fetch app logos for merchants with a domain

- **Role:** executor
- **Complexity:** normal   → model: sonnet (handles the sync token and untrusted network bytes: never below sonnet)
- **Status:** done
- **Depends on:** 072 (RPC names and payload shape)
- **Can run in parallel with:** 073, 074, 077 (different files)

## Goal
Add a logo step to `mac-sync/sync.py` (standard library only): ask `merchant_logo_todo`, fetch each domain's icon once from DuckDuckGo's icon service, validate it, and send it with `set_merchant_logos`. It never breaks the sync.

## Context (read only these)
- mac-sync/sync.py: `fx_rpc()` (L162), `fill_rates()`/`fill_rates_safe()` (L175-218, the pattern to copy), `HttpsOnlyRedirect` opener (L122-129), `main()` (L239: note the early `return` when there are no new rows; the logo step must run in both paths, next to `fill_rates_safe`)
- supabase/migrations/010_merchant_names_logos.sql (RPC contract, `logo_data` pattern)

## Acceptance criteria
- [ ] Service: `https://icons.duckduckgo.com/ip3/{domain}.ico` (free, no key). Only the domain is sent, from the Mac, over HTTPS, generic User-Agent (no name, email or token). Code comment says this.
- [ ] Before building the URL the domain is re-checked with `re.fullmatch` using the same hostname pattern and 253 cap as 010; a failing domain is skipped (never put in a URL).
- [ ] Response: timeout 10 s, read at most 20481 bytes; more than 20480 bytes or non-200 = no logo. MIME is decided from magic bytes only (PNG, ICO `00 00 01 00`, GIF87a/89a, JPEG `FF D8 FF`, WEBP `RIFF....WEBP`), never from Content-Type. Anything else (SVG, HTML, empty) = no logo. Result is `data:image/<png|x-icon|gif|jpeg|webp>;base64,<b64>`.
- [ ] Results sent in one `set_merchant_logos` call (at most 100, matching the RPC cap) with `logo_data: null` for misses, so they are not refetched for 30 days.
- [ ] `fill_logos_safe(cfg)` wraps everything in a broad `except Exception` (same reason comment as `fill_rates_safe`); a missing RPC (404, migration not applied) prints one "not available yet, skipped" line.
- [ ] `--dry-run` makes no network call (it already returns before `cfg` is loaded; keep it that way).
- [ ] Prints counts only, e.g. `  Logos: 3 saved, 1 none, 0 skipped`; never domains, merchant ids, bytes or the token.
- [ ] Self-check: `mac-sync/test_logos.py` (unittest, standard library, made-up bytes) covers the sniffer (each accepted type, SVG, HTML, oversize, empty) and the domain check (bad values from 073). Runs with `python3 -I -m unittest discover -s mac-sync -p 'test_*.py'` and passes.
- [ ] `python3 -I mac-sync/sync.py --dry-run` still works.

## Out of scope
- Other icon services or fallbacks. Changing `ingest`, subscriptions detection or FX code.

## Result
- Files: mac-sync/sync.py (base64 import, valid_domain, sniff_mime, logo_data_uri, fetch_logo, fill_logos, fill_logos_safe; called next to fill_rates_safe in both paths), mac-sync/test_logos.py (new).
- Checked: unittest discover passes (5 tests); `--dry-run` works, no network; faked fx_rpc run of fill_logos (1 valid + 1 bad domain -> 1 sent, 404 -> "not available yet" line).
- Not run: real fetch from DuckDuckGo and real RPCs (migration 010 not applied).

### Fix after 080
- sync.py: logo loop has 60 s budget (LOGO_BUDGET); unknown flags incl. --help print usage, exit 2 before any sync (test in test_logos.py). subscriptions.js: name check = code-point length <=80 + no control chars (matches migration 010).
