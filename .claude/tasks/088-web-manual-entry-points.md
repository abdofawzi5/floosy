# 088 — Web: rename the dialog and point every "Add" at it

- **Role:** executor
- **Complexity:** simple   → model: haiku (file rename, import paths, two labels)
- **Status:** todo
- **Depends on:** 087, 065 and 079 (own transactions.js), 032 and 079 (own transaction-detail.js)
- **Can run in parallel with:** 093

## Goal
`git mv web/dialogs/cash-expense.js web/dialogs/manual-transaction.js` and update every importer and the "Add" labels to the 082 wording.

## Context (read only these)
- web/app.js (`openCash`), web/screens/overview.js (~L129, `add_cash`, empty-state text), web/screens/transactions.js (`openAdd`), web/dialogs/transaction-detail.js (Edit)
- docs/design/manual-transactions/DESIGN.md (labels)

## Acceptance criteria
- [ ] `grep -rn "cash-expense" web/` returns nothing.
- [ ] Sidebar Add, Overview empty-state button and Transactions add open the dialog; transaction detail Edit opens it with `{ id }`.
- [ ] Overview `add_cash` and `empty_b` text updated in EN and AR per design.
- [ ] Only these five files changed (rename counts as one).

## Out of scope
- Dialog behaviour (087).

## Result
<!-- Filled by the agent when done. -->
