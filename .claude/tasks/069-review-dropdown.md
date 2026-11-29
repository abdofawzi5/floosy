# 069 — Review: combobox (accessibility and code)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (review; 2 major, minors) 2026-11-29
- **Depends on:** 064, 065, 066, 067, 068
- **Can run in parallel with:** none

## Goal
Read-only review of web/combobox.js, its CSS and every swapped call site.

## Context (read only these)
- web/combobox.js, web/style.css (combobox section), the call sites from 065–068, docs/design/dashboard/ dropdown design

## Acceptance criteria
- [ ] ARIA correctness (roles, aria-expanded, aria-activedescendant, labelling), keyboard map, focus return, focus trap interplay with dialogs, screen-reader names in EN/AR.
- [ ] CSP: no innerHTML, no inline style=; no leaked listeners (outside-click, resize) after close or re-render.
- [ ] EN+AR search, RTL, light/dark, 44px, 375 sheet vs 1280 popover.
- [ ] `grep -rn "h('select'" web --include='*.js'` has no results outside vendor.
- [ ] Findings list with severity; critical ones go back to 064 or the call-site task.

## Out of scope
- Writing fixes.

## Result

Reviewed 064 combobox.js + CSS, 065 transactions, 066 cash-expense + review, 067 settings, 068 monthPicker, 032 transaction-detail. `node --check` and combobox.check.mjs pass. `grep h('select'` outside vendor: none. No inline style=/innerHTML (CSSOM setProperty only). No open critical.

Major
1. web/combobox.js:176 `window.addEventListener('floosy:lang', ...)` is never removed. Every re-render (transactions filter change rebuilds 4 comboboxes; Review draw; dialogs) leaks one listener and a detached tree per instance, and each runs on every lang change. Fix: register on open and remove on close, or guard with `if (!root.isConnected) return` plus remove self (`{ once }` is not enough); simplest: `const onLang = () => { if (!root.isConnected) return window.removeEventListener('floosy:lang', onLang); ... }`.
2. web/combobox.js:126 resize and capture-scroll listeners close the panel. On phones (sheet, 375px) focusing the search input (line 127) raises the keyboard, which fires resize on Android (and may scroll the page), so the sheet likely closes the moment it opens. Fix: in onResize/onScroll return early when `matchMedia(MOBILE).matches` (sheet is full-width, needs no repositioning). Needs a device check, not verifiable here.

Minor
- combobox.js:170 / 147: open list on the non-searchable trigger, Space is not handled; native button click toggles close without selecting. APG select-only: Space should pick the highlighted option (add key===' ' branch when !searchable).
- combobox.js:80 `<li role="presentation">` empty state inside role=listbox: listbox should own only options; move the empty message out of the ul (live region already announces it).
- combobox.js:45,52,60 label/placeholder text is captured at creation and not refreshed on `floosy:lang` (aria-label of search, title). Fine while screens re-render on lang (app.js:119 does route()); open dialogs may stay stale. Low impact.
- combobox.js:133/129 if the root is removed while open (dialog closed, Review draw rebuild, already reported) pointerdown/scroll/resize listeners stay until the next event; self-cleaning, harmless.
- Already reported, confirmed: Review draw() drops an open list; unused `.month .lbl` (style.css 068; the rule actually present is `.month .cb-label`, check `.lbl` elsewhere); `.cb-q` padding line duplicated (style.css, `padding:8px 44px 8px 12px;padding-inline:12px 44px`).
- cash-expense.js:84 `field('c-cat','',cat)` gives an empty label slot; the combobox label is the visible name. Fine, but `.cb-label` is a span not a label, so clicking the text does not focus the trigger.
- monthPicker: fine (searchMin Infinity, prev/next disabled at ends, sr live text). `.month .cb-label{display:none}` still works as aria-labelledby source.

Checked OK: roles (combobox button + listbox + option), aria-expanded, aria-activedescendant on trigger/search, aria-selected/disabled, aria-labelledby, Escape stopPropagation keeps the dialog open, Tab closes with focus return (no dialog trap conflict, popover is in the dialog top layer), EN/AR labels and diacritic/alef search, RTL placement (right-aligned) and logical CSS, 44px targets, tokens for light/dark, 900px breakpoint sheet vs popover. Human click-through needed: 375px keyboard behaviour (major 2), screen reader names AR, dark-mode contrast of `.cb-opt.hl`, popover inside a modal dialog on Safari.

