# 080 — Security review: logo sync step and web names/logos

- **Role:** reviewer
- **Complexity:** complex   → model: opus (sync token, untrusted bytes into the DB, data: images in the browser)
- **Status:** todo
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
