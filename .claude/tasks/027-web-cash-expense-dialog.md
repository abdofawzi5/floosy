# 027 — Web: add, edit and delete a cash expense

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (unverified live)
- **Depends on:** 026
- **Can run in parallel with:** 028, 031, 033, 034, 035

## Goal
The global "Add cash expense" dialog, plus edit and delete of manual rows, writing only the columns 004 grants.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Cash rules
- `docs/design/dashboard/prototype.html` (cash dialog and delete dialog)
- Task 015 → Design (columns, policies)
- `web/ui.js`, `web/data.js`, `web/format.js`, `web/api.js`

## Behaviour
- `open({id})`: no id = add, id = edit (prefilled from `transactions`). Fields: amount (EGP, > 0, 2 decimals), date (not after Cairo today), where/what (required, max 120), category (required, `pickable(userCategories(), current)` with the preview chip), note (optional).
- Add: `insert({source:'manual', bank:'cash', kind:'cash_expense', currency:'EGP', occurred_at: cairoNoon(date), amount, description, category_override, note})`. Edit: `update({occurred_at, amount, description, category_override, note}).eq('id', id)`.
- Delete (from edit): confirm dialog "Delete this cash expense?" with the plain explanation and the red button; `delete().eq('id', id)`.
- Inline validation: `aria-invalid`, error text with icon, focus on the first bad field. After a save or delete: close, toast ("Added. Cash expense EGP 75.50."), `dataChanged()`.

## Acceptance criteria
- [ ] Add, edit and delete work against the live DB and the row shows with the "Manual" chip in `v_transactions` (record pass only, no amounts from real data).
- [ ] Future date, zero or negative amount, blank where/what and no category are each blocked in the UI with focus on the field.
- [ ] A Supabase error is shown in the dialog and nothing is closed.
- [ ] EN/AR, light/dark, 375 (bottom sheet) and 1280 (modal); Esc closes and focus returns to the opener.
- [ ] Only `web/dialogs/cash-expense.js` changed.

## Out of scope
- Tags in this dialog (tags are set in the transaction detail, 032). Other currencies.

## Result
- **Files:** `web/dialogs/cash-expense.js` only (no CSS added; existing .field/.input/.err/.pv/.dlg-* classes suffice).
- **Built:** `open({id})` add/edit in shared `#dlg`; fields amount/date/where/category (pickable expense+installment, preview chip)/note; inline validation with `aria-invalid`, icon error, focus first bad field; insert/update/delete with `.select('id')` so a 0-row result (RLS) counts as failure; Supabase error shown in dialog, dialog stays open; success: close, toast, `floosy:data-changed`. Delete confirm swaps dialog content (Cancel returns to edit).
- **Criteria:** code-complete for all 5. `node --check` passes. NOT verified: live add/edit/delete against DB, "Manual" chip in `v_transactions`, 375/1280, EN/AR, light/dark, Esc/focus return (no browser or live API run).
- **Notes:** edit of a non-manual id shows an error banner. Edit keeps a current category visible even if disabled (pickable keepId) or outside the expense list. Language switch while open is not re-rendered.
- **Shared changes wanted:** none.

## Note from 015 (2026-11-28)
The category picker in the cash form must offer only expense and installment categories. A cash expense filed under a cash, transfer or income category drops out of spending.
