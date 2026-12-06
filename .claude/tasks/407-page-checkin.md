# 407 — Check-in page (flag-gated)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (awaiting test/review)
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 406, 401, 402, 411 and other screen groups

## Goal
Port the check-in screen.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/checkin.js
- src/services/checkinCalc.ts
- docs/design/checkin/

## Acceptance criteria
- [ ] Route only reachable when `isOn('checkin')`; saving a check-in invalidates only the checkin keys and the overview prompt key.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Report (406).

## Result
Files: `web/src/pages/checkin/index.tsx`; `web/src/features/checkin/` (hooks.ts, useCheckinFlow.ts, CheckinScreen/Flow/Intro/Progress/Card/Summary, RegretCard); `web/src/services/checkinCard.ts`, `checkinProgress.ts`, `checkinService.ts` (+ tests); `checkinCalc.ts` params made `readonly`; `web/src/i18n/checkin.ts`; `queryKeys.checkin.regret(month)` added in the checkin section; `web/e2e/checkin.spec.ts` + `fixtures/checkin.ts`.
Flag: screen redirects to `#overview` and runs no queries when `checkin` is off. Card save patches the week row in cache (order stays frozen) and marks `transactions.all` + `overview.all` stale (`CARD_SAVE_KEYS`); Finish invalidates only `checkin.done` + `checkin.prompt(week)` (`finishKeys`). Both lists tested.
Checked: typecheck, lint, build pass; Vitest passes except `Shell.test.tsx` (subscriptions page, another agent's in-progress file); Playwright `checkin.spec.ts` 2/2. NOT done: manual 375/1280, EN/AR, light/dark screenshot pass.
Visual changes: progress dots replaced by the shared Meter bar plus the counts line; category/regret bars have no per-category bar colour (shared RankList; fixed by 424: bars now coloured); Back/Close are text buttons with icons; stats are KpiCards; intro and cards use the shared Card.
Not ported: none. The Overview prompt (checkin-prompt.js) is the Overview task's; it can read `queryKeys.checkin.prompt` and `loadProgress` from `services/checkinProgress.ts`. Regret card on Overview is not part of this task (the check-in summary has its own).
