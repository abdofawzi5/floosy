# Smart data: smarter defaults and insights from data we already have (task 224)

**Approved:** 2026-12-01 — owner approved in chat (relayed by the main session). Picks 1, 2 and 3 as ranked; duplicates stay in the backlog. Pick 1: the picker is prefilled with "Suggested: like X"; Assign is still needed; no bulk "Assign suggested" button. Pick 2: lines inside Overview "Needs a look"; thresholds as proposed (1.5x, at least EGP 1,000.00 more, from day 7, at most 2 lines); flag `unusual_spend` via migration 023 with a Settings > Features switch. Picks 1 and 3 ship without a flag; before day 7 the forecast uses last month's day-to-day pace. Build tasks: 225 (pick 1), 226 (pick 2), 227 (pick 3).

**Status: approved.** Questions 1 to 5 below are answered by the line above.

Files: this proposal, and `prototype.html` (with `prototype.css`, `prototype.js`) for the picks that change the UI. The prototype loads `web/tokens.css` and the app fonts from the repo. It has no inline script or style, and it makes no network calls. Its CSP is the app's CSP without `connect-src`. All names and amounts in this folder are made up.

How this was assessed: from the code, the schema (`supabase/migrations/*.sql`) and the existing calculations. I had no database access. Where a pick needs a check against real data, the exact read-only aggregate SQL is under "Validation SQL". The manager runs it later. It returns counts and percentages only, never merchants, amounts or SMS text.

## What already exists (not proposed again)
| Smart feature | Where |
|---|---|
| Recurring-charge detection (monthly/yearly, price change, stopped, failing) | `mac-sync/analyze.py` `detect_subscriptions`, run by `sync.py` `subscriptions()`; written to `subscriptions` on every sync |
| Subscription alerts (price rise, new, back after a gap) and cancel candidates | `web/screens/sub-watch-calc.js` (flag `sub_watch`) |
| Owner links: name, plan, cycle, next renewal, app logo | `subscription_links` (021), logos (022) |
| Subscriptions "What you pay" summary and "Renewing in the next 7 days" | `web/screens/sub-summary-calc.js`, `subscriptions.js` |
| Straight-line month-end forecast ("On pace for …") and pace chart | `overview-calc.js` `forecast()`, `chart-trend-calc.js` `paceLine()` |
| Left to spend today against budgets | `left-today-calc.js` (flag `left_today`) |
| Rule pattern check in Review ("Make a rule") | `web/screens/review-groups.js` `rulePattern()` |
| Claude-assisted categorising on request | `.claude/skills/categorise` (MCP `review_inbox`, `add_rule`, …) |
| Statement rows matched against existing rows | `mcp-server/statement_match.py` |
| Insight cards (check-in, heatmap, cash check, fees, letter, worth it, USD view) | `overview-insights.js`, flags in `web/data.js` `FLAGS` |

## Ranked ideas
Value: how much it helps the owner each month. Effort: S = one calc + a small UI change, no migration; M = a migration or several files; L = new pipeline or new infrastructure. Ranked by value for the effort.

