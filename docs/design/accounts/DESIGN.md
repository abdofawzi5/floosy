# Design: Accounts tab, account edit (name + tags), "from account" tag label (task 257)

**Approval: approved 2026-12-01 by the owner.** Scope: the whole design in this file and the prototype, including the owner decisions below (6th Accounts tab with a scrolling tab bar, one Save button, Cash sorted by spend, "From category X and account Y" wording). Tasks 264-267 may start.

Prototype: `docs/design/accounts/prototype.html` (the width control shows the scrolling bar at 360px and the fitting bar at 600px; open in a browser; the controls bar switches screen, state, language, theme, width and save result). Deep links: `prototype.html?lang=ar&theme=dark&w=d&screen=tx&state=cashonly&dlg=edit` (`w` = `m` 360px, `t` 600px, `d` desktop; `screen` = `accounts`, `tx`; `state` = `normal`, `cashonly`, `loading`, `error`; `dlg` = `edit`, `edit-cash`, `edit-error`, `detail`). Files: `prototype.html`, `prototype.css`, `prototype.js` (CSP meta tag, tokens from `web/tokens.css`, no inline script, no network, made-up data only).

Fixed by the owner, not reopened: auto-detected accounts plus one Cash account, tags only (no category), tags inherited by every old and new transaction (view-computed), name editable, bank/type/id read-only, tap opens `#transactions?account=<id>`, EN/AR.

## Owner decisions (2026-12-01)
Answers to the four open questions. The design below follows them. The design as a whole was approved on 2026-12-01.
1. **Mobile nav:** Accounts gets its **own 6th mobile tab**. The bottom tab bar scrolls sideways when the tabs do not fit (360px) instead of shrinking labels. The "Accounts button in the Transactions toolbar" entry point is dropped. Section 1.
2. **Save model:** one dialog, one **Save** button for name and tags.
3. **Sort:** spend high first. Cash is **not** pinned. 0-transaction accounts last.
4. **Two-source tag wording:** keep "From category X and account Y". No clearer wording found: it names both sources in one reading order (category first, as in the existing string).

