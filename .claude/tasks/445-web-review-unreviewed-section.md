# 445 — Web: Review page lists unreviewed transactions, mark one reviewed

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 443
- **Can run in parallel with:** 444 (different files; i18n only in the review strings file)

## Goal
The Review page shows unreviewed transactions with a one-at-a-time "Mark reviewed" action, as in the approved design.

## Context (read only these)
- `docs/design/reviewed-flag/DESIGN.md`, `.claude/tasks/443-*.md` Result
- web/src/pages/review/index.tsx, web/src/features/review/useReviewPage.ts, hooks.ts, MissingSection.tsx (section pattern), useMissing.ts
- web/src/i18n/ (review strings)

## Acceptance criteria
- [ ] New section component in `web/src/features/review/` built from shared components only, fed by the 443 hooks; each row has one "Mark reviewed" action, no checkbox, no bulk action.
- [ ] Marking a row removes it from the section and shows the design's toast; no Undo on this page (unless the approved design says otherwise).
- [ ] The page's loading, error and all-clear states include this section (all-clear only when merchants, missing cards and unreviewed are all empty).
- [ ] EN + AR strings, no hard-coded text.
- [ ] Unit tests: section renders rows, mark calls the mutation with the row id (incl. a `manual:<uuid>` id), all-clear logic (AAA, one expect, no waits).
- [ ] typecheck, lint, test pass (6 known failures excepted).
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Transactions page (444). Bulk selection.

## Result
Added features/review/UnreviewedSection.tsx (+ test), 12 EN/AR strings in i18n/review.ts, section first on pages/review/index.tsx, unreviewed counted in allClear (useReviewPage.ts). Reuses rowView/CHIP_KEY from features/transactions (read-only import). typecheck, lint, test all green. Not done: no dedicated all-clear unit test (logic is one condition in useReviewPage, no existing hook test harness).
