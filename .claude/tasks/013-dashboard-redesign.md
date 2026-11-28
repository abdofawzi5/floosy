# 013 — Dashboard full redesign (new brand, EN/AR, light/dark)

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by user 2026-11-28 (extended by 014, also approved)
- **Depends on:** 011, 012 (brand approved, tokens done)
- **Supersedes:** 004 (the old slate/blue design, never approved). Build tasks 005–010 must be re-planned against this design after approval.
- **Can run in parallel with:** nothing that touches `docs/design/dashboard/`

## Goal
Make one new clickable static prototype for the whole MVP dashboard, using the approved Floosy brand and made-up data. The user approves it before any build task starts.

## Decided with the user (2026-11-28)
- **Full redesign.** Rethink layout, navigation and screens from scratch; the old design is reference only, not a constraint.
- **Language:** EN/AR toggle in the UI. Arabic = full RTL layout (mirrored nav, icons that imply direction, number alignment). Use logical CSS properties (`margin-inline-start`, etc.). Amounts use Western digits in both languages (brand rule).
- **Theme:** light + dark, following `prefers-color-scheme`, plus a manual toggle (`data-theme`).
- **Cash:** an ATM withdrawal is **not** an expense (it moves money into the wallet). The user can **add a manual cash expense** (amount, date, merchant/description, category, note), and it counts as an expense. Design the add/edit/delete flow and show manual entries in the transaction list, marked as manual.
- **USD:** every USD transaction stores the USD amount, the EGP/USD rate used, and the EGP amount. USD spend **counts in expenses** (in EGP) on the overview and in the transaction list, showing both values (e.g. `USD 10.00 · EGP 495.00 @ 49.50`). Show where the rate came from, and when no rate is known yet (pending state).
- Still standing from the old design: net = salary − expenses (incoming transfers are not added); straight-line forecast; bulk assign sets categories only; a reviewed row disappears at once with no undo. The designer may propose changes to these but must flag them.

## Context (read only these)
- `docs/brand-guidelines.md` (voice, palette, type, logo rules; concept B "Faa" is the approved logo)
- `docs/design/brand/logo-concepts.html` (take the concept B SVG from here)
- `assets/design-tokens.css`: use these variables; do not hard-code hex
- `docs/design/dashboard/DESIGN.md` (old design: data views per screen and states; reuse the data mapping)
- `docs/ARCHITECTURE.md` → Data model only
- `supabase/migrations/` (column names only, to keep the made-up data realistic)

## Deliverables (replace the old files in `docs/design/dashboard/`)
1. `DESIGN.md`: users and flows, information architecture, layout and navigation for mobile (<900px) and desktop, every screen with its data source and states (loading, empty, error, populated), the EN/AR and theme behaviour, the cash and USD rules above, and a **"Data changes needed"** section listing the schema/view changes the new rules need (manual cash entries, USD rate + EGP columns, the rate source). Do not write migrations; just list them for the planner.
2. `prototype.html` + `prototype.css`: clickable and self-contained, made-up data only, with working EN/AR and light/dark toggles, the add-cash-expense flow, and USD rows.
3. `README.md`: a short summary plus the open questions for the user (at least: the exchange-rate source, e.g. CBE daily rate vs. the rate in the bank SMS vs. entered by hand).

## Acceptance criteria
- [ ] Only made-up data (e.g. `TEST SHOP 1`, `EGP 120.00`); no real SMS, amounts or card numbers.
- [ ] Every colour comes from `assets/design-tokens.css` variables; no stray hex in `prototype.css` apart from the token import.
- [ ] EN and AR both render every screen; AR is fully RTL and Arabic text joins correctly.
- [ ] Light and dark both meet WCAG AA text contrast. Focus rings are visible, touch targets ≥ 44px, and the main flows work with the keyboard.
- [ ] Screens work at 375px and 1280px wide.
- [ ] Cash withdrawals are not counted as expenses; manual cash expenses are; USD rows show USD, rate and EGP, and count in expenses.
- [ ] No production code or migration is changed.

## Result
Delivered `docs/design/dashboard/{DESIGN.md,prototype.html,prototype.css,README.md}`. NOT approved yet.
- Screens: Overview, Transactions, Review, Subscriptions, Login; dialogs for add/edit/delete cash expense, transaction detail (incl. Set rate). Mobile: top bar + 4-tab bottom bar + FAB; desktop: inline-start sidebar.
- Checked in headless Chrome at 375 and 1280, EN/AR, light/dark: no horizontal scroll, no JS errors, no text contrast failure, no touch target under 44px, add/validate/edit/delete cash flow, set-rate flow, review assign/bulk, states, keyboard open/Esc all pass.
- Not met / not verified: `prototype.css` has no hex but `prototype.html` carries a small light-theme token shim (tokens lack `[data-theme="light"]`); dark semantic colours derived by color-mix, not tokens. Arabic copy not read by a native speaker. Not tried in Safari/Firefox. Fonts load from Google Fonts (fallbacks offline).
- Open questions and data changes: see README.md and DESIGN.md.

Approved by user 2026-11-28. Open questions in docs/design/dashboard/README.md still unanswered (rate source etc.). User asked about adding charts.
