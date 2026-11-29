# Weekly check-in and "worth it?" rating (task 120)

**Approved by delegation 2026-11-29 (owner waived review).** Approved: the weekly check-in flow, the worth-it rating (check-in card, transaction detail), and the regret-spending view (Overview card and check-in summary). Builds: tasks that depend on 120 (114 migration, then web tasks). Open questions below were answered with the defaults stated.

Files: `prototype.html`, `checkin.css`, `checkin.js` (open from disk; extends `../dashboard/prototype.css`). The dashed PROTOTYPE bar (language, theme, width 375/full, screen, state, both flags, reset) is prototype-only; do not build it. Query params for screenshots: `?w=375&lang=ar&theme=dark&screen=checkin&phase=cards|summary&state=loading|empty|error|done&flags=off`.

## Design system
Reuses the approved dashboard system (`docs/design/dashboard/DESIGN.md`): tokens only, 1px cards, radius 16/12, Plex fonts, mono tabular amounts, no emoji. No new tokens, no new colour. `ui-ux-pro-max` not run: brand and system are fixed.
**Emoji note:** the task says thumbs up/down; the system forbids emoji, so the rating uses the Lucide `thumbs-up` / `thumbs-down` icons with text ("Worth it" / "Not worth it"). Selected state = filled tint + 2px border + check mark + text (never colour alone).

## Flags
- `checkin` off: no Overview prompt, no nav item, no screen. `#checkin` redirects to Overview. Nothing is shown.
- `worth_it` off: no rating controls anywhere (check-in card, detail, summary count), no Regret card, no "Rating" filter. Ratings already stored are kept, just hidden.
- Independent: `checkin` on + `worth_it` off = check-in without rating. `worth_it` on + `checkin` off = rating in detail and Regret card on Overview only.

## Week definition (matches 114 / migration 013)
**Week starts Saturday, ends Friday, Cairo date** (`checkins.week_start` = the Saturday). Example: Sat 21 to Fri 27 Nov 2026. No deviation from the manager's note.
- The check-in is **due from Friday** of the week it covers (the week ends that day) and stays open until the next Thursday. If not done by then, that week is missed: the streak resets and the new week becomes due on Friday.
- The target week is always the latest week whose Friday is today or earlier. No "this week so far" mode (YAGNI).
- A week with **no spending** needs no check-in: shown as done, streak continues.
- Streak = consecutive done weeks (a `checkins` row with `done_at`). Shown as "3-week streak" with a flame icon (text always present).

## Flow
1. Overview prompt card "Your weekly check-in is ready" (Due chip, count, "about 3 minutes", streak, **Start check-in**). Desktop sidebar also gets a "Check-in" item with a "Due" dot; mobile bottom tabs stay at 4 (no 5th tab; the prompt card is the entry). After a week is done the card turns into "Checked in for Sat 21 to Fri 27 Nov" with the streak and the next date.
2. Intro: week range, one line of help, chips (N transactions, "N need a category", streak), **Start check-in** / **Continue**, "Not now".
3. Cards, one per transaction of the week. **Which:** expenses only (card, dollar, cash; not ATM, transfers, repayments, declined). **Order:** uncategorised first, then largest amount first (so the effort goes where it matters and a user who stops early has done the biggest items).
4. Card: category icon, merchant, date, big amount, category chip (or "Not sorted yet" warning), tags, "Category from your merchant rule" when unchanged, the **Worth it?** pair (if `worth_it`), then actions.
   - **Looks right** (primary): confirm and go to the next card. Uncategorised cards show "Choose a category first" instead, which opens the Change panel.
   - **Change:** inline panel with category and tag pickers (build: shared dropdown 063 for category, shared tag toggle chips for tags; the prototype shows quick picks). Picking applies immediately; **Done** confirms and advances.
   - **Skip:** leaves the transaction as it is, next card.
   - **Back (undo):** top-start button. Returns to the previous card and reverts its last answer (category, tags, rating, status). Disabled on card 1.
   - Rating is optional and independent: tap again to clear. Saves at once.
5. Progress: "3 of 9" plus a segmented bar (done, changed, skipped, current marked by outline) with `role=progressbar`; polite live region announces "3 of 9, Merchant".
6. **Summary**: Reviewed, Changed, Skipped, Not worth it (count and EGP total this week), streak (+1), a notice "N skipped" with **Review skipped**, the monthly **Regret spending** card, **Finish check-in**. Finish writes the `checkins` row (`reviewed`, `changed`), toasts "Check-in saved. 4-week streak." and returns to Overview.
7. **Resume after closing:** every Change and rating saves to the transaction at once, so nothing is lost. Which cards were already answered is kept on this device (localStorage, keyed by `week_start`); the prompt then reads "Continue your check-in, 5 left" and Continue opens the first unanswered card. No schema is needed for this (114 unchanged). If local state is lost the user simply goes through the cards again (confirming is idempotent).
8. Close (X) at any time returns to Overview; the prompt card shows Continue.

