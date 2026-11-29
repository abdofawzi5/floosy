# Floosy dashboard: full redesign (task 013)

**Approval:** APPROVED by the user 2026-11-28. Build tasks 015–047 are planned against this design.

**Task 014 additions (charts, Settings, categories, tags): approved 2026-11-28.** They are marked "(014)" below. Everything else keeps the 013 design.

**Task 047 additions (monthly budget field, rate-source labels): approved 2026-11-28.** Marked "(047)" below. USD rates come from an online rate API or are entered by hand; there is no SMS or CBE source.

Files: `prototype.html` + `prototype.css` (open from disk; Plex fonts load from Google Fonts, with system fallbacks offline). Supersedes the old slate/blue design (task 004), which was never approved.
The dashed "PROTOTYPE" bar (state switcher: Normal / Loading / Empty / Error, link to Login) is prototype-only; do not build it.

## Design system
Brand is fixed (`docs/brand-guidelines.md`, `assets/design-tokens.css`); no `MASTER.md` is needed. `ui-ux-pro-max` was not used to pick a style, because the approved brand already fixes palette, type and logo. Style: calm, light, flat, 1px-bordered cards, radius 16 (cards) / 12 (controls), no shadows or gradients, inline SVG icons (no emoji), amounts in IBM Plex Mono with tabular figures, text in Plex Sans / Plex Sans Arabic. Spacing 4/8/16/24/32/48. Body 16px (Arabic line height 1.7), no letter-spacing on Arabic.

Colour rules in `prototype.css`: only token variables. Because the tokens define dark values only for neutrals and primary, semantic colours (success, warning, error, info) and a few derived ones (tint, on-primary, hover) are derived in CSS: unchanged in light, mixed 50% with the light text token in dark. Measured contrast (canvas-sampled, every visible text node, both themes, both languages, 375 and 1280): no text under 4.5:1 (3:1 for large text). A token gap is listed under "Data and token changes needed".

## Users and flows
One user (the owner), phone first, laptop second. Goal: see where money went, keep merchants sorted, catch subscription problems, and keep cash and dollar spending honest.
1. Sign in with an email link (Login), land on **Overview**.
2. Overview: pick a month, read spent / salary / left, see what counts, see budgets.
3. Add a cash expense (from anywhere): amount, date, where, category, note, Save. It appears in Transactions marked "Manual". Tap it to Edit or Delete.
4. Transactions: search and filter, open a row to fix its category or note, or to set a missing dollar rate.
5. Review: sort uncategorised merchants (single, bulk, or rule).
6. Subscriptions: monthly cost, attention, price rises, renewals.

## Information architecture and navigation
Four destinations plus one global action.

| Destination | Route | Data |
|---|---|---|
| Overview (home) | `#overview` | `v_monthly_summary`, `v_monthly_totals`, `categories`, new USD/cash fields |
| Transactions | `#transactions` | `v_transactions` plus manual entries |
| Review (count badge) | `#review` | `v_review` |
| Subscriptions | `#subscriptions` | `subscriptions` |
| Settings (014) | `#settings` | `categories`, new `tags`, links, default currency, rates |
| Login | `#login` | Supabase Auth magic link |
| Add / edit / delete cash expense | dialog, not a route | `manual_expenses` (new) |

- **Mobile (<900px):** sticky top bar (logo, **Settings (014)**, language, theme, sign out; below 480px the wordmark hides and only the logo tile shows, to make room) + bottom tab bar with 4 tabs (Review shows a badge) + a floating "Add cash expense" button above the tabs, at the inline-end corner. Dialogs open as bottom sheets.
- **Desktop (>=900px):** fixed sidebar at the inline-start edge (logo, primary "Add cash expense", 4 nav items plus **Settings (014)**, then language, theme, sign out at the bottom), content max 1080px. Dialogs are centred modals.
- Language and theme toggles are in the top bar / sidebar on every screen and on Login.
- Keyboard: all controls are native (`a`, `button`, `select`, `input`, `dialog`); visible 3px focus ring; `aria-current="page"`; dialogs trap focus, close on Esc, return focus to the opener; month picker, filters and row actions work with Tab/Enter/Space.

## Language and theme
- **EN / AR toggle**: sets `lang` and `dir` on `<html>`. Layout uses logical properties only (`margin-inline`, `inset-inline`, `text-align:start/end`, `border-inline`). Nav, tab order, sidebar side, month arrows (prev/next swap) and the sign-out icon mirror. Amounts, merchant ids and the email are bidi-isolated so Latin and digits do not scramble Arabic lines. Digits are Western in both languages. Arabic amounts read `1,234.50 ج.م` (number first), English `EGP 1,234.50`. Merchant names stay in Latin (they come from the bank). Dates use `Intl` with `ar-EG-u-nu-latn` (Arabic month names, Western digits). Logo lockup follows the language (`floosy` / `فلوسي`).
- **Theme**: follows `prefers-color-scheme`; the sun/moon button sets `data-theme` manually. The logo swaps per brand rule (teal tile light, cream tile dark).
- The prototype does not persist either choice; the build should (localStorage).

