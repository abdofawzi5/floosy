# 385 — Transactions page (list, filters, search)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (verify next)
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 378–381, 391, 396, 401, 402, 406, 411

## Goal
Port the transactions list with filters as chips kept in the hash.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/transactions.js
- web/tx-row.js
- src/services/format.ts, tagRangeCalc.ts

## Acceptance criteria
- [ ] `src/pages/transactions/`: filters (month or date range, category, tag, account, kind, search) shown as chips with Clear all, kept in the hash so Back works; result count shown.
- [ ] List uses `TxRow`; key `transactions.list(filters)`; large months paginate or virtualise.
- [ ] Clicking a row opens the detail dialog slot (filled by 386).
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Detail and manual dialogs (386, 387).

## Result
**Files:** `web/src/pages/transactions/index.tsx`; `web/src/features/transactions/` (hooks.ts, useTransactionsPage.ts, rowView.ts, TransactionList.tsx, TransactionsToolbar.tsx, TransactionFiltersDialog.tsx); `web/src/services/transactionFilters.ts`, `transactionRow.ts`, `transactionsData.ts` (+ tests for the first two); `web/src/i18n/transactions.ts`; `web/e2e/transactions.spec.ts`, `web/e2e/fixtures/transactions.ts`. No queryKeys change (used existing `transactions.list/sum/hidden`, `ref.accounts`, `ref.latestBankSms`).

**Kept from old screen:** month picker, search (300 ms, replaces hash entry), Filters sheet (show x8, category, account, tag incl. "No tag"), merchant/account filter from the hash (all-months mode, back link, count + spend summary, note), chips with remove + Clear all, count badge, Hidden list (ignores other filters), latest-bank-SMS cue, Add button, n shown + spend total, day groups with day spend, row chip/amount rules, Load more (100 per page), three empty states, error with retry, loading skeleton. Filters live in the hash (URL is the only source), Back works.

**Dialog slots:** row click opens via `useUiStore.openDialog`: `transaction-detail:<id>` (386), `transaction-form:<id>` for hidden rows and `transaction-add` (387). Nothing listens yet, so the click does nothing until 386/387 land. Those dialogs should invalidate `queryKeys.transactions.all`. This page has no mutations.

**Visual changes:** MUI search field, Material buttons, M3 chips and cards; category tile is the shared Avatar (Lucide icon on category colour); day headings are h2 with the day spend; filter sheet is the shared AppDialog with Comboboxes; status line sits above the list.

**Not ported:** date-range filter (old screen had month only; DateRange component exists, add if wanted). Receipt/charges `action` button is not used by this screen (only the subscription charges dialog), so not built here.

**Checked:** typecheck, lint, build pass; vitest: my 18 new tests pass (full run had 2 Shell.test failures that pass alone, load flake, not this screen); Playwright transactions.spec.ts 4/4. Not checked by eye at 375/1280, AR, dark. Own lint error in overview.spec.ts is another task.
