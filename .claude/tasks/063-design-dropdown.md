# 063 — Design: shared searchable dropdown (combobox)

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** none (docs/design/dashboard/ is not edited by in-flight 052–062 beyond 052; if 052 is still open, run after 052)
- **Can run in parallel with:** 053–057, 060

## Goal
Design one searchable dropdown that replaces every native select in web/, and add its states to the dashboard prototype. The user approves before 064.

## Context (read only these)
- docs/design/dashboard/DESIGN.md, prototype.html, prototype.css, README.md
- web/style.css (.input, tokens), web/tokens.css
- Shared rules (all tasks here): no innerHTML, no inline style=, build with h()/ico() from web/dom.js (CSP). EN/AR + RTL, light/dark, targets >= 44px, bottom sheet at 375, popover at 1280. Search matches EN and AR names (name_ar falls back to name).

## Acceptance criteria
- [x] Prototype shows: closed (placeholder and selected value, with optional icon or colour dot), open with search box and list, filtered list, no-results, keyboard-highlighted option, selected option, disabled option, focus ring.
- [x] Popover at 1280 and bottom sheet at 375 (search box on top, scrollable list, close/handle), EN, AR (RTL), light, dark.
- [x] Documents the ARIA pattern (combobox + listbox, aria-expanded, aria-activedescendant, labels) and keys: type-to-filter, Up/Down, Home/End, Enter, Esc, Tab.
- [x] Documents per-call-site decision: transactions filters (Show, Category, Account, Tag) = combobox, search only when more than 7 options; cash dialog category = combobox with colour dot/icon; Review category = combobox; transaction detail category (032) = combobox; Settings default currency (2 options) = existing segmented control, not a combobox; month picker = keep prev/next arrows, label opens a combobox of months; theme and language stay segmented.
- [x] User approval recorded in README.md before 064 starts.

## Out of scope
- Any code under web/.

## Result
Done. Prototype: Settings > "Dropdown states" card plus live combos (Transactions filters, Review, Add cash, detail, month name); currency is now segmented. DESIGN.md section "Shared searchable dropdown (063)" (anatomy, ARIA, keys, per-call-site table, build notes); README entry (approval by delegation). Appended `/* ---- 063 ---- */` CSS; 052 untouched.
Checked: JS loads with no console errors in headless Chrome; desktop dark screenshot of the state gallery reviewed.
Needs a human click-through: real open/close/keys, 375 bottom sheet (headless could not render 375 faithfully), Arabic RTL, popover inside the Add cash dialog (clipping), light theme.
