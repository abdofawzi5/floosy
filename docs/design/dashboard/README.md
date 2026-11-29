# Dashboard redesign (task 013)

Full redesign with the approved Floosy brand: EN/AR (RTL), light/dark, cash and USD rules. Not approved yet. Task 014 (charts, Settings, categories, tags) is added on top and is also not approved. Task 047 (monthly budget field, rate-source labels) is added on top and is also not approved.

- `DESIGN.md`: flows, navigation, every screen and state, cash/USD rules, "Data and token changes needed".
- `prototype.html` + `prototype.css`: open `prototype.html` from disk. Use the dashed bar at the top for loading/empty/error. Try: the language and theme buttons, "Add cash expense" (then tap the new row to edit or delete), Transactions with "Waiting for a rate" then "Set rate", Review assign/rule/bulk, Login (an email starting with `fail` shows the error).
- 014: four charts on Overview, Settings (`#settings`), category and tag management, tags on transactions. Try: Overview (hover or use arrow keys on the pace chart, "View as table", click a category row), Settings (switch currency to USD, then pick October on Overview; add a category; Edit Dev tools and tap a tag to see the past/future question; disable Gifts), Transactions (Tag filter, open a row to tag it, dashed chips are inherited). The state bar has a new "No chart data" state.
- Screens: Overview, Transactions, Review, Subscriptions, Login, plus the cash-expense, transaction-detail and delete dialogs.

## Open questions for the user
1. **Exchange-rate source** for USD (decides the build): (a) the rate in the bank SMS, when it has one (most exact, but not every SMS carries it, and the SMS may give the card currency conversion rather than a market rate); (b) the CBE daily rate for the transaction date (consistent, needs a daily fetch and a fallback when CBE is down); (c) entered by hand each time (accurate to you, but tedious). Suggested: SMS rate when present, else CBE daily, else pending until you enter it. The design supports all three.
   **ANSWERED 2026-11-28:** neither SMS nor CBE. Rates come from an online rate API (`api`) or are entered by hand (`manual`). Labels: "Online rate" / "By hand".
2. (Still open: no answer recorded on 2026-11-28.) A USD charge with no rate: **leave it out of totals until a rate exists** (as designed) or estimate it with the latest known rate and mark it estimated?
3. (Still open: no answer recorded on 2026-11-28.) Should **outgoing transfers** to people count as expenses? (Designed: no.)
4. (Still open: no answer recorded on 2026-11-28.) Should manual cash expenses allow other currencies, or EGP only (designed)?
5. Do you want a **cash-in-wallet balance** (needs an opening amount)? Not in MVP.
6. Review: keep "no undo" after assigning?
7. Arabic copy: the wording is mine; please have a native reader check it.

## Open questions from task 014
8. (Still open: no answer recorded on 2026-11-28.) **Many tags per transaction?** Assumed yes (you did not answer). If one tag only, the detail picker becomes a single choice and `transaction_tags` becomes a column.
9. **PARTLY ANSWERED 2026-11-28:** monthly rates come from the online rate API or are entered by hand (no CBE). **Still open:** the missing-month rule. Designed: use the nearest earlier saved rate and mark the figures as estimates; if there is no earlier rate, that month can't be shown in USD. Alternatives: block switching until every month has a rate, or fall back to the transaction's own rate. Also: where do monthly rates come from (CBE monthly average, the last daily rate, or entered by hand)?
10. **Other currencies.** Only EGP and USD are offered because only USD has rates.
11. (Still open: no answer recorded on 2026-11-28; budgets are EGP as decided.) **Converted screens.** Overview (totals, budgets, charts) converts; Transactions rows, Review and Subscriptions stay in their stored currency. Budgets are EGP and are converted at the month's rate. OK?
12. **ANSWERED 2026-11-28:** budgets are editable in Settings, per category, in EGP. Designed in task 047: optional "Monthly budget (EGP)" field in the category dialog; the Settings row shows the budget or "No budget".
13. (Still open: no answer recorded on 2026-11-28.) **Inherited tags** can't be removed from one transaction. Allow a per-transaction "hide this tag"?
14. **Tag question on every change.** The past/future question appears even when a category has no past transactions (it then says 0). Skip it in that case?
15. **Bulk tagging** of selected transactions and **spend by tag** on Overview are not in the prototype (reasons in DESIGN.md). Want either?
16. (Still open: no answer recorded on 2026-11-28.) **Disabled categories and Review rules:** a rule that points at a disabled category keeps working (assumed). Block it instead?
17. **Charts:** you asked for a donut; the dataviz guidance prefers ranked bars for part-to-whole, so the donut is capped (7 slices plus "Other", under 3% grouped, hidden under 3 slices) and its legend carries every figure. The 6-month chart prints a value only on the selected bar. OK?
18. **Palette size.** 10 colours; an 11th category would reuse one (the dialog says which). Is 10 enough?
19. **Arabic copy** for all new text is mine; please have a native reader check it.
20. Pre-existing: the Review per-merchant checkbox is 24px (not 44px). Left as approved; the build can enlarge its hit area.

## Task 052 (custom colour and icon picker)
Approved by delegation 2026-11-29 (owner waived review). In the prototype, Settings, then Edit (or Add) a category: the Icon field opens the picker (use the dashed "Icon library" strip for Loading and Offline; type "zzz" for the empty state); the Colour field has an 11th spectrum swatch. Try hex `#F6F0C8` (pale), `#101820` (dark), `#2A78D7` (close to Blue users), `#12` (invalid, Save is blocked). Gifts (disabled) has a custom colour, to see an edit with Custom preselected. Tags: same colour field, no icon. The icon grid is a 63-icon sample of Lucide.

## Task 063 (shared searchable dropdown)
Approved by delegation 2026-11-29 (owner waived review). In the prototype: Settings, scroll to the "Dropdown states" card (all states at once, including the 375 bottom-sheet look). Live: Transactions filters (Category and Tag have search; Show and Account do not), Review, Add cash, a transaction's details, the month name. Default currency is now a segmented control. Below 900px the open list is a bottom sheet. Try keys: Down/Up/Home/End/Enter/Esc, type to filter (English or Arabic).
