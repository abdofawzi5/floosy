# 087 — Web: generalise the cash-expense dialog into one manual-transaction dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (needs human click-through)
- **Depends on:** 082 (approved), 083 (contract: columns and rules), 066 (owns cash-expense.js until done), 032 (tag toggle chips in the detail dialog; reuse them)
- **Can run in parallel with:** 084, 085, 086, 093, 094

## Goal
Extend `web/dialogs/cash-expense.js` (keep the file name; 088 renames it) to add, edit and delete any approved manual kind, per the 082 design, with an optional merchant and optional tags. Same `open({ id })` contract, so 032's Edit keeps working.

## Context (read only these)
- web/dialogs/cash-expense.js, web/data.js (`load`, `accounts`, `pickable`, `userCategories`, `defaultCurrency`, `merchantName`), web/combobox.js, web/ui.js (`openDialog`, `dataChanged`, `toast`, `tagChip`)
- The transaction detail dialog from 032 (how tag toggle chips insert/delete `transaction_tags`)
- docs/design/manual-transactions/DESIGN.md
- supabase/migrations/011_manual_transactions.sql (rules the DB enforces)
- Shared rules: no innerHTML, no inline style=, build with h()/ico() (CSP). EN/AR + RTL, light/dark, targets >= 44px, 375 and 1280.

## Acceptance criteria
- [ ] Kind picker with the approved kinds; cash expense is the default when opened with no args (old behaviour preserved).
- [ ] Account picker: accounts from data.js plus "Cash"; cash/cash_expense pairing as designed.
- [ ] Category required for spending kinds (spending categories only); optional for flow kinds (empty sends `category_override: null`).
- [ ] Merchant: optional combobox over existing merchants (label via `merchantName()`); empty sends `merchant_id: null`; no merchant is created.
- [ ] Tags: optional toggle chips, the same component and insert path as the detail dialog (shared, not copied; if 032's code is local, move it to ui.js and use it from both, named in Result). Tags are written to `transaction_tags` after the insert returns the new id; on edit, toggles work as in the detail. If the row saves but a tag fails, the banner says so and the row is kept.
- [ ] Currency EGP or a foreign code for every kind (cash expense included); optional rate with live EGP preview; payload sends `fx_rate` + `fx_source: 'manual'` or neither. Pending text follows the design: USD "filled by the sync", other codes "pending until you type a rate".
- [ ] Insert payload never sends `id` or `fx_source: 'api'`; `source: 'manual'`. Bank follows 083 (sent from the account or set by the DB).
- [ ] Edit loads a manual row of any kind and saves only changed columns; non-manual id shows the existing "gone" error. Delete confirm unchanged.
- [ ] DB errors shown in the dialog banner, not swallowed; no future date selectable.
- [ ] Only components that already exist (combobox, dialog, segmented, tag chips); any missing option added to that component, not forked.
- [ ] Only web/dialogs/cash-expense.js changed (plus a component option or the shared tag-toggle move if needed, named in Result).

## Out of scope
- Renaming the file and entry points (088). Duplicate detection (dropped 2026-11-29).

## Result
Files: `web/dialogs/cash-expense.js` (rewritten, same `open({ id })`), NEW `web/dialogs/confirm-delete.js`, `web/ui.js` (appended `tagToggles`), `web/style.css` (`/* ---- 087 ---- */ .field[hidden]`).
- **Shared delete confirm:** `confirmDelete(id, { L: {title,body,yes,cancel,close,fail,done}, detail, back })` exported from `web/dialogs/confirm-delete.js`. 088 should switch `transaction-detail.js` to it.
- **Shared tag chips:** `tagToggles(tags, selectedIds, onChange(Set, tag), { label })` exported from `web/ui.js`. transaction-detail.js (032) still has its own local toggle code (writes at once, repaints); not touched (not my file). 088 can move it to `tagToggles`.
- Done per design: 8 kinds, cash/expense pairing with status line, account + Cash, EGP/USD/Other currency, rate chip/preview/notices, merchant combobox (null if none), category required for spending kinds / optional (null) for flow kinds, tags, edit saves changed columns only, delete via shared confirm, tag failure reopens as edit of the saved row with banner + "Save tags" (tags-only retry).
- Decisions: tags (add and edit) are written on Save as a diff, not on each click (design "Same flow for the Edit save"). Insert sends no `id`, no `bank` (trigger sets it), never `fx_source:'api'`. Category combobox is rebuilt when the kind changes (combobox.js has no setOptions; not edited).
- Checks: `node --check` on all 4 JS files; import names verified against exports. Not run: no browser, 011 not live.
- Human click-through needed: whole flow against DB with 011 applied (insert each kind, edit change kind/currency, delete, tag-fail path), 375/1280, RTL, light/dark, combobox-in-dialog popover.
- Note: `money()` only knows EGP/USD, so foreign totals in toast/confirm show `12.00 EUR` via local `amountText`.

### Fix after 090
- format.js money() prints any 3-letter code as itself (EGP/USD unchanged); manual-transaction.js uses money(), amountText removed; detail deleted toast uses row.currency.
- Save stays disabled until tag write ends; tag delete uses .select('tag_id') and 0 rows = failure; USD typed under Other gets the USD rate path; friendly tr('fail') banner (raw error to console.error).
- Transactions list shows original amount for any foreign currency (chip.usd got optional currency arg in ui.js); toolbar Add button beside title (secondary, tr('add')).
- Checked: node --check on changed files, web/*.check.mjs pass, money() EGP/USD/EUR/null in en+ar. Not clicked in a browser.
