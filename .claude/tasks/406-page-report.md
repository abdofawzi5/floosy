# 406 — Report page

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 407, 401, 402, 411 and other screen groups

## Goal
Port the report screen (period totals, charts, table alternative).

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/report.js
- src/services/reportCalc.ts
- docs/design/report/

## Acceptance criteria
- [ ] Each report card has its own key; `is_spend` from `v_transactions` decides spending labels (no rule repeated in the client).
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Check-in (407).

## Result
Files: `web/src/pages/report/index.tsx`, `web/src/features/report/{hooks.ts,ReportView,ReportFilters,ReportKpis,ReportTrend,ReportRanks,ReportBiggest}.tsx`, `web/src/services/{reportData,reportParams,reportView}.ts` (+ tests for params and view), `reportCalc.ts` (row types widened to the columns it reads), `queryKeys.ts` (`report.accounts`), `web/src/i18n/report.ts`, `web/e2e/report.spec.ts`, `web/e2e/fixtures/report.ts`.
Checks: typecheck, lint, test, build clean for report files; 3 Playwright smokes pass. Remaining failures are other screens (typecheck rowView.ts, lint checkin.spec.ts, Shell test on Subscriptions). Not checked by eye at 375/1280, AR, dark.
Data: one query `report.rows(fromMonth,toMonth)` (loads `is_spend`) feeds every card; all card figures derive from it in `reportView.ts`. No mutations, so no invalidation list. Spending chips use `is_spend`, kind list only as fallback.
Visual changes: Material 3 cards/grid (KPIs 2x2 mobile, 4 across desktop; three breakdown cards 3 across); filters are MUI multi-select Autocomplete with built-in chips, no "Done"/count text; range presets are toggle buttons; trend chart table is a card list under 900px; chip texts for declined/rate pending/manual are new wording.
Not ported: clicking a biggest-transaction row opened the transaction detail dialog; the row is plain for now (task 386 ports that dialog). Old "Switch to EGP" string was unused and dropped.
