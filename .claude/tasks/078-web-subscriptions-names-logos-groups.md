# 078 — Web: Subscriptions with names, logos, edit dialog and grouped transactions

- **Role:** executor
- **Complexity:** normal   → model: sonnet (screen from an approved design)
- **Status:** todo
- **Depends on:** 071 (user-approved), 076 (columns live), 077, 032 (transaction detail dialog), 064 (last in-flight task appending to web/style.css)
- **Can run in parallel with:** 079 (different files), 075

## Goal
Build the approved 071 design in `web/screens/subscriptions.js`: logo or fallback icon, display name, an edit dialog for name and app domain, and an expandable list of each subscription's transactions with total paid and price changes.

## Context (read only these)
- docs/design/subscriptions/DESIGN.md and prototype.html (approved in 071)
- web/screens/subscriptions.js, web/ui.js (`openDialog`, states, chips), web/data.js (`merchantName`, `category`), web/dom.js
- web/dialogs/transaction-detail.js (its exported open function, from 032)
- supabase/migrations/010_merchant_names_logos.sql (columns and checks)

## Acceptance criteria
- [ ] Rows show `merchantName(r.merchant_id)` (not `r.id`) with the raw id as secondary text when different, `dir="ltr"` on ids/domains, all via `textContent`.
- [ ] Logos: one query `merchants.select('id, app_domain, logo_data').in('id', merchantIds)`. `<img alt="">` built with `h()`, `src` set only when the value matches `^data:image/(png|x-icon|gif|jpeg|webp);base64,` (defence in depth; never SVG, never a URL). Otherwise the merchant's category icon via the shared renderer. No CSP change in web/index.html.
- [ ] Edit dialog through `openDialog` (no second dialog implementation): name (maxlength 80, trimmed, empty saves null) and domain (trimmed, lowercased, same pattern as 010, empty saves null) with inline errors; Save sends `update({display_name, app_domain})` on `merchants` for that id; DB errors shown in the dialog; success calls `dataChanged()` and re-renders; hint "logo appears after the next Mac sync".
- [ ] Expand (disclosure button, `aria-expanded`, keyboard) lazy-loads `v_transactions` `eq('merchant_id', id)` newest first; loading/empty/error states from ui.js.
- [ ] Pure exported function (like `split()`) computes, from those rows: total paid per currency (charges minus refunds, currencies never added) and the price history (chronological charge amounts where the amount differs from the previous charge, with date). Assert-based or 037-style test with made-up rows, including a refund and two currencies.
- [ ] A transaction row opens the 032 detail dialog; after a change there the group reloads.
- [ ] Every section (attention, increases, renewals) uses the same row component; no duplicated row markup.
- [ ] EN/AR + RTL, light/dark, 375 and 1280, targets >= 44px; no innerHTML, no inline `style=`. CSS appended to web/style.css only.

## Out of scope
- web/screens/transactions.js, review.js, transaction-detail.js (079). The Mac sync (075). A merchant filter on Transactions (not needed: the group lists them).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
