# 060 — Web: vendored Lucide library and icon render path

- **Role:** executor
- **Complexity:** normal   → model: sonnet (one module plus vendored data; CSP-sensitive but no auth or DB)
- **Status:** done (needs browser check)
- **Depends on:** none (stored names already work; the DB check opens in 053/057)
- **Can run in parallel with:** 052, 053, 054, 055, 056, 057 (file ownership: 060 owns web/icons.js, web/icon-lib.js, web/vendor/lucide/*; not data.js, ui.js, dom.js, settings-catalog.js). Run before 061.

## Goal
Make any Lucide icon name render in chips, rows and charts, with no CDN. Feature (agreed with user 2026-11-29): a wide icon library for categories (Lucide, ISC, ~1,600 outline icons), vendored under web/vendor/, lazy-loaded.

## Context (read only these)
- web/icons.js (CATEGORY_ICONS 16, categoryIcon, UI_ICONS), web/dom.js `ico()` (sprite `<use href="#i-name">`; do not edit dom.js), web/index.html (sprite, CSP: `default-src 'self'; connect-src 'self' ...; style-src 'self'`), web/vendor/supabase.js (vendor style)
- graphify query first. Serena find_referencing_symbols for categoryIcon, CATEGORY_ICONS.

## Decisions (already made, do not reopen)
- Format: ONE file `web/vendor/lucide/icons.json`: `{ "<name>": { "n": [["path",{"d":"..."}],...], "t": ["tag",...] } }` built from the pinned `lucide-static` (or `lucide`) npm release: icon-node data plus tags from its metadata. Version, source URL, build date and the build command in `web/vendor/lucide/README.md` (build script kept next to it or described there; it is not run by the app). `web/vendor/lucide/LICENSE`: the ISC licence text from the release (plus the Feather MIT notice that Lucide ships).
- Names stay the Lucide kebab-case names, valid against `^[a-z0-9-]{1,48}$`. Drop any icon whose name does not match.
- The built-in sprite keeps the 16 old icons and the UI icons; they never load the JSON. `web/icon-lib.js` (new): `loadLibrary()` fetches `/vendor/lucide/icons.json` once (same-origin, allowed by connect-src 'self'), caches the promise, retries after a failure; `ALIASES` maps old stored names to Lucide names where they differ (cart -> shopping-cart, bag -> shopping-bag, sub -> repeat, card -> credit-card, home -> house, terminal -> square-terminal, phone -> smartphone, zap -> zap, others identical: executor checks each against the pinned release) so the picker can find and mark them; `searchIcons(lib, query)` pure: matches name and tags, English, case-insensitive, name prefix ranked first, capped result list.
- `categoryIcon(key)` in icons.js stays synchronous and returns an `<svg class="i">`: sprite icon for the 16 (and UI names); for a valid library name returns an empty svg then fills it with children after `loadLibrary()` resolves (cached: fill at once); unknown, invalid or failed name stays the tag sprite icon. Children are built with createElementNS only, from an allowlist of elements (path, circle, rect, line, polyline, polygon, ellipse) and attributes (d, cx, cy, r, x, y, x1, y1, x2, y2, width, height, rx, ry, points); anything else is dropped. No innerHTML, no inline `style=`, no new `<symbol>`s in index.html.
- Library loaded only when a non-sprite icon is rendered or the picker opens (061 calls `loadLibrary`). Pages that show only the 16 never fetch it.

## Acceptance criteria
- [ ] `web/vendor/lucide/icons.json`, `README.md`, `LICENSE` present; icon count and version stated in README; file size noted (target under ~1 MB; if larger, say so in Result).
- [ ] `icon-lib.js` exports `loadLibrary`, `searchIcons`, `ALIASES` (plus whatever 061 needs, named in Result).
- [ ] `categoryIcon('cart')` etc. for all 16 old names render exactly as before (sprite, no fetch). `categoryIcon('shopping-cart')` renders from the library after load; `categoryIcon('nope')`, `''`, `null`, `'<script>'` give the tag icon.
- [ ] Offline or 404 fetch: no uncaught error, tag icon remains, the next call retries.
- [ ] Stroke style matches the sprite (same stroke width, round caps and joins, `currentColor`) via existing CSS class `i`; no new inline style.
- [ ] Small self-check (node assert block, made-up data): search by name, by tag, prefix ranking, empty query, alias lookup, invalid name rejected.
- [ ] `grep -n 'innerHTML\|style=' web/icons.js web/icon-lib.js` empty.
- [ ] `graphify update .` run.

## Out of scope
- The picker UI (061), settings-catalog.js (058), the DB (053), service worker or caching headers, tag icons (tags have none).

## Result
- Vendored `lucide-static@1.83.0` (npm pack --ignore-scripts, tarball sha256 20633f31cfc397d1751fffad4c6a4122c7f9f6d52de049082224ba1fa4721f52, sha1 ea7e50ac47582f178b347e546037d5fa221eb6f7). 2140 icons, icons.json 867 KB (under 1 MB). Files: web/vendor/lucide/{icons.json,README.md,LICENSE,build.py}, web/icon-lib.js (new), web/icons.js (categoryIcon).
- icon-lib.js exports: `loadLibrary`, `searchIcons(lib, q, limit=60)`, `ALIASES`, plus `libName(key)` (validated, alias-resolved name or null) and `NAME_RE` for 061. Self-check runs with `node web/icon-lib.js`.
- Aliases checked vs release: cart/bag/sub/card/home do not exist in Lucide (mapped); terminal and phone DO exist in Lucide but are mapped as the task said (square-terminal, smartphone); zap identical (not in ALIASES).
- categoryIcon also keeps UI_ICONS names on the sprite. Library icons with `fill` attrs lose it (not allowlisted).
- Checks: node --check both files, selfcheck ok, grep innerHTML/style= empty. Not done: `graphify update .` (rules say manager runs it). Needs human click-through: library icon renders in browser, offline retry, and that the static server serves /vendor/lucide/icons.json.

### Fix after 062
- icons.js: Object.hasOwn(lib, name); fill allowed only for none/currentColor; icon-lib.js fetch URL relative to module via import.meta.url. node --check and icon-lib selfcheck pass.
