# 004 — Dashboard design + clickable prototype (login + 4 screens)

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** superseded by 013 (2026-11-28; brand changed, full redesign)
- **Depends on:** none
- **Can run in parallel with:** 001, 002, 003

## Goal
One clickable static prototype for the whole MVP, with made-up data, that the user approves before any build task starts.

## Context (read only these)
- `docs/ARCHITECTURE.md` → Data model, views
- `supabase/migrations/001_schema.sql` (view columns only: `v_review`, `v_monthly_summary`, `v_monthly_totals`, `v_transactions`, `subscriptions`, `categories`)
- This task's screen list below

## Screens
1. Login: email field, "Send magic link" button, "check your email" sent state, error state.
2. Review inbox (`v_review`): merchant, tx count, total EGP, last seen, example SMS; category picker per row; "make rule" (editable pattern prefilled with merchant id); multi-select + bulk assign; empty state.
3. Monthly overview: month picker; per category spent vs `monthly_budget_egp` (bar, over-budget state, no-budget state); income (salary only) / expense / net vs last month, plus incoming transfers as a separate line; month-end forecast; cash, transfers and card repayments not counted as expense.
4. Transactions: filters month, account, category, merchant search, kind; row edit of category override and note.
5. Subscriptions: monthly cost total (per currency), renewals in next 7 / 30 days, price increases (`amount > previous_price`), stopped/failing (`status` = `Probably stopped` / `Failing (declined)`).

## Acceptance criteria
- [ ] `docs/design/dashboard/README.md`: layout, navigation, colours/type tokens, states (loading, empty, error) per screen, and how each screen maps to a view/table.
- [ ] `docs/design/dashboard/prototype.html` (+ optional `prototype.css`): opens from disk with no build and no network; all 5 screens reachable by clicking; mobile width (375px) and desktop both usable.
- [ ] CSS written so the build can copy it as `web/style.css` (plain CSS, no framework).
- [ ] Only made-up data (e.g. `TEST SHOP 1`, `EGP 120.00`); no real SMS, amounts or card numbers.
- [ ] Accessible: labels on inputs, keyboard reachable, contrast AA.
- [ ] User approval recorded in Result (date + "approved"). Build tasks 005+ stay blocked until then.

## Out of scope
- Charts libraries, dark mode, settings, editing budgets or categories.

## Result
Prototype + design done 2026-11-28 in `docs/design/dashboard/` (DESIGN.md, README.md, prototype.html, prototype.css). Login magic link (form/sent/error), review, overview (salary-only income, transfers-in separate), transactions, subscriptions; state switcher for loading/empty/error. Made-up data only. **Approval: PENDING** — record date + "approved" here; 005+ stay blocked until then.