| # | Idea | Value | Effort | Data needed | Runs in | Privacy note |
|---|---|---|---|---|---|---|
| 1 | **Category suggestions in Review** | High | S | `merchants (id, category_id, category_source)`, `v_review` | web calc | Browser only; reads the owner's own rows under RLS; nothing new stored |
| 2 | **Unusual spending lines** (a category is well above its usual level by this day of the month) | High | S to M (one migration: a new flag key) | `v_spending` rows of this month and the 3 months before | web calc | Browser only; nothing new stored |
| 3 | **Steadier month-end forecast** (fixed charges counted once, plus renewals still to come) | Medium | M (3 web files, no migration) | `v_monthly_totals`, `v_spending` of the month, `subscriptions`, `subscription_links`, latest rate | web calc | Browser only |
| 4 | Possible duplicate charges (bank charged twice, or a manual row that repeats a bank row) | Medium (money at stake, but rare) | M (a "not a duplicate" mark needs a column or table, so a migration and a grant) | `v_transactions` | web calc + migration | A dismissal is stored per transaction |
| 5 | Budget suggestion from history ("Suggest: middle of the last 3 months") in the category dialog | Medium | S | `v_monthly_summary` | web calc | Browser only |
| 6 | Smarter defaults in "Add expense": category and account from the last row with the same title | Medium-low | S | `v_transactions` manual rows | web calc | Browser only |
| 7 | Merchant name cleanup suggestions (strip processor prefix, store numbers, title case) | Low-medium (looks only) | S as an MCP skill (needs a `set_merchant_name` tool, M) | `merchants` | MCP skill, owner approves each write | Claude sees merchant ids, as the categorise skill already does |
| 8 | Renewal reminders outside the app (calendar file, or "what renews this week" in the MCP) | Low-medium (the 7-day list already covers in-app) | M (calendar file) to L (push: no notification service exists) | `subscriptions`, `subscription_links` | MCP skill or web download | A calendar file holds names and prices; it leaves the app only when the owner saves it |
| 9 | A first charge at a new merchant above a size limit | Low-medium | S | `v_transactions` | web calc | Browser only |
| 10 | Recurring detection for manual and statement rows | Low (most recurring charges arrive by SMS) | L (the detector runs on the Mac over local SMS; it would need database reads or a SQL port) | `transactions` where `source <> 'sms'` | sync or SQL view | Sync would read more rows from the database |

## Recommended picks
1. **Category suggestions in Review** (pick 1). Review is the main chore and the redesign made it a compact list. Most uncategorised merchants are a new branch or terminal of a merchant that already has a category (FRESHMART 0231 next to FRESHMART 0112). The key function exists in the approved review-groups design. No migration, no new table, one tap still decides.
2. **Unusual spending lines** (pick 2). It answers "why is this month high?" without opening charts. It reuses the hero's "by this day last month" idea per category and lands in the existing "Needs a look" card. The only schema work is one flag key.
3. **Steadier month-end forecast** (pick 3). "On pace for …" is the second number on the hero. Today it is a straight line, so an installment or yearly plan charged on day 2 can make the forecast double. The fix uses data already loaded, and a "How is this worked out?" disclosure makes it auditable.

Why not duplicates (idea 4) now: real double charges are rare, and a false alarm needs a stored dismissal (migration plus grant). Run "Validation SQL D". If it finds more than a few pairs a year, swap it in for pick 3.

Parallel work: pick 1 touches `web/data.js` (merchant select) and `web/screens/review.js`. Pick 2 touches `web/data.js` (FLAGS), `web/screens/overview.js` and a migration. Pick 3 touches `overview-calc.js`, `overview.js` and `overview-charts-trend.js`. So **picks 1 and 3 can run in parallel; pick 2 runs after both** (it shares `data.js` with 1 and `overview.js` with 3).

---

## Pick 1: Category suggestions in Review
**What the owner sees.** In Review, a merchant row whose name looks like an already-categorised merchant has its category picker filled in with that category. Under the meta line a quiet line says "Suggested: like FRESHMART 0112" (icon plus words, no colour fill). The owner checks it and presses Assign, or picks another category. Rows with no confident match look as they do today.

**Rule (pure, `web/screens/review-suggest-calc.js`).**
1. `keyOf(id)`: the review-groups key (`docs/design/review-groups/groups.js`): strip a processor prefix (`PAYPAL *`, `SQ *`, `SP *`, `GOOGLE *`); upper-case; digits, punctuation, symbols and `_` become spaces; take the first word of 3+ letters that is not `WWW HTTP HTTPS COM THE`; a generic first word (`SHOP STORE MARKET MALL PAY PAYMENT ONLINE BANK ATM POS EGYPT CAIRO GIZA`) gives no key. Letters of any script count.
2. Known merchants are those with a category other than `uncategorised`, and the category is enabled (`pickable`).
3. For a Review merchant with key K, look at the known merchants with key K. Suggest their category when **at least 80%** of them share it (one known merchant = 100%). Otherwise suggest nothing.
4. The "like" name is the known merchant with that key and category, first by name order; shown with `merchantName()` in `<bdi>`.

