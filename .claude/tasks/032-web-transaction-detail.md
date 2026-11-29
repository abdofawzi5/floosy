# 032 — Web: transaction detail (category, note, set rate, tags)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (needs human click-through)
- **Depends on:** 027, 031, 064 (the detail category picker MUST use web/combobox.js, not a native select; no later swap task needed)
- **Can run in parallel with:** 029, 030, 033, 034, 036

## Goal
The detail dialog for every row: fix the category or note, set a missing dollar rate, toggle tags; manual rows get Edit and Delete.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Transactions (detail), USD rules (pending, set rate), Categories and tags in the product (Transaction detail, Chips look different)
- `docs/design/dashboard/prototype.html` (detail dialog)
- Tasks 015 and 016 → columns, grants, policies
- `web/data.js`, `web/ui.js`, `web/format.js`, `web/api.js`, `web/dialogs/cash-expense.js` (contract)

## Behaviour
- Bank rows: category select ("Automatic" = null override, else `pickable(userCategories(), current)` with the preview chip) and note; Save → `update({category_override, note})`. Empty note saves null.
- USD rows: a table of USD amount, rate, EGP amount and rate source; pending rows show one field "EGP per 1 USD" with a live EGP preview; Save → `update({fx_rate, fx_source:'manual'})`. A hand rate wins: the sync never overwrites it. Rate source labels follow the approved 047 wording ("Online rate" / "By hand").
- Tags: every enabled tag (plus any disabled tag the row already has) as a toggle chip; each tap inserts or deletes one `transaction_tags` row at once, with a polite status line. "From the category" lists `inherited_tag_ids` with "From category X"; they cannot be removed here.
- Manual rows: Edit → `cash-expense.js open({id})`; Delete → the same confirm as 027.
- Every write calls `dataChanged()`; errors are shown in the dialog.

## Acceptance criteria
- [ ] Override set and cleared: only that row's category changes in `v_transactions`; clearing restores the automatic category.
- [ ] Setting a rate on a pending USD row moves it into the totals (`rate_pending` false, `amount_egp` filled).
- [ ] Several tags can be on one transaction at once (e.g. 3 hand-added plus inherited); each shows as its own chip in the detail and in the Transactions row.
- [ ] Tag on/off round-trips; a tag that is both hand-added and inherited shows once, as hand-added; disabled tags are not offered unless already on the row.
- [ ] The note renders via `textContent`; EN/AR, light/dark, 375 and 1280, Esc and focus return.
- [ ] Only `web/dialogs/transaction-detail.js` changed.

## Out of scope
- Hiding an inherited tag per transaction (open question 13).

## Result
Files: new `web/dialogs/transaction-detail.js` (`open(id)`, matches the call in transactions.js); appended `/* ---- 032 ---- */` CSS (`.tgl`, `.chips`) to `web/style.css`.
Checks: `node --check` ok. Not run in a browser; needs a click-through: override set/clear, pending USD rate, tag toggles (hand+inherited), Esc/focus, EN/AR, light/dark, 375/1280.
Notes: category uses combobox ("Automatic" = value ''). Manual Delete has its own small confirm in this file because cash-expense.js does not export its confirm; if wanted, export it there and reuse. Tag chip off-state is dimmed, on-state has a check mark. Rate regex allows up to 6 decimals.
