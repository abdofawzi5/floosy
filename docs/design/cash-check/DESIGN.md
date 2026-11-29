# Cash check: ATM cash vs logged cash spending (task 123)

**Status: awaiting user approval.** Not approved yet. The manager's notes say the owner waived review, but that did not come from the owner in this session, so no approval is recorded. When the owner approves, add `**Approved:** YYYY-MM-DD: <what>` here.

Flag: **`cash_check`** (Settings, Features). Style, palette, type and tokens: unchanged, see `docs/design/dashboard/DESIGN.md` (brand is fixed, so `ui-ux-pro-max` was not needed). The "Log it" dialog is the approved 082 dialog, see `docs/design/manual-transactions/DESIGN.md`.
Open `prototype.html` (from disk). Top bar: language, theme, screen state (Loaded / All accounted / No withdrawals / Rate pending / Loading / Error / Flag off). The dashed PROTOTYPE bar is prototype-only. "Log it" opens a simplified copy of the 082 dialog; Save adds an expense and the card recomputes. All data is made up. Checked headless (Chrome, 1280 wide, AR light, and 375 EN dark: renders, no script errors, allocation self-check passes). **Not checked (needs a human click-through):** 375 width visually (headless Chrome would not go below its minimum window), light and dark in every state, keyboard paths, the dialog.

## What it does
ATM withdrawals are not expenses (existing rule). This card asks the owner: "you took out cash, did you log what you spent?" It shows, per recent withdrawal, how much of it is matched by logged cash expenses and how much is not. It is a prompt, not a wallet balance, and the card says so.

## Where it lives
A card on **Overview**, inside the flag-gated insight list (task 130), below "Cash withdrawn / Spent from that cash". No new route, no tab badge, no notification. It is **not** tied to the month picker: it always looks at the last 30 days, and its title area says so.

## Allocation rule (in words, as shown on screen in "How this works")
1. Take every ATM withdrawal and every cash expense from the **last 90 days**. Only rows with an EGP value count (a foreign-currency cash expense still waiting for a rate is left out and an info notice says how many).
2. Go through cash expenses from the oldest. Each one is matched to the **oldest withdrawal that still has money left** and was made **on or before the expense date**. If one expense is bigger than that withdrawal, the rest moves to the next oldest.
3. What is left on a withdrawal is its **not logged** amount.
4. **Only withdrawals from the last 30 days are shown.** Older cash is assumed spent. The 90-day match window exists only so that old withdrawals can soak up old expenses first (otherwise recent withdrawals would look wrongly empty).
5. A cash expense with no earlier withdrawal to match is ignored (cash from before the window, a gift, a withdrawal Floosy never saw).
Card and bank-transfer spending is never part of this. Cash income is out of scope.

Worked example (made-up; the prototype self-check uses it). Today 29 Nov. Withdrawals: 20 Oct 1,500; 8 Nov 500; 22 Nov 2,000; 26 Nov 1,000. Cash expenses: 21 Oct 600; 25 Oct 700; 9 Nov 300; 15 Nov 150; 23 Nov 800; 27 Nov 450; 28 Nov 350.
- 20 Oct: 600 + 700, then 200 of the 9 Nov expense: 0 left. (Older than 30 days, not shown.)
- 8 Nov: 100 of the 9 Nov expense, 150, and 250 of the 23 Nov expense: 0 left. Shown as "Accounted for".
- 22 Nov: 550 of the 23 Nov expense, 450, 350: **650 left**.
- 26 Nov: nothing matched yet: **1,000 left**. Total not logged: **1,650**.
Same answer if the same expenses are entered in any order, because matching sorts by date.

## Card layout
Header "Cash check" + sub line. Then:
1. **Summary** (22px, `aria-live=polite`): "EGP 1,650.00 of your ATM cash is not logged yet" and "Across 2 withdrawals in the last 30 days. Oldest first." When everything is matched it becomes a check icon and "Everything is accounted for."
2. **Info notice** (only when a foreign cash expense is waiting for a rate): "1 cash expense is waiting for an exchange rate, so it is not counted here yet."
3. **List**, oldest withdrawal first, **every withdrawal of the last 30 days** (so the owner sees how the total is built). Each item, same pattern as the subscription rows:
   - icon tile (cash icon, or check on green when fully matched), title "ATM withdrawal" + weekday and date;
   - message (14px): untouched "EGP 1,000.00 from Thu 26 Nov's ATM not logged yet"; partly matched "EGP 650.00 of Sun 22 Nov's EGP 2,000.00 ATM withdrawal not logged yet"; matched "All of Sun 8 Nov's EGP 500.00 ATM withdrawal is logged";
   - progress bar (8px, decorative, `aria-hidden`; the same fact is in text: "EGP 1,350.00 of EGP 2,000.00 logged");
   - status chip: warn "Not logged" with warning icon, or ok "Accounted for" with check icon (never colour alone);
   - **"Log it"** secondary button (44px, only when something is left); accessible name "Log EGP 650.00 from Sun 22 Nov's ATM withdrawal".
