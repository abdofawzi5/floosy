# web-txn-category-auto-label — Show the effective category in the "Automatic" option

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
In the transaction dialog, the Category dropdown's empty option says only "Automatic", so the user can't see which category the row gets (the list shows e.g. "Fuel"). Label it "Automatic (Fuel)", like the Subscription dropdown's "Automatic (None)".

## Context (read only these)
- `web/dialogs/transaction-detail.js` lines 17–40 (T strings) and 81–88 (category combobox).
- `web/data.js`: `category(id)` returns `{ name, name_ar, … }`.
- `v_transactions.category_id` is the effective category: `coalesce(category_override, …, merchant category, 'uncategorised')` (migration 030).

## Acceptance criteria
- [ ] When `row.category_override` is null, the empty option reads `Automatic ({name})` in English and `تلقائي ({name_ar or name})` in Arabic, where name comes from `category(row.category_id)`.
- [ ] When `row.category_override` is set (effective category is the override, not the automatic one), the empty option stays plain `Automatic` / `تلقائي`.
- [ ] If `category(row.category_id)` is not found, the option falls back to plain `Automatic`.
- [ ] Add the new string as a T key (`cat_auto: 'Automatic ({v})'` / `'تلقائي ({v})'`), used through `tr()` like `sub_auto`. Keep `auto` for the fallback.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Any other dialog, the list row, the view, the Subscription dropdown.

## Result
- Files changed: `web/dialogs/transaction-detail.js` only. Added T keys `cat_auto` (en `Automatic ({v})`, ar `تلقائي ({v})`). In the category combobox, the empty option uses `cat_auto` with `category(row.category_id)` name (ar: `name_ar` else `name`) when `row.category_override` is null and the category is found; otherwise plain `auto`. `auto` kept as fallback.
- Checked: `node --check` passes; `node --test web/tests/` → 314 pass, 0 fail. Not checked in a browser.
- Not done (out of scope): no UI screenshot verification; no new test added (the change is a one-line label ternary inside a dialog with no existing unit test seam).
- Note: `graphify update .` run after the edit (graph refresh only).
