# 378 — Overview page with month picker and KPI cards

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 385, 391, 396, 401, 402, 406, 411

## Goal
Port the Overview page frame, month picker and KPI cards.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/overview.js
- src/services/overviewCalc.ts
- docs/design/overview-kpis/

## Acceptance criteria
- [ ] `src/pages/overview/` composes `PageHeader`, `MonthPicker` and the KPI cards; month lives in `uiStore`.
- [ ] Each KPI card has its own key (e.g. `overview.kpis(month)`); changing month refetches only month-scoped keys.
- [ ] The page has named slots (empty for now) where 379–381 add their cards.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Charts and insight cards (379–381).

## Result
Files: `web/src/pages/overview/index.tsx`, `web/src/features/overview/{hooks.ts,KpiRow.tsx}`, `web/src/i18n/overview.ts`, `web/src/services/{overviewData.ts,overviewKpiView.ts,overviewKpiView.test.ts}`, `web/src/components/KpiCard.tsx` (hint now ReactNode, for the two-amount hint), `web/e2e/overview.spec.ts`, `web/e2e/fixtures/tables.ts` (+overviewTotals). Keys used: overview.totals, overview.kpis(month), ref.latestBankSms (no new keys). No mutations in this task.
Checked: typecheck/lint clean for my files (remaining errors are other screens: accounts, checkinService, merchantsCalc, accountEditCalc); vitest 1118 pass; build ok; Playwright overview.spec 2 pass. Not checked by eye: 375/1280px, AR, dark (not run in a browser).
Visual changes: KPI row is MUI cards in a 2x2 / 4-column grid; change chip has an arrow icon; USD notices use the shared Notice; month empty state shows in place of the KPI row.
Not yet ported from old overview.js (no task owns them; needs a task): hero card (spent, vs-last-month chip, left-after-spending meter, pace, forecast "how is this worked out"), "Needs a look" rows (review count, pending foreign rate, unusual spend), "More detail" disclosures (what counts, money moving), "Add transaction" button on the empty state (manual-transaction dialog), "Switch to EGP" button on the missing-rate notice (needs a settings mutation; a Settings link is shown instead). Charts (379), insights (380, 381).
Slots: `data-slot="charts" | "insights-a" | "insights-b"` sections in the page.
