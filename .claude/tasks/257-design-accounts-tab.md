# 257 — Design: Accounts tab, account edit (name + tags), "from account" tag label

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done (approved 2026-12-01)
- **Depends on:** none
- **Can run in parallel with:** 258, 259
- **Owner approval:** required before 264, 265, 266 and 267 start.

## Goal
Design a new main nav tab **Accounts** and a dialog to rename an account and set its tags. Build a clickable prototype in `docs/design/accounts/` (DESIGN.md + prototype), in the style of `docs/design/merchants/`.

## Owner decisions (fixed, do not reopen)
- Accounts are auto-detected: every SMS card/account (`BANK:last4`, or `BANK:main` when the SMS has no card number) plus one real **Cash** account (id `cash`, bank `cash`, type `cash`; migration 026). No "add account" button.
- **Tags only.** An account has tags; it has **no** category.
- An account's tags are inherited by every old and new transaction of that account (view-computed, nothing copied). In the transaction detail they show as inherited, like category tags, but labelled "from account <name>".
- **Row content:** name (`label`, else the default: the id for bank accounts, "Cash"/"نقدي" for the cash account), bank, type, masked id (e.g. `•••• 4017`; none for Cash), transaction count, total spent (EGP), its tags.
- **Name is editable** (rename; empty = back to the default name). Bank, type and id are not editable.
- **Tap an account:** opens Transactions filtered to it (`#transactions?account=<id>`, the existing hash param), like the Merchants tab does with `?merchant=`.
- EN/AR like every screen.

## Context (read only these)
- `docs/design/merchants/DESIGN.md` + prototype (the pattern to follow), `docs/design/redesign/` (base style), `.claude/skills/ui-ux-standards/`
- `web/app.js` `NAV`/`TABS` (the mobile tab bar has 5 items today: overview, transactions, review, subscriptions, merchants)
- `web/ui.js` shared components: `listRow`, `avatar`, `tagChip`, `tagToggles`, `chipOf`, `dialogShell`, `dialogFooter`, `field`, `pageHeader`, `moneyNode`, `stateLoading`, `stateEmpty`, `stateError`
- `web/dialogs/merchant-edit.js` (rename + reset-to-bank-name pattern), `web/dialogs/transaction-detail.js` lines 101-120 (how tags are toggled and how inherited tags are shown)
- `web/screens/merchants.js` (row layout), `web/screens/transactions.js` (merchant filter: all months, chip, "Back to Merchants")
- Data: `v_accounts` columns per `.claude/tasks/259-account-tags-migration.md` → Spec

## Design questions to answer in DESIGN.md
1. **Nav fit:** where "Accounts" goes in `TABS`; how the mobile tab bar fits 6 items at 360px, or Accounts is desktop-nav plus a link elsewhere (e.g. from Settings or the Transactions account filter). Which icon from `web/icons.js` (or a new sprite symbol).
2. **Row:** layout, tap targets (row tap = Transactions; a pencil opens the edit dialog), each >= 44px with its own aria-label. How tags show on the row (a few `tagChip`s + "+N"?). Accounts with 0 transactions: shown, last.
3. **Sort:** fixed order is enough (proposal: spend high first, Cash pinned or not?). No search unless the design shows a need (few accounts).
4. **Edit dialog:** one dialog for name + tags (proposal), or two? Tag toggles via the shared `tagToggles`; disabled tags hidden unless already on. Saving: tags save on toggle (like transaction detail) or on Save? Copy explaining "these tags apply to every past and future transaction of this account".
5. **Transaction detail:** wording of the inherited "from account <name>" line next to the existing "from category" line. If a tag comes from both, which wins.
6. **Transactions filtered by account:** same as merchant (all months, removable chip with the account name, "Back to Accounts", count/total sub-line)? Confirm.
7. **Settings → Tags usage line:** add "N accounts" to "used by" (proposal: yes, one word change).
8. "Total spent" = `spent_egp` (USD rows waiting for a rate not counted), hint text like Merchants.

## Acceptance criteria
- [ ] `docs/design/accounts/DESIGN.md` answers questions 1-8, EN and AR copy for every string.
- [ ] A clickable prototype in `docs/design/accounts/` shows: list (with Cash and a 0-transaction account), edit dialog, transaction detail with a "from account" tag, Transactions filtered by account; light/dark, EN/AR (RTL), 360px and desktop. Rows stay readable at ~600px (the merchants prototype broke there; do not copy that).
- [ ] Uses only existing shared components; any new ability is named as an option on the existing component, never a new copy.
- [ ] Made-up data only (no real cards, amounts or SMS).
- [ ] Status set to "awaiting owner approval"; Result filled; one WORKLOG entry appended with `>>`.

## Out of scope
- Any code in `web/` or SQL. Account categories (owner said no). Adding/deleting accounts.

## Result
Designed in `docs/design/accounts/` (DESIGN.md, prototype.html/.css/.js). Owner answers recorded 2026-12-01 ("Owner decisions" in DESIGN.md). Owner approved the updated design on 2026-12-01 ("Approve design").
- Nav: Accounts is the 6th tab in `TABS` (sidebar and mobile bar from one list). The mobile bar (`.tabs` in `web/style.css`, filled by `navLinks` in `web/app.js`) becomes `display:flex; overflow-x:auto`, tabs `flex:1 0 84px`, active tab scrolled into view; fits at 600px, scrolls at 360px, works in RTL. No toolbar button, no Settings link. Icon `card` exists; no new icon. Change belongs to task 265.
- Row: avatar, name, amount, "bank · type · •••• last4", count/last, up to 3 tag chips +N; row button + 44px pencil. Fixed sort, spend high first, Cash not pinned, 0-tx last.
- Edit: one dialog, name + tags, single Save, read-only bank/type/number.
- Detail: "Inherited tags" with "From account X" / "From category X and account Y"; hand-added wins. New option `tagChip fromAccount`.
- Filter: same as merchant (all months, chip, Back to Accounts). Settings tags usage gains "N accounts".
- Checked headlessly at 360px EN/AR and 600px; real touch scrolling not checked.
