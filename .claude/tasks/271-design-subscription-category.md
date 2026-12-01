# 271 — Design: subscription category, hand-assigning a charge to a subscription, Subscriptions screen on stored links

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** design done, awaiting owner approval of the prototype
- **Depends on:** owner answers to D7-D12 below
- **Can run in parallel with:** 272, 281, 282 (DB tasks; the column names below are fixed)
- **Owner approval:** required before 276, 277, 283, 284 and 285 start.

## Goal
Design three things. Output `docs/design/subscription-category/DESIGN.md` plus a clickable prototype, in the style of `docs/design/subscription-logos/`.
1. The subscription's category in the link dialog, and as a chip on Subscriptions rows.
2. A way to assign or unassign one transaction to a subscription by hand.
3. How the Subscriptions screen reads the stored transaction-to-subscription link instead of matching on amount.

## Owner's model (fixed)
- A merchant is an app or a place, not a subscription. A subscription (`subscription_links` row) is a group of transactions, possibly all from the same place. Its price goes up and down, so **amount is never part of matching**.
- Each transaction stores its subscription: `transactions.subscription_link_id` (nullable, FK) and `transactions.subscription_link_source`, which says how the link was set:
  - `auto`: set by the rule;
  - `manual`: set by the owner's hand;
  - `claude`: set through MCP.
  This follows the repo's `merchants.category_source` pattern ('none'/'rule'/'manual', 001).
- A link is set in one of three ways:
  - (1) automatically by the rule (D7);
  - (2) by the owner's hand;
  - (3) by Claude through MCP, only when the owner has not set it by hand.

