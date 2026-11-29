# 080 — Security review: logo sync step and web names/logos

- **Role:** reviewer
- **Complexity:** complex   → model: opus (sync token, untrusted bytes into the DB, data: images in the browser)
- **Status:** done (approved with minors)
- **Depends on:** 075, 078, 079
- **Can run in parallel with:** none

## Goal
Read-only review of the logo fetch in the Mac sync and the web changes that show names and logos.

## Context (read only these)
- mac-sync/sync.py (logo step), mac-sync/test_logos.py
- web/screens/subscriptions.js, web/data.js, web/screens/transactions.js, web/screens/review.js, web/dialogs/transaction-detail.js (diffs only)
- web/index.html CSP line; supabase/migrations/010_merchant_names_logos.sql

## Acceptance criteria
- [ ] Sync: only the validated domain leaves the Mac; HTTPS only (redirect handler still in force); byte cap enforced while reading, not after; MIME from magic bytes; SVG/HTML impossible; token never printed or sent to the icon service; failures cannot break or abort the SMS sync; `--dry-run` makes no request; output is counts only.
- [ ] Web: no innerHTML; names and ids via `textContent`; `img.src` only from a `data:image/(raster)` value; CSP unchanged; the owner update sends only `display_name`/`app_domain`; client validation matches 010 (DB stays the real gate).
- [ ] No real SMS text, amounts, card numbers or merchant names in code, tests or comments.
- [ ] One-component rule: no forked dialog or row component.
- [ ] Findings as critical / major / minor with file:line; critical ones go back to 075, 078 or 079.

## Out of scope
- Writing fixes. The migration (074).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Reviewed 2026-11-29 (code is in commit cd7ce92). **No open critical, no major.** Approved.

Checks run: `python3 -I mac-sync/test_logos.py` (5 OK); `node web/data.check.mjs` and `node web/screens/sub-group-calc.check.mjs` (ok); `--dry-run` returns before config load or any request; grep for innerHTML/outerHTML/insertAdjacent/`style=` in all listed web files: none; CSP line in web/index.html unchanged (`img-src 'self' data:`).

Acceptance points verified:
- Sync: only `valid_domain()` output reaches the icon URL (mac-sync/sync.py:276-277); DOMAIN_RE equals the 010 check; HTTPS URL, global HttpsOnlyRedirect opener still installed (sync.py:122-129); cap enforced while reading via `r.read(LOGO_MAX + 1)` (sync.py:258); MIME from magic bytes only, SVG/HTML -> None (sync.py:230-243, tested); token sent only to Supabase RPCs, icon request has a generic UA only; `fill_logos_safe` catches everything and runs after state is saved (sync.py:288-293, 339-340); output is counts and status codes only.
- Web: names via `text`/text nodes (h() never parses markup); `logoIcon` only sets `img.src` when it matches `data:image/(png|x-icon|gif|jpeg|webp);base64,` (web/ui.js:135-141); owner update sends only `{ display_name, app_domain }` (web/screens/subscriptions.js:101); client domain regex = 010; DB stays the gate.
- No real names/amounts/SMS: tests and help strings use example.com only.
- One-component: one `line()` row for every section; dialog uses shared #dlg + openDialog.

Minor (optional, no send-back):
1. mac-sync/sync.py:274-277 — no overall time budget for the logo loop (FX has FX_BUDGET=60). A blackholed icon host can stall the end of a sync up to ~100 x 10 s. SMS data is already saved, so no loss. Fix: stop the loop after ~60 s like fill_rates.
2. web/screens/subscriptions.js:96-97 — client name check misses 010's control-character rule and counts UTF-16 units, not code points (stricter for emoji). A control char gets the raw Postgres check-constraint message in the banner. Fix: add `/[\u0000-\u001f\u007f]/` test with `e_name`, use `[...display_name].length`.
3. web/screens/subscriptions.js:107-111 (also 6 other dialogs) — dialog header `dlg-h` + close button and the `field()` helper are rebuilt per file; transaction-detail.js has its own `shell()`. Codebase-wide, not a fork introduced by 078. Fix later: one shared `dialogShell(title, ...body)` and `field()` in web/ui.js.
4. web/data.js:6-7,14-19 — `dataChanged()` during an in-flight load() lets the old request repopulate the cache with pre-edit names. Edge case, existed before 077. Fix: bump a generation counter in invalidate() and drop stale results.
5. mac-sync/sync.py:314-315 — unknown flags (e.g. `--help`) run a real sync. Pre-existing. Fix: reject unknown args.

Note: while reviewing I ran `python3 -I mac-sync/sync.py --help` by mistake, which ran a real sync: 0 new SMS, so only the FX and logo steps ran against live (same as a normal no-op sync; `.sync_state.json` unchanged). That's why finding 5 is there.
Needs a human click-through: logo img + onerror fallback, edit dialog save/errors on live DB.
