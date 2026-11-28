# 034 — Web: Subscriptions

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 025 (no new schema needed)
- **Can run in parallel with:** 021, 022, 026–033, 035, 036
- **Supersedes:** 009

## Goal
Read-only Subscriptions screen: monthly cost per currency, needs attention, price increases and renewals.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Subscriptions
- `docs/design/dashboard/prototype.html` (Subscriptions markup)
- `supabase/migrations/001_schema.sql` → `subscriptions`; `mac-sync/analyze.py` → `detect_subscriptions` (status values only)
- `web/ui.js`, `web/format.js`, `web/api.js`

## Behaviour
- One select of all `subscriptions` rows, split in the browser (in a small pure helper inside the file, or `web/screens/subscriptions-calc.js` if it helps testing).
- Monthly cost: sum of `monthly_cost` where status is not `Probably stopped`, one figure per currency, never summed across currencies. USD subscriptions stay in USD (no conversion here).
- Needs attention: `Probably stopped` (amber) and `Failing (declined)` (red), each with icon and text. Price increases: `previous_price is not null and amount > previous_price`, old to new and %. Renewing in the next 7 and 30 Cairo days with "in N days".
- Each section has its own "nothing" line; whole-screen empty "No subscriptions found"; loading and error states.

## Acceptance criteria
- [ ] With made-up rows (active EGP, active USD, stopped, failing, renewal in 3 days, in 20 days, price up, price down) each section shows exactly the right rows; the price-down row is not under increases.
- [ ] EGP and USD are never added together. A null `next_renewal` does not break the renewal lists.
- [ ] EN/AR, light/dark, 375 and 1280.
- [ ] Only `web/screens/subscriptions.js` (and the optional calc file) changed.

## Out of scope
- Editing or cancelling subscriptions, reminders.

## Result
Files: `web/screens/subscriptions.js` only (pure `split(rows, today)` exported inside it; no calc file).

Checks (headless Chrome, local server, mocked `db`, throwaway harness outside the repo; 375px via iframe): EN/AR x light/dark at 375, EN dark at 1280; loading, empty, error (AR dark 375) states. Made-up rows: EGP active, USD active, stopped, failing, renewal in 3 and 20 days, price up, price down (null renewal), yearly USD. Node check of `split`: cost `{EGP, USD}` separate, attention = stopped + failing, increases = only the price-up row, 7-day and 30-day lists right, null `next_renewal` ignored. No innerHTML, no inline style, amounts wrapped with `bidi()`.

Decisions: title is the row `id` (subscription name; no merchants join). Monthly cost sums `monthly_cost` for every status except `Probably stopped` (failing still counts). Renewal lists use only non-stopped, non-failing rows (as the prototype's "active"); 7-day list = 0..7 days, 30-day list = 8..30 (prototype split, no duplicates). Overdue renewals show "today".

Risks: not tested against real Supabase rows (RLS read of `subscriptions` assumed fine, as other screens). Long Arabic `date` line wraps on 375 (acceptable). Chrome headless was run without Playwright, so no automated console-error capture; page rendered with no visible failures.