## Cash rules
- **ATM withdrawal is not an expense.** It is listed in Transactions ("Cash withdrawal", muted amount, "Moved to wallet", "Not an expense") and on Overview under "Money moving, not spent".
- **Manual cash expense is an expense.** Fields: amount (EGP, > 0), date (not future), where/what (required), category (required), note (optional). Validation is inline with `aria-invalid`, error text and focus on the first bad field. After Save: dialog closes, a toast says "Added. Cash expense EGP 75.50.", the row appears in the list with a gold "Manual" chip and "Paid in cash" instead of an account.
- **Edit/Delete**: open the row, then Edit (same form, prefilled) or Delete. Delete asks "Delete this cash expense?" with a plain explanation and a red "Delete expense" button; it can't be undone (same stance as Review).
- Overview shows "Cash withdrawn" and "Spent from that cash" side by side, so the user can see the gap, without inventing a wallet balance (needs an opening balance; not in MVP).

## USD rules
- Every USD row shows **USD amount, the rate and the EGP amount**. In a row: the EGP amount (signed) is the main figure; under it a `USD 10.00` chip and a `@ 49.50 · Online rate` chip (source: Online rate, By hand; 047). In the detail dialog: a table (USD amount, rate, EGP amount, rate source). Arabic: `20.00 دولار`, `@ 49.50 · سعر إلكتروني`.
- USD charges **count in expenses in EGP** (Overview, category bars, Transactions). Overview's "What counts as an expense" lists "Dollar purchases, in EGP" with "3 charges, each at its own rate".
- **Pending (no rate yet):** the row shows a warning chip "Rate pending" instead of an amount, plus the USD chip. It is **not** in any total. Overview shows an info notice "1 USD charge waiting for a rate. USD 20.00 is not in the totals yet" with a "Set rate" button that opens Transactions filtered to "Waiting for a rate". The detail dialog has a single field "EGP per 1 USD" with a live preview of the EGP amount; saving sets source "entered by hand" and the row counts at once.
- Filter "Dollar charges" shows all USD rows; "Waiting for a rate" shows only pending ones.
- **Rate source (047):** an online rate API (`fx_source` `api`) or a rate typed by hand (`manual`). The labels are "Online rate" and "By hand" everywhere: row chip, detail table, Settings rates table. Each row stores its source.

## Screens, data and states
Each data screen has **loading** (skeleton, `role=status`), **empty**, **error** (alert card with "Try again"), and populated. Use the prototype's state bar to see them. A session that expired returns to Login.

### Overview
- Month picker (Oct and Nov 2026 in the prototype; disabled at the ends). Closed months say "Month closed" instead of the forecast.
- **Hero: Spent this month** (expenses, EGP) with change vs last month (chip, neutral wording, down uses a down arrow; no red for increases) and a straight-line forecast bar: "On pace for EGP X by month end, day 28 of 30".
- **Salary** (`salary_egp` only) and **Left after spending** = salary minus expenses (green when positive, red with a minus sign when negative). Incoming transfers are not added.
- Notices: pending USD rate (info), merchants needing a category (warning, links to Review).
- **Spending by category (014):** replaced by the ranked bars chart below. Budget rules are kept (chip "Over budget by EGP N", "No budget set"), but the bar is now in the category's own colour, and over budget is shown by the chip and a budget tick, not by a red bar.
- **What counts as an expense**: card purchases + dollar purchases (EGP) + cash expenses you added - refunds = total. This is the proof that cash withdrawals are not in the total.
- **Money moving, not spent**: cash withdrawn, spent from that cash, incoming transfers, outgoing transfers, card repayments.
- Empty: "No spending in November"; error and loading as above. The numbers in the prototype are computed from the made-up rows, so they add up.

### Transactions
- Month picker, search (merchant or note, live), "Show" (All activity, Expenses, Cash expenses, Dollar charges, Waiting for a rate, Money moving), category, account. "N shown" is announced politely.
- Grouped by day (Today, Yesterday, date). Row: icon, merchant (+ gold "Manual" chip), category and account, signed amount; USD chips as above; declined rows struck through with a "Declined" chip; non-expenses muted and labelled "Not an expense"; income shows a green plus.
- Row opens a detail dialog. Bank rows: category override ("Automatic" = merchant category) and note, Save. Manual rows: Edit and Delete. USD rows: rate table or the Set-rate form.
- Empty: "No transactions in November" with an Add button. No match: "No matching transactions" with "Clear filters". Mobile rows drop the icon below 420px so merchant names wrap less. Pagination is a build detail.

### Review
- Per merchant card: checkbox, merchant id, charges, total EGP, last seen, collapsible "Example message", category select + "Assign", "Make a rule" (pattern field prefilled, category, "Save rule and assign").
- Bulk: "Select all" and a sticky bar "N selected" with category and "Assign to selected" (sets categories only, no rule).
- A reviewed row disappears at once with a toast and **no undo** (standing decision). Empty: "All caught up". Assign with no category chosen: the select gets `aria-invalid` and focus.

