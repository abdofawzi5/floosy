# 087 — Web: generalise the cash-expense dialog into one manual-transaction dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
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
<!-- Filled by the agent when done. -->
