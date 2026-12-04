# 304 — Shared ranked-list (bars) component; Overview categories use it

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 301 (approved by user)
- **Can run in parallel with:** 303, 305, 306

## Goal
Move the ranked-bars rendering out of `whereCard` into one shared component (name and options from the 301 design) so categories, tags (308) and the Report (313) all use it. The Overview "by category" card looks and behaves exactly as today.

## Context (read only these)
- docs/design/overview-kpis/DESIGN.md (ranked-list section)
- web/screens/overview-charts-category.js (`whereCard`, `prep`, `empty`), web/screens/chart-category-calc.js (`ranked`, `budgetState`)
- web/ui.js `card`, `meter`, `chip` (import only; do not edit ui.js)

## Files touched
web/rank-list.js (new; or the file name the design gives, inside `web/`), web/screens/overview-charts-category.js, web/tests/rank-list.test.mjs (new)

## Acceptance criteria
- [ ] Component takes generic rows (id, label, icon node or colour, amount node/value, optional budget + caption, optional muted, optional disabled chip), title, optional action, top-N + "Other" option, drill callback per row, empty state title/body. No category-specific text or data access inside it.
- [ ] `whereCard` calls the component; Overview "by category" output unchanged: top 5 + Other, one shared scale, budget tick, captions, drill to `#transactions?category=..&month=..`, Other row not clickable, aria-labels the same.
- [ ] Existing `.catlist`/`.catrow` CSS reused; do NOT edit `web/style.css` or `web/ui.js` (keeps this parallel with 303). If a CSS change is unavoidable, stop and note it in Result.
- [ ] New test renders the component with 7 rows (checks top 5 + Other, Other lists the rest) and with 0 rows (empty state).
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- The share donut (`shareBody`). Tag card (308). Report (313).

## Result
- Files: web/rank-list.js (new: `rankList({rows,onDrill,empty})`, `topWithOther(rows,n,makeOther)`), web/screens/overview-charts-category.js (`whereCard` uses it; `empty()` now returns {title,body}), web/tests/rank-list.test.mjs (new).
- No change to style.css or ui.js (existing .catlist/.catrow reused). Top-N cut is the exported helper `topWithOther` (design: caller cuts), not inside rankList.
- Checked: `node --test web/tests/` 334 pass, 0 fail. Not checked in a browser.
