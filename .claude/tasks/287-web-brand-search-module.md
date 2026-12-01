# 287 — Web: Brandfetch search module, client ID config, CSP

- **Role:** executor
- **Complexity:** normal   → model: sonnet (third-party data egress + CSP: not below sonnet)
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 286, 289
- **Files:** `web/brand-search.js` (new), `web/config.js`, `web/dialogs/subscription-link.js` (import `DOMAIN` only), `web/index.html` (CSP meta only), `docs/ARCHITECTURE.md` (Security + Decisions lines)

## Goal
A small module that turns a typed name into Brandfetch results, with clear error kinds. The dialog (288) calls it. No UI here.

## Context (read only these)
- `web/config.js` (public-values pattern). `mcp-server/supa.py` `config()` reads it by name with a regex, so add a new export and do not rename the others.
- `web/index.html` L6 (CSP meta)
- `docs/ARCHITECTURE.md` Security section and Decisions. The 2026-11-29 line "the CSP and the database never call out" is now partly superseded.
- API: `GET https://api.brandfetch.io/v2/search/{name}?c={clientId}` returns an array of `{ name, domain, icon, brandId, claimed }`.

## Acceptance criteria
- [ ] `web/config.js` exports `BRANDFETCH_CLIENT_ID = ''` with a one-line comment. The comment says the value is public by design, where to get it (Brandfetch developer dashboard, Brand Search client ID), and that empty hides the Find app button.
- [ ] `web/brand-search.js` exports:
  - `searchQuery(name)`: trims the text, removes trailing tokens that contain a digit (for example `"ACME.COM 4821XY"` becomes `"ACME.COM"`), and caps the result at 80 characters. If nothing is left after the strip, it uses the trimmed text. It returns `''` for empty input.
  - `findBrands(name)`: returns `{ results: [{ name, domain }] }` or `{ error: 'none' | 'rate' | 'network' | 'timeout' | 'off' }`. It uses `encodeURIComponent` for the path and the client ID. It times out after 8 s (`AbortSignal.timeout`) and sends no credentials (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`).
- [ ] HTTP 429 maps to `rate`. Other non-OK responses and fetch failures map to `network`. An abort or timeout maps to `timeout`. An empty array maps to `none`. An empty client ID maps to `off`, with no request.
- [ ] Results are validated:
  - `domain` is lower-cased and must match the dialog's domain rule (`DOMAIN` in `subscription-link.js`). Move that rule into this module, export it, and import it in the dialog, so there is one copy.
  - Bad or duplicate domains are dropped.
  - `name` is a string capped at 80 characters.
  - The list has at most 8 rows. `icon` is ignored.
- [ ] The CSP meta `connect-src` adds `https://api.brandfetch.io` only. `img-src` is unchanged.
- [ ] `docs/ARCHITECTURE.md` gets one Security line and one Decisions line dated today. The Security line says that only the typed name goes from the browser to Brandfetch, on button press, together with the owner's IP.
- [ ] Pure functions are covered (tests in 290). `node --test web/tests/` passes.

## Out of scope
- The dialog UI (288). Showing Brandfetch icons. `web/vercel.json` (its CSP header sets only `frame-ancestors`).

## Result
Files: `web/brand-search.js` (new: `DOMAIN`, `searchQuery`, `findBrands`), `web/config.js`, `web/dialogs/subscription-link.js` (imports `DOMAIN`), `web/index.html` (CSP connect-src), `docs/ARCHITECTURE.md` (Security + Decisions). `node --test web/tests/` 284 pass; manual check of searchQuery and the `off` path. Pure-function tests left to 290. Note: a non-JSON 200 body maps to `network`.
