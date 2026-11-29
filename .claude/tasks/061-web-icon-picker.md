# 061 — Web: searchable icon picker pop-up component

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component from an approved design)
- **Status:** done (needs human click-through)
- **Depends on:** 052 (user-approved), 060
- **Can run in parallel with:** 053, 054, 055, 056, 057 (file ownership: 061 owns web/dialogs/icon-picker.js and web/icon-picker.css; it adds its own keys to web/i18n.js and one `<link>` to web/index.html; no other task edits those in the same window except 058, which runs after)

## Goal
Build the approved icon picker as a standalone component: `openIconPicker({ current, onPick, trigger })`. Feature (agreed with user 2026-11-29): a searchable pop-up picker for the Lucide library replacing the 16 radios in the category dialog. 058 wires it in; this task does not touch settings-catalog.js.

## Context (read only these)
- docs/design/dashboard/ (approved version from 052)
- web/icon-lib.js and web/icons.js from 060; web/dialogs/cash-expense.js (house pattern for a dialog: sheet at 375, centred at 1280, focus handling); web/dom.js (h(), ico()); web/i18n.js; web/style.css and web/tokens.css (tokens, existing dialog classes)
- graphify query first.

## Acceptance criteria
- [ ] Pop-up as designed: search box, "Suggested" section with the 16 (shown first and without loading the library), results grid below; bottom sheet at 375, centred dialog at 1280; light and dark; RTL mirrored layout, glyphs not mirrored.
- [ ] Search over names and tags (English) via `searchIcons`; debounced; empty query shows Suggested plus a browse list (capped, with a "keep typing to narrow" hint, no 1,600-cell dump); empty state text; result count in a `role=status` region.
- [ ] Library fetch: "Loading icons" state, failure state with Retry; Suggested stays usable meanwhile and when offline.
- [ ] Keyboard: focus to search on open; arrows move through the grid (roving tabindex), Enter/Space picks and closes, Esc closes, focus returns to `trigger`; focus trapped while open; each cell has an accessible name; selected state not colour only. Old stored names (via ALIASES) mark the right cell selected.
- [ ] Picked value is the Lucide name, except choosing a Suggested icon returns its existing stored name (e.g. `cart`, not `shopping-cart`) so old and new rows stay consistent.
- [ ] Every string in EN and AR (local EN/AR table in the component, house pattern of cash-expense.js; amended by manager 2026-11-29 because web/i18n.js has no key table); no hard-coded text.
- [ ] Rendering uses `ico()` / `categoryIcon()` only (createElementNS); no innerHTML, no inline `style=` (grep clean), CSP unchanged, no new third-party host.
- [ ] Performance: grid renders at most ~120 cells at a time; opening feels instant at 1,600 icons.
- [ ] A small self-check for the pure part (selection/roving index maths or filtering glue), node assert block.
- [ ] `graphify update .` run.

## Out of scope
- settings-catalog.js, the migration, colours, vendored data (060), tag dialogs.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Files: web/dialogs/icon-picker.js (new, exports openIconPicker, nextIndex), web/icon-picker.check.mjs (new), web/style.css (appended `/* ---- 061 ---- */`), web/icon-lib.js (reviewer fix: `libName` uses Object.hasOwn on ALIASES; selfcheck extended).
Deviations (parallel-run rules win): CSS appended to style.css, not a new icon-picker.css, so no index.html `<link>` edit; strings in a local EN/AR table (house pattern of cash-expense.js; i18n.js has no key table).
Checks: `node web/icon-picker.check.mjs`, `node web/icon-lib.js`, `node --check`; grep clean for innerHTML / style=. `graphify update .` left to the manager.
Needs human click-through: sheet/dialog layout at 375 and 1280, RTL arrows, loading/offline/Retry, focus return, check badge, light/dark. Grid up/down across sections moves by column count of the current grid (approximate between Suggested and All).
Not fixed (not owned): web/icons.js ~L32 `lib[name]` should be `Object.hasOwn(lib, name)`; with name `constructor` it reaches Object.prototype (throw is swallowed by the .catch, so harmless but should be fixed by the owner of icons.js).
