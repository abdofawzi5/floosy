# 078 — Web: Subscriptions with names, logos, edit dialog and grouped transactions

- **Role:** executor
- **Complexity:** normal   → model: sonnet (screen from an approved design)
- **Status:** done (needs human click-through)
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
Done 2026-11-29.
- Files: web/screens/subscriptions.js (one `line()` row component used by every section, edit dialog via openDialog, lazy group panel, "All subscriptions" section A-Z by shown name, per manager decision); new web/screens/sub-group-calc.js (`groupStats`) + sub-group-calc.check.mjs; web/ui.js (appended `logoIcon`, `disclosure` at the end; no existing disclosure helper was found); web/style.css (appended under `/* ---- 078 ----*/`).
- Checks: `node --check` on subscriptions.js and ui.js; `node web/screens/sub-group-calc.check.mjs` passes (refund, two currencies, declined ignored, input order).
- Choices: merchants query also selects `category_id` (for the fallback icon). Expanded merchants kept in a module Set so the re-render after `dataChanged()` (app.js re-routes) reopens and reloads the group, which covers "reload after detail change". Same subscription in several sections shares open state.
- Needs human click-through (no browser): logo img and onerror fallback, edit dialog errors and save against live DB, expand/keyboard, RTL chevron, 375/1280, dark mode.
- Noticed, not fixed: stateError has no way to hide the default body text (I pass body ' ').

### Fix after 080
- sync.py: logo loop has 60 s budget (LOGO_BUDGET); unknown flags incl. --help print usage, exit 2 before any sync (test in test_logos.py). subscriptions.js: name check = code-point length <=80 + no control chars (matches migration 010).