### Subscriptions
- Monthly cost, one figure per currency (never summed; yearly / 12). Sections: Needs attention (Probably stopped amber, Failing red), Price increases (old to new and %), Renewing in the next 7 / 30 days with "in N days". Each section has its own "nothing" line; whole-screen empty "No subscriptions found". USD subscriptions show in USD.

### Login
- Email (label + help), "Send link". States: form, invalid email (inline), **sent** ("Check your email", address shown, Send again, Use a different email), send failure (alert; in the prototype type an address starting with `fail`). A non-owner email behaves like success (do not reveal which emails exist; build decides server-side).

## Charts on Overview (014)
Four charts, in this order after the notices. Desktop grid: pace (4 of 6 columns) + 6 months (2), then by category (3) + share (3), then the two existing cards (3 + 3). Mobile: one column, same order. All use only tokens or the curated palette, mirror in RTL (day 1 and the oldest month sit at the inline-start; the value axis moves to the inline-start side; the donut is mirrored), use Western digits, work in light and dark, and are drawn at the real pixel width so text stays 12px. All figures come from the same rows as the Overview totals and use the display currency (see Settings), so they add up: by category and share sum to "Total expenses"; the last point of the pace line equals "Spent this month"; the Nov and Oct bars equal each month's total.
1. **Spending vs pace.** Cumulative spend by day for the selected month, a 2px line with a 10% wash, and the straight-line forecast dashed from today to the last day (hollow end dot, label "≈ 8,316"). Same forecast as the hero ("On pace for ..."). Closed months show the full line and no forecast. A legend names both lines. Hover, touch drag or Left/Right/Home/End on the chart read one day in a live line below ("Day 14: EGP 3,210.50 so far · EGP 495.00 that day"). Day axis: 1, 8, 15, 22, last.
2. **Last 6 months.** Total spending per month, ending at the selected month. One hue (emphasis form): the selected month in the brand colour with its value printed on top, the other five in grey. Bars are 24px, 4px rounded at the top, flat at the baseline. Value axis with hairline gridlines. Each bar is focusable and reads out in the live line below. Older months in the prototype are made-up constants; Oct and Nov are computed.
3. **By category.** Ranked horizontal bars, largest first, one per category: icon in the category colour, name, amount at the tip, a thin bar in the category colour, a 2px budget tick where a budget exists, and the existing caption ("of EGP 5,000", "Over budget by", "No budget set"). All bars share one scale. Each row is a button that opens Transactions filtered to that category (drill-down). Disabled categories show a "Disabled" chip. Uncategorised is grey.
4. **Share by category (donut).** The user asked for a donut, so the form stays, with the dataviz limits applied: slices under 3% are grouped into "Other", at most 7 named slices plus "Other", 2px gaps between slices, each slice in its category colour, and **fewer than 3 slices: no donut, list only**. The legend is the text equivalent and is always shown: swatch, name, percent, amount ("Groceries 32% EGP 4,820"). "Other" lists what it contains. Percents use largest-remainder rounding so they add to 100. The centre shows the total, or the hovered or focused row's name, percent and amount. Legend rows are buttons that drill down like chart 3. The SVG itself has an `aria-label` that lists every slice.
- **Table twin:** charts 1 and 2 have a "View as table" toggle (day / that day / running total; month / total). Chart 3 prints every value; chart 4's legend is its table.
- **Empty:** each chart has its own empty state with a short line (prototype state "No chart data" shows them while the KPI cards stay).
- **Not done:** spend by tag on Overview. A transaction can have many tags, so tag totals overlap and would not add to the total. Transactions shows the expense total for the selected tag instead.
- **Colour:** category colours are identity only. Grey means "Uncategorised" (darker) or "Other" (lighter). Over budget never relies on colour (chip with icon and text, plus the tick).

## Settings (014)
Route `#settings`, one column (max 760px), four cards in this order:
1. **Appearance:** Language (English / العربية) and Theme (Light / Dark) as two segmented controls. They repeat the top-bar toggles.
2. **Default currency:** a select (EGP, USD). Changing it converts all totals and charts on Overview (hero, salary, left, budgets, "What counts", "Money moving", all four charts) into the new currency. Stored amounts, Transactions rows, Review and Subscriptions stay in their stored currency. Below it, **Rates used (EGP per 1 USD)**: a table of months with rate, source (Online rate / By hand; 047) and Add rate / Edit rate (a dialog with one field).
   - **Which rate:** each month converts with its own saved rate (EGP total of that month divided by the rate). Overview shows "Shown in US dollars at 49.40 EGP per 1 USD (November rate)" with a link to Settings.
   - **Rate missing:** the nearest earlier saved rate is used and every figure for that month is flagged an estimate: a warning notice on Overview ("No rate saved for October. Using the September rate (48.70)...") with "Add October rate", an asterisk on that month's bar and a row note in Settings. If there is no earlier rate either, the month cannot be shown in USD: Overview shows a warning card with "Add rate" or "switch back to EGP", and the 6-month chart leaves that month out (dash, with a note). The prototype has Aug and Oct missing (estimate) and May with nothing earlier.
