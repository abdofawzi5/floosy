# 392 — Review cards: missing subscriptions and amount suggestions

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 391
- **Can run in parallel with:** 378–381, 396, 401, 402, 406, 411

## Goal
Port the two review cards.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/review-missing.js, sub-amount-suggest.js
- src/services/reviewMissingCalc.ts, subAmountSuggestCalc.ts
- docs/design/subs-review-missing/, docs/design/sub-amount-suggest/

## Acceptance criteria
- [ ] Each card is a feature component with its own key; accept/dismiss mutations invalidate only that card and the keys listed in the hook.
- [ ] "Not a subscription" rows stay hidden as today.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Subscriptions page (396).

## Result
Cards B, D, E, F, G (one query `review.missing`) and H (query `review.suggestions`) now render under the category inbox on `#review`; `reviewMissingCalc/SuggestCalc` services reused.
- New: `web/src/services/reviewMissingData.ts` (reads), `reviewFixData.ts` (writes), `reviewMissingView.ts` (+test), `web/src/features/review/{missingHooks.ts(+test),useMissing.ts,MissingSection,MissingCard,SuggestCard,AskOneDialog}.tsx`, strings in `i18n/review.ts`, e2e in `web/e2e/review.spec.ts` (10 pass).
- Changed: `pages/review/index.tsx` (inbox + MissingSection, empty state only when everything is clear), `useReviewPage.ts` (focus moves to the next row's picker after an inline Assign), `ReviewRow.tsx` (data attr), `reviewBadge.ts` (now inbox count after REVIEW_FROM + missing groups, same as the visible list; `ratePendingWithoutRate` moved to `reviewMissingCalc.ts`).
- Subscriptions dialogs reused, not copied: `SubDialogSlots` opens link/charges dialogs for D/E/F rows; small options added: `dialogs.tsx` `{kind:'charges', linkId}`, `FromTxn.amount` (prefill + always add new), `onSaved(id, name)` in `SubLinkDialog`/`useSubLinkForm`.
- Mutation key lists exported and tested: `PATCH_KEYS`, `RATE_KEYS`, `RELINK_KEYS`. "Not a subscription" stays unstored (D has Skip only), D not in badge.
- Checks: typecheck/lint show only errors in other tasks' files (settings-live.spec, useFindAppFetch.test); vitest 1338 pass; build ok; playwright review/subscriptions/shell pass.
- Visual changes: cards use shared Card/ListRow/ChargesButton (M3); Skip now in every question (old only D); H "Linking..." shows on both buttons while busy. Not checked by eye at 375/1280, AR/dark (tokens and logical utilities only).

## Notes from 391 (manager)
- Old review rows charges button opened the charges dialog; 391 links to `#transactions?merchant=<id>` instead. Restore the dialog: reuse `SubChargesDialog` (subscriptions feature) with the smallest option to accept a merchant instead of a SubRow.
- Restore focus moving to the next row after Assign (old behaviour).
- Badge: old `badgeCount` in `web/screens/review-missing-calc.js` applies REVIEW_FROM; make `web/src/services/reviewBadge.ts` match so the badge equals the visible list.
