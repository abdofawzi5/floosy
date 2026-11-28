# 110 — Web: Settings becomes a tabbed screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (refactor inside one screen)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