3. **Categories:** header with "Add category". One row per category: icon in its colour, name in the current language (other language under it, muted), its budget line (047: "Budget EGP 5,000.00 a month" or "No budget"), its tags (with "from 15 Nov" when future-only), an Enabled/Disabled switch (text beside it, not colour alone) and Edit. Disabled categories sort to the bottom. **No delete control.** "Uncategorised" is a system category and is not listed.
4. **Tags:** same pattern: coloured tag tile, EN/AR names, "On 6 transactions · 1 category", switch, Edit. **No delete control.** Empty state "No tags yet" with the Add button.
- **Add/edit category (dialog; bottom sheet on mobile):** live preview, name in English, name in Arabic (both required, inline errors), **icon** (one field with a button that opens the icon picker, 052), **colour** (10 preset swatches plus an 11th "Custom" swatch, a radio group with a check mark on the selected one, a hint "Also used by X" when shared; Custom: see 052 below), and **Tags on this category**. A new category's tags apply from now on (it has no past). **Monthly budget (EGP) (047):** optional, one field under Colour. Label "Monthly budget (EGP)", help "Leave empty for no budget.". Enter an amount above zero (up to 2 decimals). Empty means no budget. 0, negative or non-numeric values show an inline error under the field (with the warning icon, `aria-invalid`), and focus moves to the field. The live preview under the name shows "Budget EGP 5,000.00 a month" or "No budget". Budgets are always in EGP; Overview converts them as set out in card 2 above.
- **Add/edit tag:** live preview, two names, colour (same 10 presets + Custom, 052). Tags have no icon.
- **Disable / enable:** the switch acts at once, with a toast ("Gifts disabled. Hidden from pickers; old transactions keep it."). Disabled categories and tags disappear from every picker (Review, add cash expense, transaction detail, tag pickers) but stay on old transactions, in history and in the charts, marked "Disabled". A transaction that already has the category or tag still shows it in its own picker. Filters list them with "(disabled)". Enable again with the same switch.
- **Palette:** 10 curated colours with separate light and dark values (`--pal-1..10` in `prototype.css`), not a free picker. Checked with the dataviz validator: adjacent-pair colour distance for colour-blind readers and at least 3:1 against the card surface in both themes. Icons and tag tiles use these colours, with text always in text tokens. New values go through the same check.
- **Icons:** a library of Lucide icons (052; the original 16 are the "Suggested" set), plus "tag". No emoji.

## Categories and tags in the product (014)
- **Transactions:** the row icon is the category icon in its colour (non-expenses keep the grey kind icon). Under the category line, up to 2 tag chips and "+N". A "Tag" filter (all, no tag, each tag) joins the other filters; with a tag chosen the count line adds "Expenses shown: EGP N". Disabled categories get a "Disabled" chip.
- **Review:** the category pickers list enabled categories only and show a preview chip (icon, colour, name) under the chosen option, also in the bulk bar.
- **Transaction detail:** a **Tags** group: every enabled tag as a toggle chip (+ or check), saved as you tap with a polite status line, for bank and cash rows. Below it, **From the category**: inherited tags with their origin ("From category Dev tools"). Category picker shows the preview chip.
- **Chips look different:** a hand-added tag is a filled chip (tint of its colour, solid border, tag icon). An inherited tag is an outline chip (no fill, dashed border, "corner arrow" icon) and carries "From category X" as hidden text, as a tooltip and, in the detail dialog, as visible text. The two never rely on colour alone. A tag that is both hand-added and inherited shows once, as hand-added. Inherited tags can't be removed on a transaction; change them on the category.
- **Tagging a category and the question:** in Edit category, tapping a tag chip does not apply it yet. An inline panel replaces the chips: "Add "Family" to Groceries? Apply to past and future transactions, or only future ones?" with two buttons, **Past and future** (hint: "5 existing transactions in Groceries get the tag now, and new ones too") and **Only future** (hint: "Transactions from today on. Older ones are not changed."), plus Cancel. Removing a tag asks the same way ("Remove it from past and future transactions, or only future ones?"). The answer applies at once and a toast confirms. For a new category there is no question (no past).
- **Bulk tagging** of several selected transactions is proposed but not in the prototype: a "Select" mode on Transactions with a sticky bar like Review's ("N selected, Add tag, Remove tag"). Not built, to keep this change small; see README.

