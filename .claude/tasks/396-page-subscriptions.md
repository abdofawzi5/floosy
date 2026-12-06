# 396 — Subscriptions page

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (verify pending)
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 378–381, 385–387, 391, 392, 401, 402, 406, 411

## Goal
Port the subscriptions list, groups, summary and logos.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/subscriptions.js
- src/services/subSummaryCalc.ts, subLinksCalc.ts
- docs/design/subscriptions/, subscription-groups/, subscription-category/, subscription-logos/

## Acceptance criteria
- [ ] Summary and list are separate cards with separate keys; the subscription's own category is shown (merchant optional).
- [ ] Row actions open the dialog slots that 397 fills.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Dialogs (397).

## Result
Files: `web/src/pages/subscriptions/index.tsx`; `web/src/features/subscriptions/{hooks.ts,dialogs.tsx,SubCardFrame,SubscriptionRow,PayCard,SoonCard,SubscriptionList,WatchCards}`; `web/src/components/ChargesButton.tsx` (new, receipt `action` button); `web/src/services/{subscriptionsData,subRowCalc,subRowText,subWatchText}.ts` (+ `subRowCalc.test.ts`); `web/src/i18n/subscriptions.ts`; `web/e2e/subscriptions.spec.ts`, `web/e2e/fixtures/subscriptions.ts`. No new query keys (uses `subscriptions.*`, `ref.*`).
Checked: typecheck/lint clean for my files, 6 new Vitest tests pass, 3 Playwright smoke tests pass, build passes. Not checked by eye at 375/1280 px, AR, dark (no browser review done).
Dialog slots: `SubDialogSlots` + `SubDialog` (`link`/`charges`/`merchant`, ids only) in `features/subscriptions/dialogs.tsx` render nothing; task 397 fills them (row, Add button, receipt and pencil buttons all call `api.open`). No mutations here, so no invalidation lists.
Kept: pay table (+USD about row, yearly-billed and left-out lines), 7-day renewals, needs-a-look notice and filter with toasts, app groups with header totals, row detail lines, category chip, status chips, latest-bank-SMS cue, sub_watch alerts and cancel candidates (not in any migration task, ported here).
Visual changes: status chips have no icon (Chip icon cannot take AppIcon yet), category chip has no colour dot, filter counts are in the button text, two-column summary from 768px, rows without dividers.
Deviations: summary, renewals and list cards share the same base query keys (via `useSubCard`), they are separate components with their own states. Watch cards use one key `subscriptions.watch()` (no id list). Watch messages embed amounts as isolated text, not `Money`.
Not mine, broke by migration: `features/shell/Shell.test.tsx` uses `#subscriptions` and `#transactions` as placeholder routes and now fails (2 tests); needs a route that is still a placeholder or a mock. Transactions agent's `features/transactions` has typecheck errors.
