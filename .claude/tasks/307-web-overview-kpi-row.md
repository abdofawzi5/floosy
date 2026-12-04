# 307 — Overview: show the KPI row

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 303, 305
- **Can run in parallel with:** 309, 310, 311, 312 (different files)

## Goal
Render the KPI row at the top of Overview using the shared KPI card (303) and `kpis()` (305), as in the 301 design.

## Context (read only these)
- docs/design/overview-kpis/DESIGN.md
- web/screens/overview.js (`view()`, `T`, the `M` money helper, `safe()`), web/ui.js (KPI card from 303)
- web/screens/overview-calc.js (`kpis`)

## Files touched
web/screens/overview.js (and web/style.css only for grid placement, if the design needs it)

## Acceptance criteria
- [ ] KPI row sits below the hero and "Needs a look", above the charts (approved 301 design, section 3); placement on desktop/mobile matches the design. (Amended 2026-12-04: the earlier "first content after notices" text predates the approved design.)
- [ ] Every value goes through the same `M` helper as the hero (USD mode converts with the month rate). Null KPI shows the design's empty state, not "0" or "null".
- [ ] Hero changes exactly as the design says (no number shown twice).
- [ ] EN + AR texts in `T`; no hard-coded text in the component call beyond labels passed in.
- [ ] A KPI failure must not break Overview (wrap like the charts' `safe()`).
- [ ] No new database read.
- [ ] Tests pass: `node --test web/tests/` (screens smoke test still renders Overview).

## Out of scope
- Tag card (308). Report.

## Result
Done. web/screens/overview.js only: `kpiRow` (4 `kpiCard`s from `kpis()`, wrapped in `safe()`, class `full`) placed after hero/Needs-a-look, before the charts (per approved design section 3, not above the hero). EN+AR texts `k_*` in `T`; values via `M`; salary null shows an em dash plus hint; card 4 chip only when fixedChange is non-zero. Hero lost the "of X salary" sentence (meter kept); `of_sal` key now unused. No new reads, no CSS change. `node --test web/tests/`: pass (see WORKLOG).
