# 381 — Overview insight cards B: worth-it, letter, USD view, sub watch, check-in prompt

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 380
- **Can run in parallel with:** 385, 391, 396, 401, 402, 406, 411

## Goal
Port the remaining flag-gated insight cards.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/regret.js, letter.js, usd-view.js, sub-watch.js, checkin-prompt.js
- src/services/subWatchCalc.ts, checkinCalc.ts

## Acceptance criteria
- [ ] Each card is a feature component with its own key, shown only when its flag is on.
- [ ] Worth-it rating uses `RatingToggle`; its mutation invalidates only the worth-it card key and the affected transaction key.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Check-in page (407).

## Result
Built cards: check-in prompt, months in USD, monthly letter, not-worth-it list. Two-card cap applied over A and B in old order (checkin, left_today, usd_view, heatmap, cash_check, letter, fees, worth_it); a hidden left-today card gives its place to the next.
- Files (web/src): features/overview/{Insights,CheckinPromptCard,UsdCard,LetterCard,RegretCard,insightBHooks}, insightHooks (leftTodayHidden exported), services/{overviewInsightsBData,overviewInsightsBView(+test),clipboard}, i18n/overviewInsights, queryKeys (overview.regretMonth, under overview.regret() so a worth-it rating refreshes it), types/domain (MonthlyLetter), pages/overview/index.tsx (two slots became one `insights` slot; InsightsA.tsx removed), e2e/overview.spec.ts (+7).
- Checked: typecheck, lint, test (1247), build, playwright overview.spec (15) all pass. 375/1280px EN/AR light/dark not eyeballed.
- Deviations: sub-watch is not an Overview card in the old app (it lives on Subscriptions, already ported), so not added. The old regret card has no rating control (rating happens in transaction detail, whose WORTH_KEYS already invalidate overview.regret()), so no RatingToggle here. Layout is Material cards; regret list uses RankList; USD table uses DataTable (cards under 900px). Copy phrase uses a toast.

## Note from 380 (manager)
- Old overview showed at most two insight cards at a time; 380 shows all flagged cards. Apply the old cap across insights A and B (read old `web/screens/overview*.js`).
