# 451 — Shared components: clickable BarChart bars, clickable DataTable rows, RankList Load more

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 450 (owner-approved design)
- **Can run in parallel with:** none (452 and 453 use these options)

## Goal
Add the three options named in the approved design to the shared components, so screens can opt in. Callers that do not pass them behave exactly as today.

## Context (read only these)
- docs/design/report-drill/DESIGN.md (component options section)
- web/src/components/BarChart.tsx, DataTable.tsx, RankList.tsx, web/src/services/barGeometry.ts (`indexAt`)
- Their tests: web/src/components/Charts.test.tsx, TableTabs.test.tsx, Lists.test.tsx
- web/src/pages/themePreview/ComponentDemos.tsx (add a demo for each new option)

## Acceptance criteria
- [ ] BarChart: optional activate callback (name per design) receiving the bar key; fires on pointer click on a bar and on Enter/Space while a bar is selected; points can be marked not clickable (per design); role/aria per design. Without the callback: markup and behaviour unchanged.
- [ ] DataTable: optional row-activate callback (plus per-row aria label if the design asks); works in table mode and compact card mode; keyboard reachable (Tab + Enter); rows can be marked not clickable (forecast row). Without it: unchanged.
- [ ] RankList: optional paging (first N, "Load more" button showing the next N, label passed in by the caller); button hidden when all rows show; focus moves sensibly after Load more (per design). Existing `top`/`makeOther` callers unchanged.
- [ ] No screen text, data fetching or screen logic inside the components; logic beyond a few lines goes into a service.
- [ ] One component test per new option (Arrange/Act/Assert, one expect, no time waits), incl. keyboard activation.
- [ ] `npm --prefix web run typecheck`, `lint`, `test` pass.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Using the options in Overview or Report (452, 453).

## Result
Props follow DESIGN.md section 6.
- BarChart: `onSelect(key)`, `BarPoint.selectable/ariaLabel/actionLabel`. With onSelect: listbox + sr-only options, aria-activedescendant, Enter/Space/mouse click activate, touch tap selects and shows 44px action button. Without: unchanged.
- DataTable: `onRowClick/rowLabel/rowDisabled`. Real button in first cell stretched over row (table and card mode), row focus ring.
- RankList: `page {size, step, moreLabel, statusLabel}`; Load more button, role=status line, focus to first new row, resets when rows length changes.
- Files: web/src/components/{BarChart,DataTable,RankList}.tsx, Charts.test.tsx, TableTabs.test.tsx, Lists.test.tsx, web/src/pages/themePreview/ComponentDemos.tsx.
- Checked: typecheck, lint, vitest all green (+17 tests). Not checked in a real browser (jsdom only).
- Note for 452/453: BarChart default help text and actionLabel come from callers; touch detection uses pointerType.

- Review fixes (455): DataTable row button position static so ::after covers row; RankList resets paging on row ids change, hides status when all rows fit; BarChart non-selectable zero readout shows label only.
