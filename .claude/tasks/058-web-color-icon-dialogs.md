# 058 — Web: custom colour, warnings and icon picker wiring in the category and tag dialogs

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component from an approved design)
- **Status:** todo
- **Depends on:** 052 (user-approved), 054, 057, 060, 061, 062 (no open critical findings)
- **Can run in parallel with:** none (touches settings-catalog.js; no other task may edit it now)

## Goal
Build the approved design: 11th Custom swatch, native colour input plus hex field, non-blocking warnings, saving color_hex, and wire the icon picker (061) into the category dialog. Feature (agreed with user 2026-11-29): custom colours for categories and tags. 10 presets (smallint color 0..9 -> --pal-N) stay as quick picks; an 11th "Custom" option adds color_hex text (#RRGGBB). Second feature (same day): a wide icon library for categories (Lucide, vendored, lazy-loaded) with a searchable pop-up picker replacing the 16 radios. This task only wires the finished picker component in; it does not build it.

## Context (read only these)
- docs/design/dashboard/ (approved version from 052)
- web/screens/settings-catalog.js (colorRadios, openCategory, openTag, save payload, colored()); web/color-utils.js and palVar from 054; the icon picker from 061 (web/dialogs/icon-picker.js) and icons.js from 060
- Note: settings-catalog.js has uncommitted changes from 036; keep them

## Acceptance criteria
- [ ] Custom swatch + native `<input type="color">` + hex field, synced; invalid hex blocks Save with an inline message.
- [ ] Warnings pale / dark / close (naming the other item) shown as text, non-blocking; the used-colours list excludes the item being edited and disabled items are included.
- [ ] Save sends `color_hex` (null when a preset is chosen) and keeps `color` as the fallback preset index (never null on insert of a category). Choosing a preset clears color_hex.
- [ ] Editing an item with a hex pre-selects Custom and shows its value.
- [ ] The 16 icon radios in openCategory are replaced by the picker trigger from 061; the saved `icon` is the picked name (a Lucide name, or an existing old name when untouched); editing a category with an old name (e.g. `cart`) shows it as selected and saves it unchanged unless the user picks another.
- [ ] Charts, chips and swatches show the hex via palVar (spot check overview charts and a transaction row).
- [ ] CSP: no inline `style=` attributes; only style.setProperty; no new inline scripts.
- [ ] Spot check: a category saved with a non-sprite icon shows it in the chip, transaction row and chart legend after reload.
- [ ] EN/AR and light/dark work; keyboard reachable; copy in both languages.
- [ ] `graphify update .` run.

## Out of scope
- Migration, design changes, the picker itself (061) and the icon library (060).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
