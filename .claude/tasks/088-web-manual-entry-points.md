# 088 — Web: rename the dialog and point every "Add" at it

- **Role:** executor
- **Complexity:** simple   → model: haiku (file rename, import paths, two labels)
- **Status:** done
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
Renamed web/dialogs/cash-expense.js to manual-transaction.js (git mv); updated imports in app.js, overview.js, transactions.js, transaction-detail.js. Labels now "Add transaction"/"إضافة معاملة" (sidebar, fab, Overview button and empty body, Transactions empty-state button and body). Extra (manager): transaction-detail.js now uses shared confirmDelete and tagToggles (local confirm and toggle markup removed). Checks: node --check on all changed files; grep cash-expense in web/ is empty. Needs human click-through: detail Edit/Delete, tag toggles, add buttons. Note: Transactions has only the empty-state Add button, no toolbar Add (design lists one); not added, out of scope.

### Fix after 090
- format.js money() prints any 3-letter code as itself (EGP/USD unchanged); manual-transaction.js uses money(), amountText removed; detail deleted toast uses row.currency.
- Save stays disabled until tag write ends; tag delete uses .select('tag_id') and 0 rows = failure; USD typed under Other gets the USD rate path; friendly tr('fail') banner (raw error to console.error).
- Transactions list shows original amount for any foreign currency (chip.usd got optional currency arg in ui.js); toolbar Add button beside title (secondary, tr('add')).
- Checked: node --check on changed files, web/*.check.mjs pass, money() EGP/USD/EUR/null in en+ar. Not clicked in a browser.
