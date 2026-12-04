# 303 — Shared KPI card component

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 301 (approved by user)
- **Can run in parallel with:** 304, 305, 306

## Goal
Add the one shared KPI card (and the row that holds several) named in the 301 design to `web/ui.js`, with its CSS. No screen uses it yet.

## Context (read only these)
- docs/design/overview-kpis/DESIGN.md (KPI card section)
- web/ui.js (`card`, `chipOf`, `moneyNode` for the existing patterns), web/style.css
- web/tests/shared-components.test.mjs (how shared components are tested)

## Files touched
web/ui.js, web/style.css, web/tests/shared-components.test.mjs

## Acceptance criteria
- [ ] One exported function in `web/ui.js` (name from the design) with the options the design lists (label, value node, optional chip, optional hint, optional href). It holds no screen text, no data fetching, no screen logic.
- [ ] A row/container for several cards, if the design has one, is in the same component or a CSS class; not a second copy.
- [ ] CSS uses only tokens from `web/tokens.css`; works in light/dark and RTL; values use `moneyNode` passed in by the caller.
- [ ] Accessible: a link card has an accessible name that includes label and value.
- [ ] Test in `web/tests/shared-components.test.mjs` covers render with and without chip/hint/link.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Wiring into Overview (307) or Report (313). Other components.

## Result
Added `kpiCard({label,value,chip,hint,href})` to web/ui.js (div, or one `<a>` when href; link text = label+value+chip+hint = accessible name). Row = CSS class `.kpi-row` (2 cols, 4 on desktop) in web/style.css with `.kpi*` styles, tokens only, logical props. Test added in web/tests/shared-components.test.mjs. `node --test web/tests/`: 328 pass.