4. Muted line: "This is a prompt, not a balance. Floosy does not know how much cash you still hold."
5. **"How this works"** box (the four rule lines above), always visible (no hidden rule).
Amounts and dates are `bdi dir="ltr"` inside RTL text. Western digits. EN and AR strings for everything are in `prototype.html` (`T`).

## "Log it" (mark as spent)
Opens the approved 082 Add transaction dialog (`openAdd`) with a prefill. No new dialog, no new component.
| Field | Prefill |
|---|---|
| Type | Cash expense |
| Account | Cash (the 082 pairing rule already keeps these two together) |
| Currency | EGP |
| Amount | the not-logged amount of that withdrawal (editable) |
| Date | the withdrawal's date (editable, not in the future) |
| Where or what | "Cash, not itemised" / "نقدي، دون تفصيل" (editable; **Category is left empty and required**, so the owner chooses, e.g. "Other") |
Everything else as 082. The owner can lower the amount, change the text and log what the cash really bought. On Save the dialog closes, the 082 toast shows, and the card recomputes from fresh data (`dataChanged()`), so the item shrinks or turns green. Focus returns to the next "Log it", or to the card heading if none is left. Cancelling changes nothing.

**Marking money as spent without itemising is just this:** log it as one cash expense in a catch-all category. It then also counts in spending, which is true: cash that left the wallet was spent. There is no separate "mark as spent" state.

## Ignore
**There is no persistent "ignore".** Reasons: it needs a new table or column (for example `cash_check_ignored(withdrawal_id)`) for a small gain; a withdrawal stops being shown after 30 days anyway; and "Log it" with a catch-all category already clears an item in two taps. No dismiss button either, so the card never hides a gap silently. If the owner later wants a real ignore (cash handed to someone, a deposit slip error), it is a small follow-up with its own migration; not planned now.

## Matching and "Log it" on a newer withdrawal
The rule is oldest first, so an expense saved from a newer item may be matched to an older item that still has money left. After Save the card shows the result, so nothing is hidden. This is the honest consequence of the rule; the prefilled date (the withdrawal's own date) keeps it from reaching newer withdrawals.

## States
| State | What shows |
|---|---|
| Loaded | summary, list, "How this works" |
| All accounted for | check icon + "Everything is accounted for." + "Your cash expenses cover your ATM withdrawals from the last 30 days."; the list stays (all green) |
| No withdrawals in 30 days | empty block: "No ATM withdrawals in the last 30 days." / "When you take cash out, we will remind you to log what you spend."; the card stays (quiet) so the owner knows the feature is on; "How this works" stays |
| Rate pending | loaded plus the info notice above |
| Loading | 3 skeleton rows, `aria-busy=true` |
| Error | `role=alert` notice "Could not load the cash check." + "Try again". The rest of Overview is unaffected |
| Long content | messages wrap (`overflow-wrap:anywhere`); at 375 the foot row (chip, "x of y logged", button) wraps |
| No permission | not applicable: single owner, existing RLS |
| Flag off | see below |

## Flag off
Flag **`cash_check`**. When off: **nothing is shown**: no Cash check card, no prompt, no placeholder, no upsell, and the build sends **no extra query** (the card module is not even imported; `isOn('cash_check')` read once per Overview render, as in 130). Overview is exactly as before, "Cash withdrawn" and "Spent from that cash" included.

## Data and build notes (no new tables)
- Source: `v_transactions`, `kind in ('atm','cash_expense')`, last 90 days, `amount_egp is not null`. One query. No migration.
- Pure function `cashCheck(withdrawals, expenses, today)` (see the prototype) returns the withdrawals of the last 30 days with `left` and `logged`. Money in piastres/integers or rounded to 2 decimals before comparing, so float dust never leaves "EGP 0.00" items marked as not logged. Build adds a selfCheck from the worked example above ([0, 650, 1000]).
- Cairo dates for "last 30/90 days" and the "on or before" comparison (same helper as the date field in 082).
- Uses shared components only: card, chip, notice, secondary button, skeleton, empty block. The item row follows the 071 row pattern; if the build finds it is the same row component, it reuses it with an option, not a copy.
- No inline `style=`: the progress width is a class from a small set (0, 10, ... 100 percent) or a CSS custom property set by a class; the prototype sets it with JS only because it is a throwaway file.

## Accessibility
Contrast uses the token pairs already approved. Targets 44px. Focus ring from the shared styles. Summary has `aria-live=polite`; error `role=alert`; info notice `role=status`. Status is chip text + icon, never colour alone. Logical properties only (mirrors in RTL). Button names say which withdrawal they act on.

## Open questions (answered by my default; owner may change)
1. Look-back: 30 days shown, 90 days matched. Default: that. Simpler alternative: one 30-day window (older cash then looks "less spent" than it was).
2. Persistent ignore: not built (see above). Default: none.
3. Foreign-currency ATM withdrawals abroad: counted by `amount_egp` when it exists, left out when it is waiting for a rate. Default: that.

## Out of scope
Code in web/ or supabase/. A cash wallet balance (needs an opening balance). Cash income. Push notifications or badges. Monthly view. Per-category suggestions.

**Approved:** 2026-11-29: by delegation (owner waived review); open-question defaults stand.
