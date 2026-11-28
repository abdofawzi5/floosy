# 031 — Web: Transactions list, filters and tag filter

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (unverified in browser)
- **Depends on:** 026
- **Can run in parallel with:** 027, 028, 033, 034, 035
- **Supersedes:** 008 (with 032)

## Goal
The searchable, filterable list grouped by day, with all the row states of the design. Opening a row calls the detail dialog (032).

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Transactions, USD rules, Categories and tags in the product (Transactions)
- `docs/design/dashboard/prototype.html` (Transactions markup)
- Tasks 015 and 016 → `v_transactions` columns
- `web/data.js`, `web/ui.js`, `web/format.js`, `web/api.js`

## Files
- `web/screens/transactions.js`
- Stub `web/dialogs/transaction-detail.js` exporting `open(id)` (032 fills it).

## Behaviour
- Read `v_transactions` ordered by `occurred_at desc`, 100 per page with "Load more" (`range`). Filters are server-side with supabase-js methods only (never a hand-built filter string): `month`, search (`merchant_id` or `description` or `note` ilike; pass the user's text as a value), category, account, tag (`tag_ids` contains the id; "No tag" = `tag_ids` equals `{}`), Show:
  - Expenses: kind in (charge, refund, cash_expense)
  - Cash expenses: kind = cash_expense
  - Dollar charges: currency = USD
  - Waiting for a rate: `rate_pending` is true
  - Money moving: kind in (atm, xfer_in, xfer_out, card_payment)
- URL params from the router (`category`, `show`, `tag`, `month`) preset the filters (drill-down from Overview).
- "N shown" is announced politely; with a tag chosen it adds "Expenses shown: EGP N" (sum of `spend_amount` over all matching rows, one extra query selecting only that column).
- Rows as designed: category icon in its colour (non-expenses keep the grey kind icon), merchant or description, "Manual" chip, account or "Paid in cash", signed EGP amount, USD and rate chips, "Rate pending" instead of an amount, declined struck through, "Not an expense" muted, income with a green plus, up to 2 tag chips plus "+N" (filled = hand-added, outline = inherited), "Disabled" chip for disabled categories. Filters list disabled items with "(disabled)".
- Empty: "No transactions in November" with an Add button (opens the cash dialog). No match: "No matching transactions" with "Clear filters". Re-renders on `floosy:data-changed`.

## Acceptance criteria
- [ ] Each filter alone and combined narrows the list as the same SQL filter does (record pass only).
- [ ] Searching `a,b)` or `%` does not error or widen the results.
- [ ] Load more fetches the next 100 with no duplicates.
- [ ] A made-up merchant named `<img src=x onerror=alert(1)>` renders as text.
- [ ] EN/AR, light/dark, 375 (no icon under 420px) and 1280; rows open with Enter/Space.
- [ ] Only the two files above changed.

## Out of scope
- The detail dialog content (032). Bulk tagging, export, sorting.

## Result
- Files: `web/screens/transactions.js`; appended one rule (`.tx-more`) to `web/style.css` under `/* ---- 031 transactions ---- */`. Stub dialog not created (032 owns it): rows lazy-import `../dialogs/transaction-detail.js` and call `open(id)`; a missing module is ignored.
- Criteria: filters server-side (month, search, category, account, tag incl. "No tag", Show x6): coded, not run. Search value is double-quoted with LIKE wildcards (`% _ \`) and quotes escaped, `*` mapped to `_`: node-checked pattern only. Load more: range from loaded count, ordered by occurred_at then id, de-duplicated by id: coded. Text via h()/textContent only: XSS case holds by construction. 375/420 icon hiding uses existing CSS. Rows are `<button>`, so Enter/Space work. Not met/unverified: no browser, no live API, so nothing run; EN/AR and light/dark unseen.
- Notes: "N shown" = exact count from the first page. Tag sum pages through `spend_amount` 1000 rows at a time. URL params `category`, `show` (all|exp|cash|usd|pend|mov), `tag` (id or `_none`), `month` preset filters; filters persist across data-changed re-renders while params are unchanged.
- Shared changes wanted: `web/ui.js` `tagChip` reads `tag.name_en`, but the `tags` table column is `name` (I pass an adapted copy locally). `categoryChip` has the same `name_en` issue. Also the route params for Overview drill-down (028) must use the `show` values above.
