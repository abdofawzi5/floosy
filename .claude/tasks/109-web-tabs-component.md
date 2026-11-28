# 109 — Web: shared accessible tabs component

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component from an approved design)
- **Status:** todo
- **Depends on:** 104 (user-approved), 064 (last in-flight task editing web/style.css and index.html links)
- **Can run in parallel with:** 105–108, 110 cannot (uses it)

## Goal
Build `web/tabs.js` (one shared tabs component) and `web/tabs.css`.

## Context (read only these)
- docs/design/settings-tabs/DESIGN.md
- web/dom.js, web/ui.js (patterns)
- web/combobox.js (from 064: component style to copy)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `tabs(container, {tabs:[{id,label}], active, onChange})` renders tablist + panel, keyboard per design (arrows, Home/End, RTL-aware arrows), `aria-*` correct.
- [ ] Deep link: reads/writes `tab` in the hash query without adding history spam (replaceState) and keeps other params.
- [ ] Own CSS file `web/tabs.css` linked once in web/index.html; no edit to web/style.css.
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Settings screen changes (110).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