## Accessibility
Text contrast >= 4.5:1 (audited, both themes); status never by colour alone (chips carry icon + text, bars carry `aria-label`; charts: text equivalent, table twin; tag chips differ by fill, border style and icon; switches carry text); inputs have visible labels or `sr` labels, errors use `aria-invalid` + text + icon; touch targets >= 44px (audited); focus ring visible; `prefers-reduced-motion` stops skeleton animation; headings in order; dialogs are native `<dialog>` (focus trap, Esc). 014: tag toggles, colour and icon pickers (native radios), switches and chart rows are keyboard operable; the pace chart takes Left/Right/Home/End; a scripted audit (both themes, both languages, 375 and 1280, all screens and the new dialogs) found no text under 4.5:1 and no new target under 44px. 047: the budget input is a native `input` with a visible label, help text and an inline error linked with `aria-describedby`; min height 44px; the new text uses the existing muted text token.

## Decisions I changed or added (please check)
1. **Pending USD is excluded from totals** (not estimated). Alternative: estimate with the latest known rate and flag it "estimated".
2. Outgoing transfers and card repayments stay outside expenses (as before). Card repayments are the obvious case; outgoing transfers to people are debatable.
3. Net label changed to "Left after spending" (plain wording); the formula is unchanged.
4. Manual cash entries are EGP only.
5. Forecast, bulk assign (categories only) and no undo on review are unchanged.
6. Rule creation from Review is kept, bulk does not create a rule.