Made-up examples:
| Review merchant | Known merchants with the same key | Suggestion |
|---|---|---|
| FRESHMART 0231 | FRESHMART 0112 (Groceries), FRESHMART 0877 (Groceries) | Groceries, like FRESHMART 0112 |
| PAYPAL *STREAMLY | STREAMLY.COM (Subscriptions) | Subscriptions, like STREAMLY.COM |
| QUICKFUEL 12 | QUICKFUEL 3 (Transport), QUICKFUEL 9 (Car) | none (50%) |
| MARKET 24 | (generic word) | none |

**Data.** `web/data.js` `load()` adds `category_id` to its `merchants` select (one column; it already selects `id, display_name`). No schema change, no RLS change.

**UI (fits the approved redesign, Review section).** Shared `combobox` with `value` set to the suggestion. One extra meta line under the merchant meta: `ico('sparkle')` + "Suggested: like <bdi>FRESHMART 0112</bdi>" in `--color-text-muted`, caption size. The combobox's hidden label becomes "Category for FRESHMART 0231, suggested Groceries". When the owner changes the picker, the "Suggested" line goes away. Assign, bulk bar, toast and no-undo behaviour are unchanged. The bulk bar does **not** apply suggestions (question 2).

**States.** Loading, empty ("All caught up"), error: unchanged from the redesign. No suggestions for any row: the screen looks as it does today. A suggested category that was disabled in the meantime: no suggestion.

**Acceptance criteria draft (copy into 225).**
- [ ] `review-suggest-calc.js` exports `keyOf(id)` and `suggest(inboxIds, knownMerchants)` → `Map(id → {category_id, likeId})`, pure, with a self-check and tests on made-up ids: the 4 examples above, Arabic letters, a processor prefix, a disabled category, and the empty inputs.
- [ ] `load()` selects `id, display_name, category_id` from `merchants`; no other screen changes behaviour.
- [ ] A suggested row opens with the shared combobox set to the suggestion and shows "Suggested: like <name>" (EN and AR), with the name bidi-isolated; the combobox's accessible name includes "suggested <category>".
- [ ] Changing the picker removes the line. Assign behaves exactly as today (toast, row removed, focus to the next row, no Undo).
- [ ] A row with no suggestion is unchanged. The bulk bar never applies suggestions.
- [ ] No migration, no new component (reuses `combobox`, `ico`, `bidi`).
- [ ] `node --test web/tests/` passes.

## Pick 2: Unusual spending lines
**What the owner sees.** In Overview "Needs a look", up to 2 lines like "Eating out is higher than usual" with "EGP 3,420.00 so far · usually about EGP 1,900.00 by day 18". A tap opens Transactions filtered to that category and month. In a closed month the line says "was higher than usual" and compares whole months. Behind a new feature flag, `unusual_spend` ("Unusual spending").

