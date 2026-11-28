# Floosy dashboard — design

**Approval:** PENDING. Not approved yet. Build tasks 005+ stay blocked until the user approves.

Files: `prototype.html` (open from disk, no network), `prototype.css` (plain CSS, copy to `web/style.css`).
The "PROTOTYPE" bar on top (state switcher: Normal / Loading / Empty / Error) is prototype-only; do not build it.

## Users and flow
One user (the owner) on phone and laptop. Goal: keep merchants categorised, see where money went this month, catch subscription problems.
1. Open site, enter email, "Send magic link", open link in email, land on **Review** (badge shows how many merchants wait).
2. Review: assign categories (single, bulk, or make a rule) until empty.
3. Overview: pick month, check budgets, income vs expense, forecast.
4. Transactions: find a charge, fix its category or add a note.
5. Subscriptions: check cost, upcoming renewals, price rises, stopped/failing.

## Design system
No `docs/design/design-system/MASTER.md` existed. `ui-ux-pro-max` suggested a dark OLED style with Fira fonts. **Not used**: dark mode is out of scope for this task and web fonts need a network call. Kept its green accent and its "mono for numbers" idea.
- Style: light, flat, data-dense, cards with 1px borders, no shadows or gradients.
- Fonts: system sans for text, system mono for numbers and merchant ids (tabular figures). No emoji; inline SVG icons.
- Tokens (all in `:root` of `prototype.css`):

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--bg` / `--card` | #F8FAFC / #FFFFFF | page / cards | |
| `--text` | #0F172A | body | 17:1 on white |
| `--muted` | #475569 | secondary text | 7.5:1 |
| `--accent` | #15803D | primary button, positive, active nav | 5.0:1 (white on it) |
| `--danger` | #B91C1C | over budget, errors, negative | 6.5:1 |
| `--warn` | #92400E on #FEF3C7 | stopped, uncategorised chip | 6.4:1 |
| `--info` / `--ring` | #1D4ED8 | links, focus ring | 6.7:1 |
| `--border` | #CBD5E1 | card borders; inputs use #64748B (3:1 non-text) | |

- Spacing 4/8/12/16/24/32. Radius 10 (cards), 8 (controls). Touch targets min 44px. Body 16px.
- Status is never colour-only: chips carry text, bars carry an aria-label and text ("Over budget by ...").

## Layout and navigation
- Mobile (<900px): bottom tab bar, 4 tabs (Review, Overview, Transactions, Subscriptions); Review shows a count badge. Single column; tables become stacked cards.
- Desktop (>=900px): fixed left sidebar 220px with the same 4 items plus Sign out; content max 1000px.
- Hash routes: `#login`, `#review`, `#overview`, `#transactions`, `#subscriptions`. Default after login: `#review`.
- Keyboard: native controls; visible 3px blue focus ring; `aria-current="page"` on active nav.

## Screens, data, states
Every data screen supports **loading** (skeleton rows + `role=status`), **empty**, **error** (alert card, "Try again"). Expired session redirects to Login with "Your session expired. Send a new link."

### 1. Login (`#login`) — Supabase Auth magic link
- Email field with label + help text, "Send magic link" (full width).
- States: form; **sent** ("Check your email", address shown, Send again, Use a different email); **error** (invalid email: inline message, field `aria-invalid`; send failure: "We couldn't send the link. Check the address and try again, or wait a minute if you asked several times."). While sending: button "Sending…" disabled (build detail).
- A non-owner email behaves like success (do not reveal which emails exist); build task decides server-side.

### 2. Review (`#review`) — view `v_review`
- Row card: checkbox, `merchant_id`, `tx_count` charges, `last_seen`, `total_egp`, expandable "Example SMS" (`example_sms`), category select + "Assign" (disabled until chosen), "Make rule".
- "Make rule" opens an editable pattern prefilled with the merchant id, then "Save rule and assign": inserts a `rules` row (`pattern`, `category_id`) and sets the merchant category. "Assign" alone sets `merchants.category_id` (`category_source='manual'`).
- Bulk: "Select all" + sticky bar "N selected", category, "Assign to selected".
- Empty: "All caught up". Row disappears after assign. Long ids and SMS wrap.

### 3. Overview (`#overview`) — `v_monthly_summary`, `v_monthly_totals`, `categories`
- Month picker (prev / select / next, disabled at ends).
- 4 cards: **Income (salary)** = `salary_egp` only; **Expenses**; **Net** = salary - expenses; **Forecast** = expenses so far / day of month x days in month (current month only; closed months say "Month closed"). First three show change vs last month (expenses going down is green).
- "Other money movement (not income, not expense)": Incoming transfers (`transfers_in_egp`), Cash withdrawals (`cash_egp`), Outgoing transfers, Card repayments.
- Spending by category: bar vs `monthly_budget_egp`; over budget = red bar + chip "Over budget by EGP N"; no budget = grey full bar + "No budget set".
- Empty: "No spending this month". USD spending not shown in MVP.

### 4. Transactions (`#transactions`) — `v_transactions`
- Sticky filters: month, account, category, kind, merchant search (live). "N shown" announced.
- Row: date, merchant (+ note), category (chip "Uncategorised" if none), kind chip, account, signed amount, Edit. Declined amounts muted, no sign.
- Edit opens an inline panel: category override (blank = use merchant category) and note; Save / Cancel. Writes `transactions.category_override` and `note`.
- Empty: "No transactions"; filtered: "No matching transactions". Mobile rows stack as label/value pairs. Pagination is a build detail.

### 5. Subscriptions (`#subscriptions`) — `subscriptions`
- Monthly cost of active subscriptions, one figure per currency (never summed across currencies; yearly / 12).
- Needs attention: `status` = `Probably stopped` (amber) or `Failing (declined)` (red).
- Price increases: `amount > previous_price`, old to new and %.
- Renewing in next 7 and next 30 days (`next_renewal`), with days left. Each section has its own "nothing" line; whole-screen empty: "No subscriptions found".

## Decisions for the user to check
1. **Cash is not an expense.** `v_monthly_totals.spent_egp` includes cash (ATM). Overview shows Expenses without cash and lists cash separately, as asked. The build must subtract `cash_egp`; installments stay in expenses.
2. **Net = salary - expenses.** Incoming transfers are not added to net.
3. **Forecast** is a straight-line pace estimate.
4. **Light theme only**, system fonts.
5. **USD spend omitted** from overview; only subscriptions show USD.
6. Bulk assign sets categories only (no rule).
7. Review row disappears right after assign (no undo in MVP).
