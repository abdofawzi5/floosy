# 064 — Web: shared combobox component

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (needs human click-through)
- **Depends on:** 063 (approved), 058 and 061 (they may append to web/style.css; wait so the CSS append does not clash)
- **Can run in parallel with:** 055, 056, 057

## Goal
Build web/combobox.js and append its CSS to web/style.css under a header, per the approved design.

## Context (read only these)
- docs/design/dashboard/ (approved dropdown design), web/dom.js, web/ui.js (openDialog, chip helpers: read only), web/i18n.js, web/style.css
- Shared rules (all tasks here): no innerHTML, no inline style=, build with h()/ico() from web/dom.js (CSP). EN/AR + RTL, light/dark, targets >= 44px, bottom sheet at 375, popover at 1280. Search matches EN and AR names (name_ar falls back to name).

## Acceptance criteria
- [ ] `combobox({ label, options, value, placeholder, onChange, searchMin })` returns an element. Option = `{ value, label, labelAr?, icon?, color?, disabled? }`. Control exposes `.value` get/set so call sites can swap a select with little change.
- [ ] WAI-ARIA combobox/listbox: role=combobox with aria-expanded, aria-controls, aria-activedescendant; role=listbox/option with aria-selected; visible label and aria-label.
- [ ] Keys: type-to-filter, Up/Down, Home/End, Enter selects, Esc closes and returns focus to the trigger, Tab closes. Focus moves to the search box on open and returns to the trigger on close. Click outside closes.
- [ ] Search is case-insensitive and matches both EN and AR names; label follows the UI language; fallback to the other name when empty. Search box hidden when options <= searchMin (default 7), the list stays keyboard-operable.
- [ ] Optional icon / colour dot via categoryIcon and palVar (do not edit data.js, ui.js or icons.js; import only).
- [ ] Popover at 1280, bottom sheet at 375 with backdrop; RTL and dark verified; 44px targets; empty state "No results" in EN/AR.
- [ ] Zero innerHTML and zero inline style=; `grep -n "innerHTML\|style=" web/combobox.js` empty.
- [ ] Mixed-case check: a small assert-based self-test or documented manual check list in Result.

## Out of scope
- Swapping call sites (065–069). Do not edit data.js, ui.js, icons.js, icon-lib.js, settings-catalog.js, dialogs/icon-picker.js.

## Result
Files: web/combobox.js, web/combobox.check.mjs, CSS appended to web/style.css under `/* ---- 064 ---- */`.
Checks: `node web/combobox.check.mjs` ok (normalize, EN+AR filter, nextEnabled, label fallback); `node --check`; grep innerHTML/style= empty (only CSSOM setProperty for --c/--cb-x/--cb-y/--cb-w).
Design: panel is native `popover=manual` (top layer, not clipped by dialog); flips up; sheet under 900px with ::backdrop scrim + scroll lock. Esc preventDefault+stopPropagation (keeps dialog open). Ctrl/Cmd+Home/End in search box; Home/End in select-only.
Extras: option `chip` (text, e.g. Disabled), `colorHex`; `root.trigger` exposed for aria-invalid/focus.
Not done: no search icon in search box (sprite in index.html has none; not my file). Add `i-search` later.
Human click-through needed: popover in a dialog (Esc keeps dialog open), flip up, 375 sheet, RTL/dark, 44px targets, screen reader, search autofocus on touch (always focuses).


### Fix after 069
- `web/combobox.js`: floosy:lang listener removes itself once root is detached, and refreshes trigger/close/clear/search/listbox aria text while connected; resize/scroll close skipped under MOBILE (keyboard no longer closes sheet); Space selects on open non-searchable combobox; empty state is a sibling div outside the listbox (ul hidden while empty). `node --check` + combobox.check.mjs pass. Needs human click-through: mobile sheet with keyboard, empty state look.