## 1. Nav fit (6th tab, scrolling bar)
- `NAV` gets `accounts: ['card', 'acc']` (`card` is already in `UI_ICONS`; `cash` for the Cash avatar), so **no new icon**. `TABS` in `web/app.js` becomes `['overview', 'transactions', 'review', 'subscriptions', 'merchants', 'accounts']`: the desktop sidebar (`navLinks([...TABS, checkin?, 'settings'])`) and the mobile bar both read it, so Accounts appears in both with one edit. Order: Overview, Transactions, Review, Subscriptions, Merchants, **Accounts**, (Check-in), Settings. Route `#accounts` added to `SCREENS` as `./screens/accounts.js`.
- **No other entry point.** The Transactions-toolbar button is gone. A Settings link is not added: Accounts is a first-class tab now, and a second path costs a row and a string for nothing.
- **Where the bar lives.** There is no separate tab-bar component: the bottom bar is `<nav id="tabs" class="tabs">` filled by `navLinks(TABS)` in `renderShell()` (`web/app.js`), styled in `web/style.css` (`.tabs`, `.tabs a`, line ~58). (`web/tabs.js` is the in-page tablist used by Settings, not this bar.) The change is an option on that one bar, not a copy: the same `.tabs` rule and the same `navLinks`.
- **CSS change (`web/style.css`, `.tabs`):** replace `display:grid; grid-template-columns:repeat(5,1fr)` with `display:flex; overflow-x:auto; overscroll-behavior-x:contain; scrollbar-width:none` (plus `::-webkit-scrollbar{display:none}`), and give each `.tabs a` `flex:1 0 84px`. Labels keep their size (11-12px, no abbreviations: "Subscriptions" and "Transactions" stay whole). Result:
  - **600px and wider (up to the desktop breakpoint):** 6 x 84 = 504px fits, tabs share the width equally, nothing scrolls. It looks like today's bar.
  - **360px:** 4.3 tabs show; the partly cut tab at the edge is the cue that the bar scrolls. Scrolled to the end, the last tab sits flush at the edge.
  - Targets stay 44px wide at minimum (84px) and `--tabbar-h` (64px) high. Links are plain links, so keyboard focus scrolls the bar by itself. The scrollbar is hidden (touch scrolling); `overscroll-behavior-x:contain` stops the page from swiping back.
  - **Active tab kept in view:** after `renderShell()` fills `#tabs`, scroll the `[aria-current="page"]` link to the centre: `link.scrollIntoView({ inline: 'center', block: 'nearest' })` (the real bar is `position:fixed`, so the page does not move; the prototype's frame is not fixed, so it sets `scrollLeft` from the bounding boxes instead, same effect). It runs on every route, so opening `#accounts` shows Accounts at the end of the bar.
  - **RTL:** flex follows the document direction, so Overview is on the right and Accounts is the last tab on the left; the browser's scroll model handles the sign of `scrollLeft`, and `scrollIntoView` is direction-agnostic. Checked headlessly in Arabic at 360px (see Checks below).
  - The `.badge` on Review (`inset-inline-start:calc(50% + 6px)`) still works: each `a` keeps `position:relative`.
  - The extra line at `style.css:706` (`.tabs a{font-size:11px}`) stays. Add `padding-inline:4px` so 84px holds "Subscriptions" at 11px.
- On mobile, `#accounts` marks the Accounts tab current. Transactions filtered by an account keeps Transactions current (the screen is Transactions).

## 2. Row
`<ul class="list">`, one `<li>` per account. Two controls per row, each at least 44px with its own `aria-label`:
- **Row body** (one button): `avatar` tile (card icon in a palette colour; cash icon in green for Cash), then
  - line 1: name and total spent; the amount wraps below the name when the line is narrow (360px) and sits on the same line from ~600px;
  - line 2: "CIB · Card · •••• 4017" (bank, type, masked id in mono, `dir=ltr`). Cash: just "Cash". `BANK:main` (no card number): "HSBC · Account", no mask;
  - line 3: "42 transactions · Last 30 Nov 2026";
  - line 4 (only with tags): up to **3** `tagChip`s, then "+N" (muted text, `title` "and N more"). The whole row aria-label lists all tag names.
  - chevron (mirrors in RTL).
  aria-label: "Show transactions of {name}. {bank} {type}. {mask}. {count}. {total}. Tags: {names}" (or "No tags").
- **Pencil** (`edit` icon): "Edit {name}: name and tags". Opens the edit dialog. Not nested in the body button.
- **Default name**: `label`, else the id (`CIB:2290`) for bank accounts, "Cash" / "نقدي" for Cash.
- **0 transactions**: shown, last, line 3 "No transactions yet", amount "—" (no fake zero). Tap still opens the (empty) filtered Transactions.
- Long names wrap (`overflow-wrap:anywhere`). Rows are one column at every width, so they stay readable at ~600px (checked with the Tablet 600px frame). The merchants row split into two columns on desktop; this one does not, so nothing breaks in between.
- Header sub-line: "5 accounts". One muted hint above the list (question 8): "Totals are in EGP. Charges in US dollars that have no rate yet are not counted." Total = `spent_egp`.

## 3. Sort and search
Fixed: spend high first, ties by name; 0-transaction accounts last, by name; Cash is not pinned (owner decision 3). No search, no sort control: a handful of accounts. Revisit if the list passes ~10.

## 4. Edit dialog (one dialog: name + tags)
`dialogShell` + `field` + `tagToggles` + `dialogFooter` + `notice`. Opens with focus in the Name field; Esc closes; focus returns to the pencil.
1. **Name** (`field`, max 60, same limit as the DB check). Placeholder = the default name. Help: "Leave empty to use the default name." Button **Reset to default name** (clears the field and refocuses it, like the merchant dialog).
2. **Tags**: heading, help "These tags apply to every past and future transaction of this account.", the shared `tagToggles` (disabled tags hidden unless already on, shown with "(disabled)"), live line "Applies to {n} transactions now, and to every new one." With no tags in the system: "You have no tags yet. Create them in Settings."
3. **Read-only facts**: "From your bank messages. These cannot be changed." then Bank, Type, Account number (mask in mono; "Not in the messages" for `BANK:main`). For Cash, only Bank = Cash and Type = Cash.
4. Footer: **Cancel**, **Save**. No confirm on Cancel (small, reversible).
- **Save** (owner decision 2): writes `accounts.label` (empty or equal to the default writes null), then the tag diff on `account_tags`. While running: "Saving…", `aria-busy`, `aria-disabled`. Success: dialog closes, list refreshes, toast "Saved {name}." (`role=status`). Failure: dialog stays open, `alert` notice "Couldn't save. Nothing was changed. Try again.", Save refocused. (If the label write works and the tag write fails the screen re-reads and shows the real state; wording stays honest because the dialog stays open on the saved data.)
- No tag toggling on tap: nothing writes until Save.

## 5. Transaction detail: inherited tags
- Heading "From the category" becomes **"Inherited tags"** (one word change, EN "الوسوم الموروثة"). Each inherited tag is the dashed `tagChip` plus one line saying why:
  - from category only: "From category Groceries" (existing string)
  - from account only: **"From account Salary card"** / "من حساب Salary card"
  - from both: **"From category Groceries and account Salary card"** / "من تصنيف البقالة ومن حساب Salary card"
- **Which wins:** a hand-added tag always wins: it shows as a solid toggle and is not listed as inherited (matches 027: stays hand-added). Two inherited sources are not a conflict: the tag shows once with both reasons.
- Account name shown is the account's current name (`label` or default).

## 6. Transactions filtered by an account (for 266)
Confirmed, same as the merchant filter:
- Hash `#transactions?account=<id>` (URL-encoded; ids contain `:`). Removable chip in the existing chip row with the `card` icon, the account name and an x ("Remove filter: {name}", 44px). "Clear all" removes it. It joins the merchant filter and the others.
- Month picker hidden, replaced by "**All months.** An account filter shows every month. Remove it to pick a month."
- Header sub-line "{count} transactions · EGP total" from the account row.
- "Back to Accounts" button above the title only while the filter is set (chevron mirrors in RTL). Browser back works. Transactions stays the active tab.
- Empty: "No transactions for this account" with "They appear after the next bank message for this account." For Cash: "Add a cash transaction and it shows here."

## 7. Settings, Tags: usage line
Yes: add the account count to "used by", same pattern as `used_cat`. EN "{n} accounts" / "1 account". AR "{n} حسابات" / "حساب واحد". (Code: `web/screens/settings-tags.js`, strings next to `used_cat`.)

## 8. Total spent
`spent_egp`; USD rows waiting for a rate are not counted; the hint line above the list says so (see section 2).

## 9. States
Drawn in the prototype state switcher, EN and AR, light and dark.
- **Loading:** 4 skeleton rows, `role=status` "Loading accounts"; shimmer stops under `prefers-reduced-motion`.
- **Only Cash:** Cash always exists, so there is no "empty" list. With only Cash, the row shows and an info notice reads "Bank accounts appear after the Mac syncs your first bank messages."
- **Error:** `alert`, "Couldn't load accounts", "Your data is safe. Check your connection and try again.", button "Try again".
- **Save busy / save failed:** see section 4 (the Save result control shows both).
- No permission state: owner-only app; RLS returns nothing for others, which shows the error state.

## String table (EN / AR)
Every string is in `T.en` / `T.ar` at the top of `prototype.js`; the executor copies them into the screen and dialog string tables. New strings for existing modules: `from_acc` ("From account {a}" / "من حساب {a}"), `from_both` ("From category {c} and account {a}" / "من تصنيف {c} ومن حساب {a}") and the renamed heading `from_cat` -> "Inherited tags" / "الوسوم الموروثة" in `transaction-detail.js`; `used_acc`, `used_acc1` in `settings-tags.js`; `tag_from_account` ("From account {a}" / "من حساب {a}") in `ui.js`.

## Shared components
Used as they are: `listRow` pattern, `avatar`, `tagChip`, `tagToggles`, `chipOf` (filter chip), `dialogShell`, `dialogFooter`, `field`, `notice`, `pageHeader`, `moneyNode`, `stateLoading`, `stateError`, `toast`, the Transactions search and filter chips.

New options on existing components (no forks, no new component):
1. `tagChip` (`web/ui.js`): option `fromAccount: '<name>'`, used next to the existing `fromCategory` when `inherited` is true. It sets the `title` and the hidden screen-reader text to "From account {a}" (and the combined text when both are given). No new visual.
2. `tagChip` row use: a screen-level `+N` overflow is plain muted text, not a component.
3. Nothing new in `icons.js`: `card` and `cash` already exist.
4. `web/dialogs/account-edit.js`: a dialog module like `merchant-edit.js` (data and callbacks from the screen; writes in the screen). Composes only the components above.

Nothing else. `web/screens/accounts.js` calls the components and passes data, labels and callbacks.

## Impact on tasks 264, 265, 266, 267
- **264** (edit dialog): section 4, one Save button (owner decision 2), strings in the table.
- **265** (Accounts screen): sections 1-3, 8, 9. Includes the `TABS` change and the scrolling tab bar CSS/JS of section 1 (`web/app.js`, `web/style.css`).
- **266** (Transactions filter): section 6.
- **267** (tag labels): section 5 (`fromAccount` option, "Inherited tags", both-sources text) and section 7.

## Accessibility
- Contrast: tokens only, both themes; tag chips are text on a tinted fill, not colour alone (each shows its name; inherited ones add a dashed outline, an arrow icon and text).
- Every icon button has an `aria-label` and a 44px target; tag toggles are 44px high with `aria-pressed`.
- Dialog: native `<dialog>`, title is the accessible name, Esc closes, focus goes to Name and returns to the opener.
- RTL: logical properties only; chevrons mirror; ids, masks and amounts are `dir=ltr` islands; account names the owner typed keep their own direction.
- Keep the AR plural for counts on the app's existing helper (the prototype uses a fixed form).

## Prototype limits
Dialogs open as a bottom sheet under 600px of browser width, not inside the 360px frame. The 600px frame shows the mobile layout at 600px. Tag toggles in the transaction detail do not save. Numbers, names and cards are made up.

## Checks (headless Chrome, 2026-12-01)
- 360px English and Arabic, Accounts screen: Accounts tab active and scrolled into view (English: at the right end, previous tab cut at the left edge; Arabic: Accounts at the left end, as RTL requires).
- 360px Arabic, Transactions filtered: Transactions active, bar at its start (Overview on the right), the 5th tab off to the left.
- 600px English: all 6 tabs visible, no scroll.
- Not checked: real touch scrolling and inertia, a physical screen with a home-indicator inset, a screen reader on the scrolling bar, desktop-width breakpoint with the sidebar (unchanged), dark theme of the bar (tokens only).
