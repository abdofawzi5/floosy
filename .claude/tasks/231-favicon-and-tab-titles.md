# 231 — Favicon and tab titles

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none (brand approved: 013, 014, 047; `docs/design/brand/README.md`)
- **Can run in parallel with:** none

## Goal
Give the web app a real favicon (the approved Faa icon-only mark) and make the browser tab title name the current screen first, in the UI language, so tabs read "Overview · floosy" / "نظرة عامة · فلوسي".

## Context (read only these)
- `web/index.html` — `<title>`, `<link rel="icon" href="data:,">`, the `#logo` SVG symbol (the mark to reuse, viewBox 0 0 100 100), the CSP meta (img-src 'self' data:)
- `web/style.css` lines 51-53 — logo colours per theme
- `web/tokens.css` — palette values
- `docs/brand-guidelines.md` §3 Logo usage — "Icon only" for favicon, min 16 px; light backgrounds teal tile + cream glyph; dark backgrounds cream tile + teal glyph
- `web/app.js` ~line 106 and `web/login.js` ~line 60 — the two current `document.title = \`floosy · …\`` writes
- `web/i18n.js` — `lang()`

## Build
1. `web/favicon.svg`: the `#logo` symbol's shapes with literal colours (no CSS vars). Light: tile `#0B5D4F`, glyph `#FBF8F3`, coin `#E8B84A`. Inside the SVG add `<style>` with `@media (prefers-color-scheme: dark)` switching to tile `#EDF3F0`, glyph `#0B5D4F`, coin `#A28134` (matches `style.css` dark logo). Use classes, not inline fill attributes, so the media query can override.
2. PNG fallbacks rendered from the light SVG (use the pre-installed Playwright Chromium, `require('playwright')`, do not install anything): `web/favicon-32.png` (32×32) and `web/apple-touch-icon.png` (180×180, no transparency: a full tile with square corners is fine since iOS rounds it, or keep the rounded tile on a `#0B5D4F` square). Commit the PNGs; the generating script does not need to be committed.
3. `web/index.html`: replace `<link rel="icon" href="data:,">` with
   `<link rel="icon" href="favicon.svg" type="image/svg+xml">`, `<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">`, `<link rel="apple-touch-icon" href="apple-touch-icon.png">`.
4. One shared helper in `web/i18n.js`: `export const setTitle = label => { document.title = \`${label} · ${cur === 'ar' ? 'فلوسي' : 'floosy'}\`; }`. Use it in `app.js` (with `tr(NAV[name][1])`) and `login.js` (with `tr('title')`). No other title writes.
5. Confirm `web/vercel.json` / deploy serves the new files from `web/` with no config change (they are plain static files next to index.html).

## Acceptance criteria
- [ ] `favicon.svg` shows the Faa mark in brand colours, swaps to the dark variant under `prefers-color-scheme: dark`, and is legible at 16 px.
- [ ] `favicon-32.png` and `apple-touch-icon.png` exist at the stated sizes.
- [ ] index.html links all three; no `data:,` icon remains.
- [ ] Tab title is "<Screen> · floosy" in English and "<Screen> · فلوسي" in Arabic for every screen and for the login page, and updates on navigation and on language switch.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Web app manifest / PWA, theme-color, social preview images.
- Any change to the in-app logo or brand colours.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Files: new `web/favicon.svg`, `web/favicon-32.png` (32x32), `web/apple-touch-icon.png` (180x180, opaque teal square with the tile); edited `web/index.html` (3 icon links, `data:,` removed), `web/i18n.js` (`setTitle`), `web/app.js` and `web/login.js` (use `setTitle`, no other title writes). `vercel.json` only sets headers, so static files in `web/` are served with no change.
Checked: `node --test web/tests/*.mjs` 202/202 pass (the bare directory form fails on Node 22 with MODULE_NOT_FOUND, not related to this change). PNG sizes confirmed with `file`. Title updates on language switch rely on the existing re-render calling the same code paths; not browser-tested. graphify not installed, so no update.
