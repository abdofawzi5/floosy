# 082 — Design: add any transaction by hand

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 063 (approved dropdown look: kind, account, category, merchant and currency pickers use web/combobox.js)
- **Can run in parallel with:** 092 (different design folder), any build task

## Goal
Design one shared "Add transaction" dialog that replaces the cash-expense dialog (cash expense becomes one kind of it). **The user approves before 083 and 087 start.**

User decisions 2026-11-29 (fixed, not open questions):
- No duplicate warning. The owner only adds spending that never arrives by SMS (cash and similar). No duplicate view, no "keep both", no Review section, no Transactions marker.
- A hand-added USD row gets the online rate from the Mac sync. Any other foreign currency is never auto-rated: it stays "rate pending" until the owner types a rate.
- A cash expense may be in a foreign currency (cash spent abroad).
- Category is required for spending kinds; optional for flow kinds. Merchant and tags are optional.

## Context (read only these)
- web/dialogs/cash-expense.js (current fields, validation, delete confirm)
- supabase/migrations/004_cash_usd.sql (manual constraints, policies, transactions_guard, v_transactions)
- web/ui.js `tagChip()` / `chipEl()` and task 032 (tag toggle chips in the detail dialog)
- docs/design/dashboard/ (existing look), approved 063 dropdown design, 047 rate-source wording
- CLAUDE.md → "One component per UI element" (no new dialog; extend the shared one)

## Proposal to confirm or change (planner's default)
- Kinds offered: Expense (`charge`), Refund (`refund`), Cash expense (`cash_expense`), Salary (`salary`), Transfer in (`xfer_in`), Transfer out (`xfer_out`), ATM withdrawal (`atm`), Card repayment (`card_payment`). `declined` is not offered.
- Account: one of `accounts` (label from bank + type + id) or "Cash". Cash only goes with Cash expense, and Cash expense only with Cash (the dialog switches one when the other changes).
- Category: required for Expense, Refund and Cash expense (spending categories only). Optional for flow kinds: empty means the kind's default category, as SMS rows do; any category may be picked.
- Merchant: optional combobox over existing `merchants` (shown with `merchantName()`); no new merchants are created here. Empty means the description is the title. The row's own category still wins over the merchant's (category_override is always set on spending kinds).
- Tags: optional, the same toggle chips as the transaction detail (shared tag chip component), saved right after the row is inserted.
- Currency: EGP or a foreign 3-letter code, for every kind including Cash expense. Foreign shows "EGP per 1 <code>" with a live EGP preview. USD left empty means "rate pending, the Mac sync fills the online rate for that day". Any other code left empty means "rate pending until you type one" (never filled automatically). A typed rate is "By hand" and never overwritten.
- Description required (where / what), note optional, date not in the future (Cairo).

## Acceptance criteria
- [ ] `docs/design/manual-transactions/DESIGN.md`: field list per kind, show/hide rules, validation messages (EN + AR), the cash/account pairing, the merchant picker (optional; how the title reads when set), the tags row and what happens if saving a tag fails after the row is saved, the rate states (EGP; foreign with rate; USD pending, filled by sync; other foreign pending until typed, with its wording), edit and delete flow.
- [ ] Clickable prototype in the same folder: add (each kind), merchant set and empty, tags, edit, delete confirm, USD pending, non-USD pending. EN/AR + RTL, light/dark, 375 and 1280.
- [ ] Every control is an existing shared component (dialog in ui.js, combobox, segmented, tag chips); any missing option is named as an option to add, not a new component.
- [ ] Entry points named: sidebar "Add" button (app.js `openCash`), Overview empty-state button, Transactions add button. Their new labels in EN + AR.
- [ ] Only made-up merchants, amounts and account ids.
- [ ] Open questions for the user listed at the top; Status set to "awaiting user approval".

## Out of scope
- Code in web/ or supabase/. Any duplicate detection (dropped, user decision 2026-11-29).

## Result
Done. `docs/design/manual-transactions/DESIGN.md` + `prototype.html` (reuses `../dashboard/prototype.css`, dashboard files untouched). Covers: field list and show/hide per type, cash/account pairing with status lines, validation EN+AR, optional merchant and title, tags and tag-failure flow, rate states (EGP, foreign with rate, USD pending filled by sync, other pending until typed), edit and delete, entry-point labels EN+AR, shared components with the options to add.
Checked headless Chrome 1280 dark: no console errors; add, errors (AR/RTL), EUR with rate, merchant picker open reviewed. Needs a human click-through: 375 width and the combobox sheet inside the dialog, light theme, keyboard paths, delete/tag-failed screens visually. Five open questions at the top of DESIGN.md were answered with the planner defaults.
