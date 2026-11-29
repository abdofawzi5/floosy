# 110 — Web: Settings becomes a tabbed screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (refactor inside one screen)
- **Status:** done (needs human click-through)
- **Depends on:** 109, 058 (owns settings-catalog.js until done), 067 (edits settings.js currency control)
- **Can run in parallel with:** 105–108, 120–125 designs

## Goal
Split Settings into tabs using web/tabs.js: `settings.js` becomes the host; `settings-view.js` (theme, language, default currency), `settings-categories.js`, `settings-tags.js` (from `settings-catalog.js`), `settings-rates.js` (from `settings.js`).

## Context (read only these)
- web/screens/settings.js, web/screens/settings-catalog.js
- web/prefs.js, web/i18n.js (theme and language setters)
- docs/design/settings-tabs/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `settings-catalog.js` removed; its code moved without behaviour change (dialogs, colour/icon pickers from 058 work as before).
- [ ] Each tab module exports `render(panel)`; only the active tab loads its data.
- [ ] `#settings?tab=tags` opens Tags directly; reload keeps the tab.
- [ ] View tab: theme light/dark/system, language EN/AR, default currency (067 control) — changing them works as the header buttons do.
- [ ] A `features` tab slot exists in the host list but renders nothing until 111.
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Flags (111).
- New features.

## Result
- Files: `web/screens/settings.js` (host, tabs.js, lazy per tab, destroy on re-render/leave), new `settings-view.js`, `settings-categories.js`, `settings-tags.js`, `settings-rates.js`, `settings-common.js` (shared dialog shell/field/row/enable-disable helpers + common strings, split out of the removed `settings-catalog.js`); `web/style.css` (110 block: panel spacing).
- Catalog code moved unchanged; strings split into per-module `{en, ar}` tables. Features tab is in the host list with no module (empty panel until 111).
- TODO(111): usd_view flag does not exist yet, so the USD segment is not disabled; marker comment in `settings-view.js`.
- Checked: `node --check` on all settings files; script check that every `tr()` key exists in its table and en/ar keys match; no unused imports.
- Needs human click-through: tab switching and deep link `#settings?tab=tags`, reload keeps tab, dialogs/pickers, theme/lang/currency, RTL, 375px.
- Note: the router has no unmount hook, so host removes the tabs listener on re-render and on leaving `#settings`.

- Fix after 112: segmented() got per-item `disabled` (ui.js), settings-view uses it gated on `flagsAvailable() && !isOn("usd_view")`; flag switch disabled during save (settings-features.js); tabs.js onHash comment. node --check ok.
