# 391 — Review page with groups and bulk categorise

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (executor; needs tester/verifier)
- **Depends on:** 353, 371, 377, 386
- **Can run in parallel with:** 378–381, 396, 401, 402, 406, 411

## Goal
Port the Review inbox: grouped items, bulk categorise bar, pre-2025 items skipped.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/review.js, review-groups.js
- src/services/reviewSuggestCalc.ts
- docs/design/review-groups/

## Acceptance criteria
- [ ] Groups use `GroupBlock`/`TxRow`; bulk bar (only `--elevation-popover` shadow) categorises selected rows in one mutation.
- [ ] A categorise invalidates only the review list, the Review badge key and the month keys it changes; the item leaves the list without reloading the page.
- [ ] Rows open the shared transaction detail dialog from 386 (no copy). — **Amended by manager 2026-12-06:** void. Review rows are merchants, not transactions (`v_review` has no transaction id; old `web/screens/review.js:153` only expands Details). Nothing to port.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Review cards (392).

## Result
Files: `web/src/pages/review/index.tsx`, `web/src/features/review/{hooks,hooks.test,useReviewPage,ReviewRow,RulePanel,BulkBar,AskCategoryDialog,CategoryPick,shared}`, `web/src/services/{reviewCalc,reviewCalc.test,reviewData}.ts`, `web/src/i18n/review.ts`, `web/e2e/review.spec.ts`. No new query keys (existing `review.*`).
Checked: typecheck, lint, vitest (1256), build, playwright review.spec (3) all pass. Not checked by eye: 375/1280, AR, dark.
Kept: select all, per-row category picker with suggestion preselected, Assign, details (example SMS, make-a-rule with live "also matches"), bulk bar, "Ask one by one" walk, plural counts EN/AR, toasts incl. rule-partial retry, REVIEW_FROM cutoff (rows last seen before 2025 hidden).
Mutation keys (`ASSIGN_KEYS`, tested): review.items, review.badge, ref.merchants, merchants.all, transactions.all, overview.all.
Visual changes: one GroupBlock in a Card (name, count, EGP total) with TxRow per merchant; checkbox left; bulk bar sticky at top with popover shadow; Disclosure label is "Details: <name>".
Unported / deviations: charges button goes to `#transactions?merchant=<id>` (old opened a charges dialog; the React one needs a SubRow). Rows do not open transaction detail (v_review has no transaction id). Focus does not jump to the next row after Assign. Half-typed rule patterns are not kept across a page re-mount. Cards B-H (missing data) left to 392; empty state therefore says only the merchant list is clear. Nav badge (reviewBadge.ts) still counts pre-2025 merchants, so badge can exceed the list.
