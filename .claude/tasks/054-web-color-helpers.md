# 054 — Web: palVar returns hex, merge duplicate, add colour check helpers

- **Role:** executor
- **Complexity:** normal   → model: sonnet (one module, small pure logic)
- **Status:** done (graphify update left to manager per parallel rules)
- **Depends on:** none (only needs the column name color_hex)
- **Can run in parallel with:** 052, 053, 060, 061 (file ownership: 054 owns data.js, ui.js, color-utils.js and the palVar call sites; 060 owns icons.js and the vendored icon files; 061 owns the picker files)

## Goal
One palette function for the web, honouring `color_hex`, plus pure helpers for the non-blocking warnings. Feature (agreed with user 2026-11-29): custom colours for categories and tags. 10 presets (smallint color 0..9 -> --pal-N) stay as quick picks; an 11th "Custom" option adds color_hex text (#RRGGBB).

## Context (read only these)
- web/data.js (palVar, ~line 31), web/ui.js (duplicate `pal`, line ~18, used by withColor and chips)
- graphify query first; Serena find_referencing_symbols for every caller of palVar/pal

## Acceptance criteria
- [ ] `palVar` accepts the item (or `(color, color_hex)`; executor picks the smaller change and updates ALL callers incl. charts, chips, settings-catalog swatches): returns the hex when set, else `var(--pal-N)`, else `var(--gray)`. Single definition: the duplicate in ui.js is removed and ui.js imports it.
- [ ] New `web/color-utils.js` (pure, no DOM): `isHex(s)`, `contrast(hexA, hexB)` (WCAG ratio), `warnings(hex, usedHexes)` returning codes `pale` (low contrast vs the light surface), `dark` (low contrast vs the dark surface), `close` (colour distance below a threshold to any used colour, returns which). Surfaces read from the theme tokens in web CSS (do not hard-code new values if tokens exist). Preset colours of existing items count as used (resolve --pal-N to its hex from the CSS tokens).
- [ ] Small self-check: a node script or assert block with made-up colours covering white (pale), near-black (dark), identical and near-identical colours, a mid blue (no warnings).
- [ ] No inline `style=` attributes anywhere; only style.setProperty.
- [ ] No behaviour change for rows without color_hex (all 10 presets render as before).
- [ ] `graphify update .` run.

## Out of scope
- The dialogs (058). No DB access.

## Result
- `palVar(color, hex)` in web/data.js: hex wins, else --pal-N, else --gray. Duplicate `pal` removed from ui.js (imports palVar; `withColor(el,c,hex)`). Callers updated: ui.js (category dot, tagChip), settings-catalog.js (`colored`, tag picker, list rows), transactions.js, overview-charts-category.js. Dialog previews in settings-catalog (lines ~138, ~226) and preset swatch left as is (058 owns dialogs; presets pass no hex).
- New web/color-utils.js (pure): `isHex`, `contrast`, `warnings(hex, usedHexes)` -> `{codes:['pale'|'dark'|'close'], closeTo}`, `PRESETS` (light/dark hex of --pal-1..10 for the caller to add to usedHexes). Surfaces/presets are literals copied from tokens.css (pure, no DOM); update if tokens change. Thresholds: contrast <1.5, RGB distance <30.
- Check: `node web/color-utils.check.mjs` passes; `node --check` on edited files OK. No inline style=.
- Needs human click-through: category/tag colours unchanged on Overview, Transactions, Settings.
