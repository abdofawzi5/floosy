# 444 — Web: Transactions page shows reviewed rows locked, mark/unmark in the detail dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 443
- **Can run in parallel with:** 445 (different files; both may add i18n strings: 444 only in the transactions i18n file)

## Goal
On the Transactions page a reviewed transaction is visibly reviewed and read-only, and the detail dialog is the one place to mark it reviewed or not reviewed, as in the approved design.

## Context (read only these)
- `docs/design/reviewed-flag/DESIGN.md`, `.claude/tasks/443-*.md` Result
- web/src/features/transactions/TransactionDetail.tsx, TxDetailTags.tsx, TransactionList.tsx, rowView.ts, detailHooks.ts, TransactionForm.tsx / useTransactionForm.ts (manual edit/delete)
- web/src/i18n/ (transactions strings)

## Acceptance criteria
- [ ] Detail dialog: "Mark reviewed" / "Mark not reviewed" control per design, using the 443 mutation hook; works for SMS, statement and `manual:<uuid>` rows.
- [ ] On a reviewed row every edit control in the dialog is disabled (category, note, tags, subscription link, worth-it, rate, SMS edits incl. hide/reset, manual edit and delete) and one short explanation is shown; after "Mark not reviewed" they are enabled again without reopening the dialog.
- [ ] List shows the reviewed marker per design, through the shared row component (no local copy).
- [ ] Only shared components are used; any missing option was added in 443, not forked here. No hard-coded text: EN + AR strings.
- [ ] Unit tests for the disabled state and the toggle (AAA, one expect, no waits).
- [ ] typecheck, lint, test pass (6 known failures excepted).
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Review page (445). Other screens beyond the error message 443 already wired.

## Result
Files: features/transactions/TransactionDetail.tsx (Mark reviewed/not reviewed, lock Notice, all controls disabled when locked, dirty hint, isReviewedLock skips local error), TxDetailTags.tsx (`disabled`), TransactionList.tsx + rowView.ts (Reviewed chip, label), i18n/txDetail.ts + i18n/transactions.ts (EN+AR), new TransactionDetail.test.tsx (7 tests).
Checks: typecheck, lint ok; test: only failures are 2 in review/UnreviewedSection.test.tsx (task 445, in progress).