**Rule (pure, `web/screens/unusual-calc.js`).**
- Input: `v_spending` rows of the selected month and the 3 months before (`occurred_at`, `category_id`, `spend_amount`), the day D (today's Cairo day for the current month, the last day for a closed month), and the category list.
- `cur` = this month's spend in the category up to day D. For each of the 3 previous months, `base` = its spend up to day min(D, days in that month). `usual` = the median of those 3 bases (a month with no spend counts as 0).
- Show a line when **all** hold: D ≥ 7; at least 2 of the 3 previous months have spending in that category; `cur ≥ 1.5 × usual`; `cur − usual ≥ EGP 1,000`. Uncategorised and installment-type categories are skipped (installments are fixed).
- At most 2 lines, largest `cur − usual` first. "Needs a look" keeps its cap of 3 rows; the existing rows (merchants to categorise, rates waiting) come first, and unusual lines fill the rest.
- Pending USD rows (`spend_amount` null) are left out of both sides. The line does not claim to include them.
- Constants (`1.5`, `1000`, day `7`, `3` months) live in one exported `UNUSUAL` object, like `WATCH` in `sub-watch-calc.js`.

Made-up example (day 18 of November): Eating out `cur` 3,420.00; by day 18, Aug 1,750.00, Sep 1,900.00, Oct 2,300.00, so `usual` 1,900.00. 3,420 ≥ 2,850 and 1,520 ≥ 1,000, so it is shown.

**Data.** One extra read: `v_spending` `occurred_at, category_id, spend_amount` from the first day of month−3 to the end of the month (a few hundred rows). Only when the flag is on.

**Schema.** Migration `023_unusual_spend_flag.sql`: `create or replace function public.valid_features` with the 012 list plus `unusual_spend`. Nothing else. `FLAGS` in `web/data.js` gets `unusual_spend` with EN/AR name and description ("Points out categories that are well above their usual level for this point in the month. Needs 2 months of history.").

**UI.** Shared `listRow` inside the existing "Needs a look" card: lead `ico('up')` (existing sprite icon), title "<Category> is higher than usual" (closed month: "was higher than usual"), meta "<money> so far · usually about <money> by day <D>" (closed: "<money> · usually about <money> a month"), chevron end. One accessible name with both amounts. Neutral icon colour: spending more is not an error, so no red and no warning colour (ui-ux-standards §5 "calm tone").

**States.** Flag off: nothing. Fewer than 2 months of history, day < 7, or nothing unusual: no line (the card hides when it has no rows, as today). Loading/error: the Overview states, unchanged. The extra read fails: no lines, no error (an optional card must not break Overview, like `mountInsights`).

**Acceptance criteria draft (copy into 226).**
- [ ] Migration 023 only replaces `valid_features` to add `unusual_spend`; the self-check in the file shows the old keys still pass and an unknown key still fails.
- [ ] `FLAGS.unusual_spend` with EN/AR name and description; Settings > Features lists it.
- [ ] `unusual-calc.js` exports `UNUSUAL` and `unusualLines(rows, month, day, categories)` → `[{category_id, cur, usual, day, closed}]`, pure, with tests on made-up rows: the example above, day < 7, one month of history, a zero month inside the 3, a closed month, a pending USD row, installments skipped, the 2-line cap, ties.
- [ ] Overview shows the lines in "Needs a look" only when the flag is on, after the existing rows, total rows ≤ 3; a tap goes to `#transactions?cat=<id>&month=<month>`.
- [ ] Copy in EN and AR; amounts via `moneyNode`; no colour-only meaning.
- [ ] A failed extra read hides the lines and leaves Overview working.
- [ ] `node --test web/tests/` passes.

## Pick 3: Steadier month-end forecast
**What the owner sees.** The hero's "On pace for EGP …" uses a steadier number. A text button "How is this worked out?" opens one disclosure with a small table: spent so far, still to come (named renewals), day-to-day pace × days left, and the forecast. The dashed forecast line in the pace chart ends at the same number.

**Rule (pure, in `overview-calc.js`, replacing `forecast()` callers).**
```
forecast = spent + toCome + rate × (daysInMonth − day)
fixed so far = subscriptions_egp + installments_egp of this month (v_monthly_totals, same definitions as today)
day-to-day so far = spent − fixed so far
rate = day-to-day so far / day            when day ≥ 7
     = last month's day-to-day / its days  when day < 7 and last month has data
     = day-to-day so far / day            otherwise
toCome = renewals due after today and on or before the month's last day, from active subscriptions
         (a link's amount/next_renewal when linked, else the detected row's; the same source table as
         the Subscriptions summary), USD converted at the latest saved rate
       + max(0, last month's installments_egp − this month's installments_egp so far)
```
- A USD renewal with no saved rate is not added; the disclosure shows it as "plus USD 9.99 (no rate yet)".
- A closed month has no forecast (as today). Day 0: no forecast (as today).
- `forecast` never goes below `spent`.

Made-up example (day 18 of 30): spent 14,860.00; fixed so far 4,620.00; day-to-day 10,240.00 → 568.89 a day × 12 days = 6,826.67; still to come 740.00 (3 renewals) → **22,426.67**. The straight line today says 24,766.67. On day 4 with an installment of 4,000.00 already charged, the straight line says 45,750.00; the steadier forecast says 20,160.00.

**UI.** In the hero line "On pace for <money> (day 18 of 30)", followed by the shared `disclosure` with a text button "How is this worked out?". The panel is a `dataTable` (caption "How the forecast is worked out"; numeric column end-aligned) and one caption line: "Day-to-day leaves out subscriptions and installments, so a big fixed charge early in the month does not inflate the forecast." Before day 7 an extra line: "Until day 7 the day-to-day pace is October's (EGP 500.00 a day)." No new component.

**States.** Current month: as above. Closed month: "closed" (unchanged, no disclosure). No subscriptions data: `toCome` = installments part only; the row "Still to come" shows 0.00. USD view: every figure is converted by the existing `convert()`.

**Acceptance criteria draft (copy into 227).**
- [ ] `overview-calc.js` exports `steadyForecast({spent, fixed, day, daysInMonth, prev, toCome})` → `{value, rate, earlyPace, parts}` and `renewalsToCome(subs, links, today, monthEnd, rate)` → `{egp, pendingUsd, items}`, pure, with tests on made-up data: the two examples above, day < 7 with and without a last month, a closed month, a pending USD renewal, a stopped subscription left out, a linked renewal overriding the detected date, forecast ≥ spent.
- [ ] The hero and the pace chart's dashed line use the same value; the old straight-line `forecast()` is removed if nothing else calls it.
- [ ] "How is this worked out?" disclosure with the table and captions in EN and AR, amounts via `moneyNode`, the panel reachable by keyboard, chevron flips in RTL.
- [ ] USD view converts every figure in the table.
- [ ] `node --test web/tests/` passes.

---

## Backlog (not picked; kept for later)
4. **Possible duplicate charges.** Rule: two bank charges with the same merchant, currency and amount within 1 hour; or a manual row and a bank row with the same currency and amount within 2 days. Show in "Needs a look" and as a Transactions chip "Possible duplicate"; actions "Hide this one" (020 `hidden` exists) and "Not a duplicate" (needs `transactions.not_duplicate boolean` with an update grant: a migration). Check Validation SQL D first.
5. **Budget suggestion.** In the category dialog's budget field, a text button "Use EGP X (middle of the last 3 months)". Median of `v_monthly_summary.spent_egp` over the 3 closed months before this one. No migration.
6. **Add-expense defaults.** When the owner types a title that matches an earlier manual row, preselect that row's category and account (shown, not hidden; the owner can change it).
7. **Merchant name cleanup.** An MCP skill like `categorise`: propose display names from ids, owner approves, a new `set_merchant_name` tool writes. Needs a security review of the new tool.
8. **Renewal reminders outside the app.** A "Download calendar file" button on Subscriptions (an `.ics` built in the browser, renewals of the next 90 days), or a skill answer "what renews this week". Push reminders need a notification service (not in the stack).
9. **First charge at a new merchant above a limit.** A line in "Needs a look" for the first charge at a merchant that is over, say, EGP 2,000.00.
10. **Recurring detection for manual and statement rows.** Port `detect_subscriptions` to SQL, or have the sync read non-SMS rows. Only if statement imports become regular.

## Validation SQL (read-only, aggregates only; the manager runs these)
Each query returns counts or percentages only. Run in the SQL editor or via MCP `execute_sql`. None writes.

**A. Pick 1: how often a suggestion exists and how often it would be right** (leave-one-out on merchants that already have a category).
```sql
with k as (
  select m.id, m.category_id,
         (select w from unnest(regexp_split_to_array(btrim(regexp_replace(
                    upper(regexp_replace(m.id, '^(PAYPAL|SQ|SP|GOOGLE)\s*\*\s*', '', 'i')),
                    '[^[:alpha:]]+', ' ', 'g')), '\s+')) with ordinality u(w, i)
          where char_length(w) >= 3 and w not in ('WWW','HTTP','HTTPS','COM','THE')
          order by i limit 1) as key
  from public.merchants m),
g as (select * from k where key is not null
        and key not in ('SHOP','STORE','MARKET','MALL','PAY','PAYMENT','ONLINE','BANK','ATM','POS','EGYPT','CAIRO','GIZA')),
lab as (select * from g where category_id <> 'uncategorised'),
loo as (
  select a.id, a.category_id,
         (select b.category_id from lab b where b.key = a.key and b.id <> a.id
          group by b.category_id
          having count(*) >= 0.8 * (select count(*) from lab c where c.key = a.key and c.id <> a.id)
          order by count(*) desc limit 1) as pred
  from lab a)
select count(*)                                   as categorised_merchants,
       count(*) filter (where pred is not null)   as would_get_a_suggestion,
       count(*) filter (where pred = category_id) as suggestion_right,
       (select count(*) from public.v_review r join g on g.id = r.merchant_id
         where exists (select 1 from lab where lab.key = g.key)) as review_rows_with_a_match,
       (select count(*) from public.v_review)     as review_rows
from loo;
```
Go if `suggestion_right / would_get_a_suggestion` is at least 90% and `review_rows_with_a_match` is above 0 (or was above 0 in past months).

**B. Pick 2: how often a line would show** (per check day; 31 = a closed month).
```sql
with d as (
  select v.month, c.id as category_id, c.type,
         extract(day from v.occurred_at at time zone 'Africa/Cairo')::int as day, v.spend_amount
  from public.v_transactions v join public.categories c on c.id = v.category_id
  where c.type = 'expense' and c.id <> 'uncategorised' and v.spend_amount is not null and v.spend_amount <> 0),
months as (select distinct month from d),
cats as (select distinct category_id from d),
cut as (select unnest(array[7, 14, 21, 31]) as upto),
grid as (
  select mo.month, ca.category_id, cu.upto,
         coalesce(sum(d.spend_amount) filter (where d.day <= cu.upto), 0) as amt,
         coalesce(sum(d.spend_amount), 0) as whole
  from months mo cross join cats ca cross join cut cu
  left join d on d.month = mo.month and d.category_id = ca.category_id
  group by 1, 2, 3),
prev as (
  select g.*, p.amt as p_amt, p.whole as p_whole
  from grid g join grid p on p.category_id = g.category_id and p.upto = g.upto
   and p.month in (to_char(to_date(g.month, 'YYYY-MM') - interval '1 month', 'YYYY-MM'),
                   to_char(to_date(g.month, 'YYYY-MM') - interval '2 month', 'YYYY-MM'),
                   to_char(to_date(g.month, 'YYYY-MM') - interval '3 month', 'YYYY-MM'))),
cmp as (
  select month, category_id, upto, amt,
         percentile_cont(0.5) within group (order by p_amt) as usual,
         count(*) filter (where p_whole > 0) as months_with_spend
  from prev group by month, category_id, upto, amt)
select upto as check_day,
       count(distinct month) as months_checked,
       count(*) filter (where months_with_spend >= 2 and amt >= 1.5 * usual and amt - usual >= 1000) as lines,
       round(count(*) filter (where months_with_spend >= 2 and amt >= 1.5 * usual and amt - usual >= 1000)::numeric
             / nullif(count(distinct month), 0), 2) as lines_per_month
from cmp
where month < to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM')
group by upto order by upto;
```
Go if `lines_per_month` is between about 0.3 and 2. Above 2: raise the 1.5 or the 1,000 threshold. Below 0.3: the feature rarely speaks; lower them. A missing month (no spending at all) is not counted as a zero month here; the web calc counts it as 0. That is fine for this check.

**C. Pick 3: forecast error, straight line vs steadier** (closed months; "still to come" uses the subscription spend that really came after the check day, a stand-in for the renewal dates).
```sql
with d as (
  select v.month,
         extract(day from v.occurred_at at time zone 'Africa/Cairo')::int as day,
         v.spend_amount as amt,
         case when c.type = 'installment' then 'inst'
              when v.category_id in ('subscriptions', 'dev_tools') then 'sub' else 'var' end as part
  from public.v_transactions v join public.categories c on c.id = v.category_id
  where c.type in ('expense', 'installment') and v.spend_amount is not null and v.spend_amount <> 0),
mo as (
  select month,
         extract(day from (to_date(month, 'YYYY-MM') + interval '1 month - 1 day'))::int as dim,
         sum(amt) as actual,
         coalesce(sum(amt) filter (where part = 'inst'), 0) as inst_all,
         coalesce(sum(amt) filter (where part = 'var'), 0) as var_all
  from d group by month),
cut as (select unnest(array[4, 7, 10, 15]) as day),
f as (
  select mo.month, cut.day, mo.dim, mo.actual,
         coalesce(sum(d.amt) filter (where d.day <= cut.day), 0) as spent,
         coalesce(sum(d.amt) filter (where d.day <= cut.day and d.part = 'inst'), 0) as inst_so_far,
         coalesce(sum(d.amt) filter (where d.day <= cut.day and d.part = 'var'), 0) as var_so_far,
         coalesce(sum(d.amt) filter (where d.day > cut.day and d.part = 'sub'), 0) as subs_to_come,
         (select p.inst_all from mo p where p.month = to_char(to_date(mo.month, 'YYYY-MM') - interval '1 month', 'YYYY-MM')) as prev_inst,
         (select p.var_all / p.dim from mo p where p.month = to_char(to_date(mo.month, 'YYYY-MM') - interval '1 month', 'YYYY-MM')) as prev_rate
  from mo cross join cut
  left join d on d.month = mo.month
  where mo.month < to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM')
  group by mo.month, cut.day, mo.dim, mo.actual)
select day as check_day,
       count(*) as months,
       round(avg(abs(spent / day * dim - actual) / nullif(actual, 0)) * 100, 1) as straight_error_pct,
       round(avg(abs(spent + subs_to_come + greatest(coalesce(prev_inst, 0) - inst_so_far, 0)
                     + (case when day < 7 and prev_rate is not null then prev_rate else var_so_far / day end) * (dim - day)
                     - actual) / nullif(actual, 0)) * 100, 1) as steadier_error_pct
from f group by day order by day;
```
Go if `steadier_error_pct` is lower than `straight_error_pct` on days 4, 7 and 10.

**D. Backlog 4: how many possible duplicates exist.**
```sql
select
  (select count(*) from public.v_transactions a join public.v_transactions b
     on a.id < b.id and a.source = 'sms' and b.source = 'sms' and a.kind = 'charge' and b.kind = 'charge'
    and a.merchant_id = b.merchant_id and a.currency = b.currency and a.amount = b.amount
    and abs(extract(epoch from a.occurred_at - b.occurred_at)) <= 3600) as bank_pairs_within_1h,
  (select count(*) from public.v_transactions a join public.v_transactions b
     on a.source = 'manual' and b.source = 'sms' and b.kind = 'charge'
    and a.currency = b.currency and a.amount = b.amount
    and abs(extract(epoch from a.occurred_at - b.occurred_at)) <= 2 * 86400) as manual_vs_bank_within_2d,
  (select count(distinct month) from public.v_transactions) as months;
```
Swap backlog 4 in for pick 3 if the pairs come to more than about 3 a year.

## Questions for the owner
1. **Picks.** Approve picks 1, 2 and 3 as ranked? Or swap pick 3 for "possible duplicates" (backlog 4)?
2. **Pick 1, prefill or hint.** Default: the picker is **filled in** with the suggestion, and Assign is still one deliberate press (Review has no Undo). The alternative: leave the picker empty and show "Suggested: Groceries" with a "Use" button. Also, should the bulk bar get "Assign suggested (N)"? Default: no.
3. **Pick 1 and 3 without a flag.** Default: no feature flag. Pick 1 only fills in an existing control; pick 3 changes a number that already exists and explains it. Flags need a migration each. OK?
4. **Pick 2 thresholds and place.** Default: 1.5× the usual level and at least EGP 1,000.00 more, from day 7, at most 2 lines, inside "Needs a look". OK, or show it as an insight card under "More detail" instead?
5. **Pick 3 early-month rule.** Default: before day 7 use last month's day-to-day pace. OK?

## Validation results (run 2026-12-01, counts only)
- **A, Review suggestions:** 215 of 475 categorised merchants would get a suggestion; 207 of those (96%) match the category the owner chose. 214 of 396 Review rows (54%) would get a suggestion.
- **B, Unusual spending:** over 42 closed months, 1.19 lines a month at day 7, 1.86 at day 14, 1.93 at day 21 and 2.14 at month end. The cap of 2 lines fits.
- **C, Forecast error (average, 43 months):** day 4: straight 80.2%, steadier 41.3%. Day 7: 69.3% vs 47.2%. Day 10: 55.7% vs 46.1%. Day 15: 35.8% vs 33.2%.
- **D, Duplicates:** 123 pairs of bank charges with the same merchant, currency and amount within 1 hour over 43 months (about 34 a year); 0 manual rows matching a bank charge within 2 days. Not checked how many of the 123 are real repeats (two purchases) rather than double charges.
