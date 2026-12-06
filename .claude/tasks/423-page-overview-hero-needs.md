# 423 — Overview hero, "Needs a look", "More detail", empty-state add button, Switch-to-EGP

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (needs review)
- **Depends on:** 381 (all edit `web/src/pages/overview/index.tsx`)
- **Can run in parallel with:** screens other than overview

## Goal
Port the overview parts task 378 found unowned, so the React overview drops nothing the old one shows.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md`
- Old: `web/screens/overview.js` (hero: spent, change chip, left-after-spending meter, pace, forecast breakdown; "Needs a look" rows; "More detail" panels; Add-transaction button on the empty state; "Switch to EGP" on the missing-rate notice)
- New: `web/src/pages/overview/index.tsx`, `web/src/features/overview/`, `web/src/services/overview*.ts`, `web/src/i18n/overview.ts`
- 378 Result (what exists)

## Acceptance criteria
- [ ] Hero card shows spent, change chip, left-after-spending `Meter`, pace and forecast breakdown, from services (no logic in components).
- [ ] "Needs a look" rows and "More detail" panels (`Disclosure`) show the same data as the old screen.
- [ ] Empty state has the Add-transaction button opening the same add flow the transactions screen uses (reuse it; if not built yet, note it).
- [ ] "Switch to EGP" button on the missing-rate notice saves the setting through a mutation that invalidates only the keys it affects; the Settings link stand-in is removed.
- [ ] All strings in `web/src/i18n/overview.ts` (EN+AR). Smoke e2e covers the hero.
- [ ] Pass: typecheck, lint, test, build, e2e.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Result
Files (all under `web/src/`): new `features/overview/{HeroCard,NeedsCard,MoreDetailCard,EmptyMonth,heroHooks,forecastHook}.ts(x)`; new services `overviewForecast`, `overviewHeroView`, `overviewNeedsView`, `overviewDetailView` (+ tests); `overviewData.ts` (+`fetchReviewCount`, `fetchHistoryRows`); `overviewChartsData.ts` (spending rows also select `currency`); `overviewTrendView.ts` (`paceView` takes the steady forecast, per 379 note) and `chartHooks.ts` (pace chart uses `useForecast`); `KpiRow.tsx` (Switch to EGP via `useDefaultCurrency`, shared `Fill`, `EmptyMonth`); `pages/overview/index.tsx`; `i18n/overview.ts` (EN+AR); `e2e/overview.spec.ts` (+7 tests). No new query keys (reused `overview.kpis/spending/reviewCount/history`, `subscriptions.list/links`, `ref.linkedCharges`).
Checks: typecheck (only another agent's `TxFormFields.tsx` errors earlier, gone at end), lint, test (1296), build, e2e overview.spec (22) pass.
Visual changes: hero is a Card with the spent figure as a link, change chip, meter; forecast breakdown in a Disclosure; "Needs a look" is its own card of ListRows (max 3); "More detail" holds the two closed panels (what counts, money moving) as Disclosures. The 6-month, share and Ideas panels are the existing cards (379/380). Missing-rate notice: "Add rate" now opens Settings > rates; the notice text no longer says "in Settings".
Notes: hero sits above the USD notices (KpiRow owns them). Add button opens `openDialog('transaction-add')`; the form is task 387's. The unused `Fill`/`HintAmounts` duplicate in KpiRow was replaced by the existing `Fill`.

## Note from 379 (manager)
- Pass the steady forecast (needs subscription renewals) into `paceView` in `overviewTrendView.ts`; do not rebuild the 6-month and share panels, they are cards in the charts slot now.