## Decisions (owner, 2026-12-01)
- **D1:** subscription category = link category, else merchant category, else uncategorised.
- **D2:** a linked transaction counts under its subscription's category in all spending. The rule is `coalesce(category_override, kind default, linked subscription's category, merchant category, 'uncategorised')`.
- **D3:** the empty category choice in the link dialog reads "Same as merchant (<category>)" and saves null.
- **D4:** MCP `set_subscription_link` takes `category_id`.
- **D5:** decided: stored link, not amount matching.
- **D6:** the Review inbox does not change.

## Open decisions — ANSWERED 2026-12-01: the owner approved D1-D6 as recorded and D7-D12 exactly as proposed (D7 = R1). No open decision remains.
- **D7: the auto rule.** Planner recommends R1.
  - **R1:** a transaction of kind charge, refund or declined is auto-linked when its merchant has exactly one subscription link. Amount and currency are ignored.
    - Example: Netflix has one link, so every Netflix charge is linked, at any price.
    - Example: Amazon has one link ("Prime"), so Amazon shopping is linked too, which is wrong. The owner marks those rows "Not a subscription" by hand (D10) or switches to R2.
    - Example: App Store has 3 links, so nothing is auto-linked. The owner or Claude assigns each charge.
    - Example: a merchant with no link: nothing is linked.
  - **R2:** like R1, but only for a link the owner marks "Every charge from <merchant> is this subscription". At most one link per merchant can have this. Amazon stays unlinked unless marked, and Netflix needs the mark. Cost: one boolean column and one switch in the link dialog.
  - Matching by link name against merchant name is not offered. Owner-typed names and bank descriptors do not compare reliably.
- **D8: a merchant gains a second link.** Proposal: re-run the rule for that merchant. Its `auto` rows lose their link because the rule no longer applies; `manual` and `claude` rows are kept. Alternative: `auto` rows keep the old link.
- **D9: a link is deleted.** Proposal: its transactions go back to `auto` and the rule runs again for each of them. A `manual` row loses its hand link here, because the subscription it pointed to no longer exists.
- **D10: "Not a subscription" by hand.** Proposal: yes. A hand-set empty link (`manual`, null) is never auto-linked again. The choice "Automatic" returns the row to `auto` and the rule runs.
- **D11: Claude vs. hand.** The DB cannot tell the web from MCP, because both use the owner's login. Proposal:
  - MCP writes `source = 'claude'`, the web writes `manual`;
  - the DB refuses any `claude` write over a `manual` row, and the MCP tool reports that refusal;
  - the auto rule never touches `manual` or `claude` rows;
  - choosing "Automatic" in the web is how the owner clears a hand link.
  The protection relies on clients sending the right source; the owner trusts their own MCP. Confirm.
- **D12: Subscriptions screen status.** The Mac detection (`subscriptions` rows: status, cycle, previous price) stays as it is. A detected row belongs to a link when the transaction of its last charge (same merchant, date, amount and currency as that row) is linked to that link. This identifies one specific charge; it does not match prices. A link with linked charges but no detected row shows its last charge, with no status chip. Confirm.

## Context (read only these)
- `docs/design/subscription-logos/DESIGN.md`, `docs/design/subs-review-missing/DESIGN.md` (charges dialog), `docs/design/edit-transaction/DESIGN.md` (transaction dialog), `docs/design/redesign/`, `.claude/skills/ui-ux-standards/`
- `web/dialogs/subscription-link.js` (fields, the `n_diff` notice), `web/dialogs/transaction-detail.js` lines 75-85 (the category combobox with its "Automatic" choice: the pattern for the subscription field), `web/dialogs/subscription-charges.js`
- `web/screens/subscriptions.js` `line()` (chips: Failing > Probably stopped > Price differs > No charge > Not linked), `web/screens/sub-links-calc.js`, `web/screens/sub-summary-calc.js`
- `web/combobox.js`, `web/ui.js` `categoryChip`, `chipOf`, `listRow`, `field`, `notice`

## Design questions to answer in DESIGN.md
1. **Link dialog:** a category field after Plan, using the shared `combobox` like merchants (`chip: true`, `searchMin: 7`). Includes the D3 label and one help line ("Its charges count under this category everywhere."). If R2, add the "every charge from <merchant>" switch.
2. **Subscriptions row:** one read-only `categoryChip` showing the subscription's category (D1).
3. **Transaction dialog (hand assignment):** a "Subscription" combobox under Category, with these options:
   - "Automatic (<result or None>)";
   - "Not a subscription" (D10);
   - one option per link, showing logo and name.
   Shown only for charge, refund and declined rows. A one-line note when Claude set it. Saved with the dialog's Save, like Category.
4. **Subscriptions screen on stored links** (one line each):
   - "No charge": the link has no linked transaction;
   - "Price differs": the last linked charge's amount is not the link price;
   - "Not linked": a detected row whose last charge is not linked;
   - status and previous price come from the mapped detected row (D12).
   Do these chips and their order still hold?
5. **Charges dialog:** for a row with a link, it lists that link's linked transactions; otherwise today's merchant filter. Is the "shared merchant" notice still needed?
6. All new strings in EN and AR; no new component (name any option a shared component needs).

## Acceptance criteria
- [ ] DESIGN.md answers questions 1-6 and records D1-D12 as the owner answered them.
- [ ] The prototype shows, in EN and AR, light and dark: the link dialog with the category picker; a Subscriptions row with each chip state; the transaction dialog with the Subscription field open (Automatic, Not a subscription, links); and the charges dialog for a linked row.
- [ ] Only existing shared components are used (`combobox`, `categoryChip`, `chipOf`, `field`, `listRow`, `notice`, `txRow`).
- [ ] Owner approval is quoted in Result.

## Out of scope
- Code. The Mac sync's subscription detection. The Review inbox (D6).

## Result
Design delivered 2026-12-01: `docs/design/subscription-category/DESIGN.md` and `prototype.html` (EN/AR, light/dark: link dialog with category picker, Subscriptions rows with every chip, transaction dialog with the Subscription field open, charges dialog for a linked row). Owner answers recorded above (D1-D12, D7 = R1). Owner approval of the prototype: pending; quote it here and add an `**Approved:**` line to DESIGN.md before 276, 277, 283, 284, 285 start.

- Owner approval 2026-12-02: "Approve design". Tasks 276, 277, 283, 284, 285 may start once their other dependencies are done.
