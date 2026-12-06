# 389 — Review Transactions

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (review ran; majors fixed in 424 and follow-up fixes)
- **Depends on:** 388
- **Can run in parallel with:** 383, 394, 399, 404, 409, 415

## Goal
Review tasks 385–388.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/385-*.md to 388-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 385–388 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: no write to a column the owner has no grant for; frozen SMS fields never sent.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (reviewer, 2026-12-06)
Verdict: no critical. 1 major, 6 minor. Grants/frozen-field check passed.
Grant/frozen check: SMS update (txFormCalc.bankRecord, txDetailCalc.saveRecord) only sends kind, account_id, description, category_override, note, fx_rate, fx_source, subscription_link_*; never amount, date, currency, merchant_id, bank_values. Manual insert cols (source, bank, kind, currency, occurred_at, amount, description, category_override, note, account_id, merchant_id, fx_rate, fx_source) all granted (004, 011). hidden (020), worth_it (013), sub link (028) granted. Delete is DB-limited to manual rows. Invalidation lists named and tested; search text escaped for PostgREST.
Major
- web/src/services/txDetailData.ts:50-55 deleteTransaction deletes even when the backup read (`rec.error`) failed, so the row is lost with no Undo (detail dialog deletes with one tap, no confirm). Fix: throw before the delete if the row read failed.
Minor
- web/src/features/transactions/useTransactionsPage.ts:41-44 search timer closes over old `f`; a filter changed within 300 ms is overwritten when the timer fires. Fix: read latest filters through a ref.
- web/src/services/transactionsData.ts:16 `*` is mapped to `_` then escaped, so searching `*` matches a literal underscore, not `*`. Fix: drop `*` from the term or say so in the comment.
- web/src/features/transactions/hooks.ts:25 / useTransactionsPage.ts:76 a failed spend-total query shows no spend and no error (silently 0). Fix: hide the spend part when `spend.isError`.
- web/src/services/txFormCalc.ts:24 allows 8 decimals for rate, txDetailCalc.ts:9 only 6; amount has no upper bound (DB overflow gives the generic `fail`). Fix: one shared rate regex, cap amount length.
- Dialog ids defined three times: TransactionList.tsx:17 DIALOG, txFormCalc.ts ADD_ID/FORM_PREFIX, TransactionDetail.tsx:30,115 literals. Fix: one module.
- TransactionDetail.tsx:42 `as string[]` cast; the two `<dl>` blocks (TransactionDetail.tsx:155, TxFormFields.tsx:93) repeat the same key-value markup; extract a shared key-value list component (CLAUDE.md one component per element).

### Fixes (executor, 2026-12-06)
- Major: `txDetailData.deleteTransaction` throws before deleting if the backup or tag read failed. Detail dialog still deletes with no confirm (as the old dialog did), now always with a working Undo. Test: `txDetailData.test.ts`.
- Search timer reads latest filters via a ref (`useTransactionsPage.ts`). `*` is dropped from the search term, `\ % _ " ` escaped (`likePattern`, tested).
- Failed spend total shows "Expenses could not load" (`spendError`), never 0.
- One rate rule: 8 decimals (old form, numeric(18,8)); amount capped at 12 integer digits (numeric(14,2)). Tests updated/added.
- Dialog ids in one module `services/txDialogIds.ts`; `as string[]` cast removed; shared `components/KeyValueList.tsx` replaces both `<dl>` blocks.
- Left: `tsc` error in `features/review/ReviewRow.tsx(77)` (missing `busy`) is another agent's file. Lint, unit tests (1435) and `e2e/transaction*` (24) pass.