## Regret spending view ("not worth it", flag `worth_it`)
Month x category: ranked bars in the category colour (same look as "By category" on Overview), amount, "Purchases: N", total, button "See these in Transactions". Data = `v_monthly_regret` (114): sum of `amount_egp` where `worth_it = false`. Display currency follows Settings like the other Overview charts.
- **Lives in two places:** (1) the check-in summary (current month) and (2) an **Overview card** under the charts, following the month picker. Transactions also gets a "Rating" filter (All, Worth it, Not worth it, Not rated) so the button and each bar drill down.
- Empty: "Nothing marked not worth it in November." with a one-line how-to. Never summed with, or subtracted from, the Overview totals.

## Transaction detail
A **Worth it?** group below Tags: the same two toggle buttons, saves as you tap, polite status "Saved", hint "Only you see this. It never changes totals." Rows in lists show a small chip (thumbs icon + text) only when rated, and only with `worth_it` on. Declined and non-expense rows have no rating.

## States
- **Loading:** skeleton card, `role=status`, "Loading your week".
- **Empty week:** "Nothing to check this week", streak kept, back to Overview.
- **Error (load):** alert "Couldn't load this week's transactions." with Try again.
- **Error (save):** inline alert in the card "Couldn't save. Your answer is not lost: try again."; the card stays, the answer is not advanced.
- **Already done:** screen shows "Checked in for ...", streak, next date.
- **Long content:** merchant wraps (`overflow-wrap:anywhere`, bidi-isolated); actions stack on mobile.
- **No permission / flag off:** see Flags. Signed-out goes to Login as elsewhere.
- **Success:** toast on each answer ("Confirmed Cafe Nile."), summary at the end.

## Responsive, RTL, theme
Mobile (375): one column, full-width stacked buttons, 28px amount. Desktop (1280): centred 720px column, actions in one row, four stat tiles. Logical properties only; Back/Close and chevrons mirror; amounts, merchants, bidi-isolated; Arabic amount "1,234.50 ج.م"; Western digits; Arabic dates "السبت 21 نوفمبر". Light and dark from tokens (dark checked by screenshot at 375 and 1280, Arabic Overview).

## Accessibility
Native buttons throughout; focus moves to the card on advance; visible 3px focus ring; touch targets >= 44px (rating buttons 48px); toggles use `aria-pressed` plus check mark and text; progress is a progressbar with live text; contrast from tokens (same derived colours as the audited dashboard); `prefers-reduced-motion` stops skeleton animation. No keyboard shortcuts in v1.

## Copy (EN / AR in the prototype)
Looks right / صحيح; Change / تغيير; Skip / تخطَّ; Back / رجوع; Worth it / تستحق; Not worth it / لا تستحق; Finish check-in / إنهاء المراجعة; Regret spending / مصروف ندمت عليه.

## Decisions and open questions (defaults chosen)
1. Week starts Saturday (matches 114). 2. Check-in due from Friday, open until next Thursday. 3. Card order: uncategorised, then largest. 4. Resume progress stored locally, not in the DB. 5. No weekly push or email; the Overview prompt only. 6. Regret view in Overview card plus check-in summary, with a Transactions "Rating" filter. 7. Settings > Features label for `checkin` is "Daily check-in" in the 104 prototype: **change it to "Weekly check-in"** (description: "A short weekly review of your spending, with a streak.").

## Data and build notes (for 114 and web tasks)
- 114 already covers `transactions.worth_it`, `checkins`, `v_monthly_regret`; no change needed from this design. `checkins` rows are written once at Finish (`week_start`, `done_at`, `reviewed`, `changed`); streak is computed from consecutive Saturdays.
- Needed reads: expense transactions with `occurred_on` in the week (`v_transactions`, excluding atm/transfer/repayment/declined).
- Build with `h()`/`ico()`, no `innerHTML`, no inline `style=` (prototype uses `style.setProperty('--c', ...)` only, which the build also uses). Reuse shared components: dropdown (063), tag toggle chips, tabs not needed, a new shared rating toggle (one component, used by card and detail) and a shared progress bar if one exists.
- Needs a human click-through: Chrome/Safari touch run of the flow, screen reader pass.
