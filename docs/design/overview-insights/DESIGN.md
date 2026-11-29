# Overview insights: left to spend today, months in USD, spending heatmap (task 121)

**Approval:** approved by delegation 2026-11-29 (owner waived review: "continue until you finish everything, don't wait for my approval or review"). Approved: this document and `prototype.html`. Build tasks may depend on it.

Files: `prototype.html` (open from disk; tokens from `assets/design-tokens.css`; the state bar at the top is prototype-only, do not build it). Visual system is the approved dashboard design (`docs/design/dashboard/DESIGN.md`): 1px-bordered cards, radius 16, no shadows, Plex fonts, amounts in Plex Mono, logical CSS properties only. No new tokens.

## Where the cards sit, and how future cards join
Overview order, top to bottom: hero (spent, forecast), salary and left, notices, **insight cards**, charts, spending by category, what counts, money moving.

Insight cards form one ordered list, rendered as a 1-column stack on mobile and a 2-column grid from 900px (heatmap is full width). The order is data, not layout: a single array in the Overview screen, `[left_today, usd_view, heatmap, cash_check, letter, regret, fees]`. A future card joins by adding one entry (flag name plus a render function that returns a card or nothing) at the position the owner picks, normally the end. Most urgent, actionable cards come first (what can I spend today), reference cards later. Each card is the one shared card component; the heatmap and the USD table are shared chart/table components, not screen-local markup.

## Flags
| Card | Flag | Flag off |
|---|---|---|
| Left to spend today | `left_today` | Card not rendered, no placeholder, no gap |
| Months in USD | `usd_view` | Not rendered |
| Spending heatmap | `heatmap` | Not rendered |

If all flags are off the insight section is not rendered at all (no heading, no spacing).

## 1. Left to spend today (`left_today`)
- **Meaning of budget (decided with the owner):** sum of the categories' monthly budgets (047 field) minus this month's spending in those categories only, divided by days left including today. Categories without a budget are left out of both numbers. Salary is not used.
- Big figure: `EGP 745.45 per day`. Under it: "Remaining budget spread over 11 days left, today included.", a progress bar (spent / budgets), the line "Budgets EGP X, spent in those categories EGP Y", and "Spent today: EGP Z".
- Today's spending is part of the month spending, so the daily figure is stable through the day only if computed from the start of today: build rule, remaining at the start of today (month spent minus today's spend) divided by days left. Default chosen: yes, so the number does not shrink while the user spends.
- Over budget (remaining <= 0): error-tinted notice with icon "You are over your monthly budgets. Nothing is left to spend." No negative per-day figure.
- Last day of month: days left = 1, the figure is the whole remainder.
- No budgets set: info notice "No budgets set" with a "Set a budget" button to Settings, Categories.
- Currency follows the default-currency setting (014) like the rest of Overview.

## 2. Months in USD (`usd_view`)
- Table of the last 3-4 months: Month, EGP spent, Rate (EGP per 1 USD), USD. Uses stored rates (Settings rates table); no live lookup.
- **Estimated rate marking:** a month with no stored rate of its own uses the latest stored rate and its USD cell gets a gold-tinted chip "Estimated rate" (text, not colour only) with a tooltip and a footnote line explaining it. Closed months with a stored rate show no chip.
- A month with no rate at all (nothing stored before it): USD cell shows chip "No rate" and a link "Add a rate in Settings"; the month is never converted with an invented rate.
- USD charges already carry their own rate; this card converts the month total only, and is a view, it changes no stored data.

## 3. Spending heatmap (`heatmap`)
- Calendar of the selected month, Monday first (Arabic: mirrored by `dir`; weekday names localised). One button per day: day number plus a mark row. Days after today are dimmed and disabled. Today has a solid outline.
- **Colour scale, colour-blind safe:** a single hue (brand teal) in four lightness steps, plus "no spend" as a dashed empty outline. Level is never colour alone: every cell also shows 0 to 4 square marks (`·`, then one to four `▪`), the day number is always visible, and the legend states the thresholds (0 / under 100 / under 300 / under 700 / 700+). Single-hue lightness is safe for all common colour-vision types. Text on the darkest step uses the on-primary token (contrast checked by token pairing: on-primary on primary is the brand button pair, >= 4.5:1).
- Thresholds above are made-up defaults; the build should derive them from the user's data (quartiles of non-zero days) so the scale stays useful, and show the actual cut-offs in the legend.
- **Text values:** each cell has `aria-label` "Nov 12: EGP 1,250.00"; tapping or pressing Enter shows the same text in a live region under the grid (touch has no hover). A "Show as table" toggle (button, `aria-pressed`) swaps the grid for a Day / Spent table. Default view: calendar.
- **Streaks:** two figures above the grid: "No-spend streak now" (consecutive zero days ending today; 0 if today has spending) and "Longest this month". Arabic and English both use plain "N days".
- Month picker of Overview drives it. A closed month shows every day; the current month stops at today.
- Keyboard: Tab reaches each day (build may switch to a roving grid with arrow keys, an enhancement, not required). Target size: cell min 44px high at 375px (7 columns of ~44px fit).

## States (all three cards)
- **Loading:** skeleton card, `role=status`, labelled "Loading".
- **Empty:** no spending in the month: one info notice "No spending in November yet" replaces the cards (the budget card is still meaningful when budgets exist, so empty applies when there are no expenses and no budgets).
- **Error:** one alert notice "Could not load the insights" with "Try again". Other Overview parts are unaffected.
- **Flag off:** nothing shown (see Flags).
- **Long content:** USD table wraps in the card, never scrolls the page; amounts are bidi-isolated.

## Language, theme, accessibility
- EN and AR, RTL via `dir`; Western digits; amounts `1,234.50 ج.م` in Arabic. Light and dark use the dashboard's derived semantic colours. Each card is a `section` labelled by its heading. Contrast >= 4.5:1; focus ring 3px; targets >= 44px (calendar cells, buttons); reduced motion disables the skeleton pulse.

## Defaults chosen for open questions (owner waived review)
- Daily figure uses remaining at start of today (stable through the day).
- Heatmap thresholds from data quartiles; static thresholds only in the prototype.
- Calendar is the default heatmap view; table is one toggle away.
- Insight order as above; future cards append at the end.
- Estimated = latest stored rate reused for a month without its own rate.

## Data needed (for the build task)
`categories.monthly_budget` (047), per-category month spend, per-day expense totals for the month (from `v_transactions`, expenses only), stored FX rates by month (Settings rates). No schema change expected; flags are read from the existing feature-flag store.

## Prototype checks
`node --check` on the script passes. Not click-tested in a browser (none available): needs a human pass on 375 and 1280 px, RTL and dark.
