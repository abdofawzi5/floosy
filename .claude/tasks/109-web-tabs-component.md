# 109 — Web: shared accessible tabs component

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component from an approved design)
- **Status:** done (needs human click-through)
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
Files: web/tabs.js (new), web/tabs.css (new), web/index.html (one link, after style.css).
API: `tabs(container, {tabs:[{id,label}], active, onChange, label?})` returns `{panels:{id:el}, select(id), destroy()}`. Caller fills `panels[id]`; panels built once, hidden via `hidden`. Hash `tab` param read on init and on hashchange, written with replaceState, other params kept. Arrows (RTL-aware via computed direction, wrap), Home/End, roving tabindex, aria-selected/controls/labelledby. Only own string: default aria-label (en/ar).
Checked: `node --check web/tabs.js`. Not checked (no browser): keyboard, RTL, 375px scroll, focus ring, hashchange. Not done: node self-check (needs DOM). 110 must call destroy() when leaving Settings, and pass `label`.