## Data and token changes needed (for the planner; no migrations written)
**Manual cash entries**
1. Add a way to store them: either a `manual_expenses` table, or, preferred, rows in `transactions` with `kind = 'cash_expense'`, `source = 'manual'`, `id` generated (not tied to `raw_sms`; today `transactions.id` references `raw_sms`, so make that FK nullable or give manual rows a placeholder `raw_sms` row). Columns used: `occurred_at` (date at 12:00 Cairo), `amount`, `currency='EGP'`, `merchant_id` or free text `description`, `category_override` (required for manual), `note`, `created_by`.
2. Add `'cash_expense'` to the `kind` check and to `v_transactions.spend_amount` (positive) and `v_spending`. Keep `'atm'` out of expenses: its category type `cash` must no longer be in `v_spending`/`spent_egp`, or `v_monthly_totals` must report `spent_egp` excluding cash withdrawals and a new `cash_spent_egp` for manual cash. (Today `spent_egp` includes ATM; this is a change from the old design's "subtract `cash_egp` in the app".)
3. RLS: owner-only insert/update/delete on manual rows only (`source='manual'`); bank rows stay read-only except `category_override` and `note`. This is security-sensitive (policies and grants).
4. `v_monthly_totals` / `v_monthly_summary`: add `cash_withdrawn_egp` and `cash_spent_egp`.

**USD**
5. `transactions`: add `fx_rate numeric(18,8)` (EGP per 1 unit of the row's currency, any non-EGP code; nullable = pending), `fx_source text check in ('api','manual')` (047; was sms/cbe/manual), `amount_egp numeric(14,2)` (nullable until the rate is known). For EGP rows `amount_egp = amount`.
6. Views: `spend_amount` must use `amount_egp` for USD; `v_monthly_*` sum EGP across both currencies and expose `foreign_egp` in `v_monthly_totals` (all non-EGP purchases in EGP, charges only), `foreign_net_egp` in `v_monthly_summary` (per category, charges minus refunds) and `foreign_count`; pending amounts as `foreign_pending` (jsonb per currency, never summed across currencies) plus `foreign_pending_count`. A pending row has `amount_egp is null` and is excluded; add `v_pending_rates` (or a count column) for the notice and the filter.
7. Rate fill (047): `ingest()` no longer reads rates from SMS. A job or function fills pending rows from the online rate API (`fx_source='api'`); the app can set a rate by hand (`fx_source='manual'`, owner update policy on those three columns). Changing a rate recomputes `amount_egp` (trigger or function).
8. `subscriptions` keeps its own currency; no change.

**Categories, tags and currency (014)**
11. `categories`: add `name_en text not null`, `name_ar text not null` (keep `name` as a copy or drop it), `icon text not null` (one of the 16 icon keys), `color smallint not null` (index 0 to 9 into the curated palette, not a hex, so light and dark values stay in one place), `disabled boolean not null default false`, `budget numeric(12,2) null` (047: EGP per month, null = no budget, owner-editable). `uncategorised` and the system types stay, not editable. No delete: keep delete off `categories`, and keep `categories.id` stable.
12. New `tags(id text primary key, name_en, name_ar, color smallint, disabled boolean default false, created_at)`. No delete.
13. `transaction_tags(transaction_id, tag_id, primary key (transaction_id, tag_id))`: tags added by hand. Many tags per transaction.
14. `category_tags(id, category_id, tag_id, since date null, until date null)`: tags applied to a category. A transaction inherits a tag when it has a row for its **current** category with `since is null or occurred_on >= since`, and `until is null or occurred_on < until`. Nothing is copied onto transactions, so recategorising a transaction moves its inherited tags automatically.
    - Add, past and future: delete older rows for that tag and category, insert (`since` null, `until` null).
    - Add, future only: insert (`since` = today, `until` null).
    - Remove, past and future: delete the rows.
    - Remove, future only: set `until` = today on open rows (past transactions keep the tag).
    - A view such as `v_transaction_tags(transaction_id, tag_id, inherited_from_category)` returns hand-added and inherited tags (hand-added wins when both). `v_transactions` can aggregate it.
15. RLS and grants (security-sensitive): owner-only insert/update on `tags`, `transaction_tags`, `category_tags` and the new `categories` columns (including `budget`, 047); no delete on `categories` and `tags`; `transaction_tags` and `category_tags` rows may be deleted (that is untagging, not deleting a tag).
16. **Default currency:** a one-row owner settings table (`settings(default_currency text check in ('EGP','USD') default 'EGP', ...)`), or a column on a profile table. Stored amounts never change.
17. **Rates for conversion:** `fx_rates(currency text, month date, egp_per_unit numeric(18,8), source text check in ('api','manual'), primary key (currency, month))`. Conversion is `amount_egp / egp_per_unit` using the transaction's month. Lookup order: the month's own rate; else the latest earlier month, flagged `estimated`; else null (cannot show). Views `v_monthly_*` return EGP and the app converts, or return the rate used plus an `estimated` flag so every screen shows the same notice. This is separate from the per-transaction `fx_rate` used for USD purchases (item 5).

**Tokens (asset file, outside this task)**
9. Add a `[data-theme="light"]` block to `assets/design-tokens.css`. Today a manual "light" choice on a dark OS cannot work, because only `prefers-color-scheme: dark` and `[data-theme="dark"]` exist. The prototype carries a small shim in `prototype.html`.
10. Add dark values for `--color-success/warning/error/info`, `--color-on-primary`, `--color-primary-hover`, `--color-primary-tint` and `--color-accent-text`, so the build does not need the derived values in `prototype.css`. The logo's dark-mode coin uses `--primitive-color-accent-700` (brand HTML used `#B7791F`, which is not a token).
14. **Chart palette (014):** add the 10 category colours (`--pal-1..10`, light and dark values from `prototype.css`) and the two greys (`--gray`, `--other`) to `assets/design-tokens.css` so the build does not copy them.

## Custom colour and icon picker (052)
**Approved by delegation 2026-11-29 (owner waived review).** Approved: the colour field with an 11th "Custom" option (native colour input + hex field, inline error, non-blocking warnings, preview chip) in the category and tag dialogs; the searchable icon picker (category dialog only) with Suggested, loading and offline states. Builds: 058 and 061. Agreed with the user 2026-11-29.

### Colour field (category and tag dialogs)
- **Presets stay.** The 10 swatches (`--pal-1..10`) are unchanged quick picks. An **11th swatch, "Custom"**, has a spectrum (conic rainbow) face. It is the same 48px radio as the others, with the same check mark when selected, and an accessible name "Custom colour". The spectrum face is the only raw-hue exception to "tokens only" (it is not data).
- **Choosing Custom** reveals a panel under the swatches: a native `<input type="color">` (label "Colour picker", 56x44) and a text field "Hex colour" (`dir=ltr`, `maxlength=7`, placeholder `#3A7BD5`, help "A # and six digits, like #3A7BD5."). The two stay in sync both ways. First open starts at the last custom value, else `#3A7BD5`. Editing a category/tag that already has a custom colour opens with Custom selected and its hex filled in. Picking a preset hides the panel (the custom value is kept in the form until save, so switching back restores it).
- **Invalid hex** (not `#` + 6 hex digits): the field gets `aria-invalid="true"` and an inline error with the warn icon ("Enter a colour like #3A7BD5: a # and six digits (0 to 9, A to F)."), linked by `aria-describedby`. **Save is blocked**: submitting focuses the hex field (same pattern as the name fields; Save is not disabled, so the reason is always visible). The picker and the preview keep the last valid colour.
- **Warnings, never blocking** (text with a warn icon, not colour alone, in one `role="status"` region that is always in the DOM and empty when there is nothing to say; Save stays enabled). One custom colour is stored once and used in both themes, so it is checked against both surfaces (contrast of the colour against the card surface, `#FFFFFF` light and `#152A25` dark, under 3:1 = warn, the same 3:1 bar as the palette):
  1. Pale on light: "Pale on the light theme: it may be hard to see. A darker shade works better."
  2. Very dark on dark: "Very dark on the dark theme: it may be hard to see. A lighter shade works better."
  3. Too close to another colour: RGB distance under 40 (of 441) from any other category's or tag's resolved colour (preset or custom; the item being edited is skipped; income-less "Uncategorised" grey is skipped): "Very close to the colour of Groceries, Work. You can still save." Names are the items in the current language.
  When a preset is picked the existing "Also used by X" hint applies; Custom uses warning 3 instead.
- **Preview chip:** inside the panel, "Preview" plus a tag chip in the chosen colour (tint 14%, 1.5px border, text in the text token), in the current theme. The dialog's live preview (icon tile / tag tile) at the top also follows the colour.
- **Keyboard and screen reader:** the swatches are a native radio group (arrows move and select). Selecting Custom does **not** move focus (it would trap arrow navigation); a polite status says "Custom colour selected. Enter a hex code or use the colour picker." The native colour input and hex field are normal tab stops with visible labels. Errors and warnings are announced through `aria-describedby` / `role="status"`.
- **CSP:** the build sets colours with `style.setProperty('--c', hex)` (the `colored()` helper); the prototype's older markup has inline `style=` that must not be copied. Hex is validated (`^#[0-9A-Fa-f]{6}$`) before it reaches the DOM.

### Icon field and picker (category dialog only)
- **Field:** replaces the 16 radios. A 48px tile with the current icon, its name (bold), and a button "Choose" (`aria-haspopup="dialog"`, accessible name "Change icon, now Cart"). After a pick, a polite status says "Icon set to Pizza".
- **Pop-up** (a second modal `<dialog>` above the category dialog): a **bottom sheet below 900px** (86vh), a **centred 520px dialog at 900px and up** (up to 680px tall). Header "Choose an icon" with a close (X) button; a search box; a scrolling body; a footer line "Selected: Cart" that shows the hovered or focused icon's name.
- **Search:** `type="search"`, visible clear (X) button when there is text, placeholder "Search, for example food", help "Search uses English words and tags." Matches the English name, the Lucide key and its tags (case-insensitive substring); the Arabic UI shows Arabic labels and names for the sample but searches English only. Result count in a `role="status"` line: "63 icons" with no query, "Showing 4 for "car"" with one.
- **Body, no query:** section "Suggested" (today's 16 icons, always available, no download) then "All icons" (the library sample). **With a query:** one "Results" section over everything (Suggested is not repeated). **Empty:** "No icons match" with "Try another word, such as food or car." and a "Clear search" button.
- **Cells:** 52px buttons, `role="option"` in `role="listbox"` groups labelled by their heading; accessible name = the icon name; the selected one has a 2px dark border, a tint and a **check badge** (more than colour). Clicking, Enter or Space picks the icon and closes the pop-up.
- **Keyboard:** focus goes to the search box on open. ArrowDown from the search box enters the grid. One roving tab stop (the selected cell, else the first). Arrow keys move through the grid in reading order (Left/Right swap in RTL, Up/Down move one row), Home/End jump to the first/last, Enter/Space select, **Esc closes and returns focus to the "Choose" button**. Backdrop click and the X also close.
- **RTL:** the grid flows from the right, arrow keys swap, header and search icon mirror, icon glyphs do **not** mirror. Light and dark use the same tokens as the other dialogs.
- **Lazy library, loading and failure:** the 16 Suggested icons are bundled and work offline. The full Lucide set is vendored but loaded on first open of the pop-up.
  - *Loading:* in "All icons", 12 skeleton tiles and a `role="status"` "Loading icons…". Search works on the 16 Suggested only, with the note "Only the suggested icons are searched until the full library loads."
  - *Failed (offline):* an error notice `role="alert"` "Couldn't load more icons. Check your connection." with **Retry** (back to Loading, then Loaded). Suggested icons stay usable.
  - The dashed prototype strip "Icon library: Loaded / Loading / Offline" at the top of the pop-up forces each state; do not build it.
- **Prototype sample:** the grid has 63 icons: the 16 Suggested plus 47 hand-picked Lucide icons (paths copied from the Lucide package, ISC licence). It is a **sample**, not the full library (about 1,500 icons). The English names and tags for the sample were written by hand; the build can use Lucide's own tag data. Chips, rows and charts need no design change (they take the icon key and `--c`).

### Data and token changes (for 058 and 061; no migrations written)
18. `categories` and `tags`: add `color_hex text null check (color_hex ~ '^#[0-9A-Fa-f]{6}$')`. When set it wins over the `color` index; the `color` smallint stays for presets (and keeps a valid fallback index when a custom colour is saved, so readers that ignore `color_hex` still work). Uppercase on save. RLS: same owner-only update as the other columns (security-sensitive, so not below sonnet).
19. `categories.icon text not null` today holds one of 16 keys. It becomes any Lucide icon name (kebab-case, e.g. `pizza`); the 16 current keys stay valid. Validate on save against a pattern (`^[a-z0-9-]{1,40}$`) and, in the app, against the vendored set; an unknown or missing key falls back to the tag icon (as `categoryIcon` does today).
20. Web: vendor the Lucide SVG data locally (no CDN, CSP); load the full set lazily on first open of the picker; bundle the 16 Suggested icons with the app shell.

## Shared searchable dropdown (063)
**Approved by delegation 2026-11-29 (owner waived review).** Approved: one searchable dropdown (combobox) replacing every native `<select>` in `web/`, popover at 900px and up, bottom sheet below. Builds: 064 and later. Prototype: Settings, "Dropdown states" card (every state at once); live in Transactions filters, Review, Add cash, a transaction's details, and the month name.

### Anatomy
- **Closed:** a 44px field (`.input` look) with an optional lead (category colour tile with icon, or a 12px colour dot for tags), the selected label (or muted placeholder) and a down chevron. Selected value is text, never colour alone. Keyboard focus: the 3px primary ring.
- **Open, desktop (900+):** a popover under the field (opens upward when there is no room below), at least as wide as the field and 280px. Search box on top (search icon, clear X when text), then the list (max 280px, scrolls). Click outside or Esc closes.
- **Open, mobile (below 900):** a bottom sheet over a scrim: grab handle, title (the field's label), close X, search box, a scrolling list (up to 80vh). Scrim tap, X and Esc close.
- **Options:** 44px tall; lead, label, optional chip (e.g. "Disabled" for a switched-off category that is still valid for old data), a check mark and bold on the selected one. **Keyboard highlight:** tint background plus a 3px bar on the inline-start edge (mirrors in RTL). **Disabled option:** dimmed, an "Unavailable" chip, `aria-disabled="true"`, skipped by the arrow keys, not pickable.
- **No results:** search icon, "No matches", "Try another word." (the list is replaced, the search box stays). A polite live region says "N options" / "1 option" / "No matches" as the user types.
- **Search:** only when there are more than 7 options (`CB_MAX`); below that the field is select-only and the trigger keeps focus. Matching is case-insensitive substring over the English **and** Arabic name (`name_ar` falls back to `name`); Arabic is normalised (diacritics and tatweel removed, alef variants folded) so the Arabic search finds hamza/no-hamza spellings.
- **EN/AR, light/dark:** logical properties only; chevron, handle and highlight bar mirror; the popover opens from the inline-start edge. Colours are tokens (`--tint`, `--input-border`, `--scrim`, `--color-primary`); no new tokens.

### ARIA
- **Select-only (<= 7 options):** the trigger is `role="combobox"` (`aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` the listbox, `aria-labelledby` the field label plus its own value so it reads "Show, All activity"). It keeps focus; `aria-activedescendant` on it points at the highlighted option.
- **Searchable:** the same trigger opens the panel and focus moves to the search `<input role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls aria-activedescendant aria-label="Search Category">`. On close, focus returns to the trigger.
- **List:** `<ul role="listbox" aria-labelledby=label>`; items `role="option"`, `aria-selected` on the chosen one, `aria-disabled` on unavailable ones, stable ids. The clear and close buttons have labels. The prototype keeps a `role="status"` count line.
- A hidden `<input>` holds the value (the build can hold it in the component and call `onChange`).

### Keys
Closed: Down, Up, Enter or Space open; a printable key opens (searchable: starts the search with that character; select-only: jumps to the next option starting with it). Open: type to filter (searchable) or jump by first letter (select-only); Up/Down move the highlight (skip disabled); Home/End first/last option (in a search box they move the caret, so use Ctrl or Cmd with Home/End there); Enter picks the highlighted option (never submits the surrounding form); Esc closes, keeps the selection, returns focus to the trigger, and does not close an enclosing dialog; Tab closes and moves on (no selection change). Mouse: hover sets the highlight, click picks.

### Per call site
| Where | Control | Notes |
|---|---|---|
| Transactions filters: Show (6) | combobox, no search | |
| Category (all categories + All) | combobox, search | colour tile with icon lead; switched-off categories stay with a "Disabled" chip |
| Account | combobox, search only if more than 7 | today 2 accounts, so select-only |
| Tag (All, No tag, tags) | combobox, search when more than 7 | colour dot lead; off tags get a chip |
| Add cash dialog: category | combobox, search | placeholder "Choose"; lead shows the picked category; off categories are excluded (unchanged rule) |
| Review: per-merchant, rule and bulk category | combobox, search | the old preview chip under the field goes away (the field's lead is the preview); "nothing chosen" marks the field `aria-invalid` and focuses it |
| Transaction detail category (032) | combobox, search | first option "Automatic" |
| Settings default currency (2 options) | **segmented control**, not a combobox | |
| Month picker | keep prev/next arrows; the month name is a combobox trigger listing the months | borderless, bold, centred |
| Theme, language | stay segmented | |

### Build notes (for 064)
- One component in `web/`; call sites pass options (`{value, label, searchText, lead, chip, disabled}`), placeholder, label, selected value and `onChange`. No text or data fetching inside it. Build with `h()`/`ico()`; set colours with `style.setProperty('--c', ...)`, no `innerHTML`, no inline `style=`. The prototype uses template strings and inline `--c`: do not copy that.
- The popover inside a `<dialog>` is clipped by the dialog's scroll area in the prototype; the build should render the panel in the top layer (native `popover`, or a portal into the dialog) and flip upward when there is no room.
- The sheet should lock page scroll and, on touch devices, may skip auto-focusing the search box so the keyboard does not cover the list (open question; prototype focuses it).
- Open question for the owner: Home/End in a search box move the caret (standard text behaviour); the list jump uses Ctrl or Cmd plus Home/End. OK?
