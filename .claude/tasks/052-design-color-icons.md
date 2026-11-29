# 052 — Design: custom colour option and icon picker in the category and tag dialogs

- **Role:** designer
- **Complexity:** normal   → model: sonnet (one dialog pattern inside an approved design)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** none (013/014/047 approved)
- **Can run in parallel with:** 053, 054, 060 (different files). Run 022 after this.

## Goal
Update the dashboard prototype and DESIGN.md for the colour picker and the icon picker. Feature (agreed with user 2026-11-29): custom colours for categories and tags. 10 presets (smallint color 0..9 -> --pal-N) stay as quick picks; an 11th "Custom" option adds color_hex text (#RRGGBB). Second feature (same day): a wide icon library for categories (Lucide, vendored, lazy-loaded) with a searchable pop-up picker replacing the 16 radios. The user approves before 058 and 061 build it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md, prototype.html, prototype.css, README.md
- web/screens/settings-catalog.js (colorRadios, openCategory, openTag) to match the current dialogs

## Acceptance criteria
- [ ] Prototype: the colour field shows the 10 swatches plus an 11th "Custom" swatch (rainbow/spectrum face), in category and tag dialogs, light and dark, EN and AR/RTL.
- [ ] Choosing Custom reveals a native `<input type="color">` and a hex text field (`#3A7BD5`); the two stay in sync; invalid hex shows an inline error and blocks Save.
- [ ] Non-blocking warnings (text, not colour only, `role=status`): too pale for light mode, too dark for dark mode, too close to a colour already used by another category/tag (name the item). Save stays enabled.
- [ ] A preview chip shows the colour in the current theme.
- [ ] Keyboard and screen-reader behaviour described; no inline `style=` in prototype markup that the build must copy (CSP: use style.setProperty).
- [ ] Icon picker (category dialog only; tags have no icon): the 16 icon radios become one field showing the current icon + name and a button that opens a pop-up. Pop-up: search box (English names and Lucide tags; placeholder and labels in EN and AR), result grid, a "Suggested" section at the top with today's 16 icons, empty state ("No icons match"), clear/close buttons. At 375 it is a bottom sheet; at 1280 a centred dialog. Light and dark, EN and AR/RTL (grid and arrows mirror; icon glyphs do not).
- [ ] Icon picker keyboard and screen reader: focus goes to the search box on open; arrow keys move through the grid (roving tabindex, `role=grid` or listbox, pick one), Enter/Space selects, Esc closes and returns focus to the trigger; each cell has an accessible name (the icon name); result count announced via `role=status`; selected cell shown by more than colour.
- [ ] Loading state of the lazy library (a short "Loading icons" text, `role=status`) and a failure state with Retry (offline); the 16 Suggested icons work without loading the library.
- [ ] Prototype grid is a sample (about 60 icons, hand-picked from Lucide); say so. Chips, rows and charts need no design change.
- [ ] Task note: 022 edits DESIGN.md lines 3 and 5; do not clash (this task runs first).
- [ ] **User approval recorded in Status before 058 starts.**

## Out of scope
- Any code in web/. Charts and chips need no design change (they use palVar).

## Result
Done 2026-11-29. Files: docs/design/dashboard/prototype.html, prototype.css, DESIGN.md (new section "Custom colour and icon picker (052)" appended at the end plus 3 one-line edits in the Settings bullets; lines 3 and 5 untouched, so 022 does not clash), README.md.
- Colour: 10 presets + 11th Custom (spectrum face) in category and tag dialogs; native colour input + hex field kept in sync; inline error blocks Save; role=status warnings (pale on light, dark on dark, close to a named item); preview chip.
- Icons: field + button opens a second modal dialog (sheet <900, centred >=900): search, Suggested 16, All icons, empty, Loading, Offline + Retry, roving tabindex listbox, Esc returns focus. Sample grid = 63 icons (16 + 47 Lucide, paths from the vendored package, ISC).
- Checked: headless Chrome scripted run of the prototype (24 checks pass: 11 swatches, warnings, invalid hex, sync, picker open/search/empty/arrow keys/loading/offline/choose/save, AR edit with custom prefilled, tag dialog has no icon) and screenshots at 1280 light EN, 375 dark AR, 375 light offline. `node --check` on the script passes.
- Needs a human click-through: real touch on the native colour input (OS picker), screen-reader read-out, Arabic copy review, hex warnings thresholds (3:1 contrast, RGB distance 40) feel right.
- Data notes for 058/061 are items 18-20 in DESIGN.md (color_hex, icon any Lucide name, vendored lazy library).
