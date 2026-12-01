# Design: Merchants tab and merge flow (task 248)

**Approved:** 2026-12-01 by the owner, with all proposed answers to open questions 1-7.

Prototype: `docs/design/merchants/prototype.html` (open it in a browser; the controls bar switches screen, state, language, theme, width and merge result). Deep links: `prototype.html?lang=ar&theme=dark&w=d&state=empty&dlg=merge` (`dlg` = `rename`, `merge`, `confirm`; `state` = `normal`, `loading`, `empty`, `noresult`, `error`; `screen` = `merchants`, `tx`). Files: `prototype.html`, `prototype.css`, `prototype.js` (CSP meta tag, tokens from `web/tokens.css`, no inline script or style, no network, made-up data only).

## Open questions for the owner
1. **Tab order.** Proposal: Overview, Transactions, Review, Subscriptions, **Merchants** (new tab last, nothing existing moves). Alternative: Merchants between Transactions and Review. Which?
2. **Merchant detail line.** Show "Bank name: X" under a renamed merchant (proposed, so you can spot duplicates by their bank name), or hide it to keep rows short?
3. **Category change effect.** The row writes `merchants.category_id`, as Review does. Should it also re-categorise past transactions that were categorised by hand? Proposal: same as Review today (merchant level only). Say if you want different.
4. **Merge confirmation strength.** Proposal: the confirm step with the red button is enough. Stricter option: also type the kept merchant's name. Which?
5. **Subscription links dropped, count.** The confirm step shows "N links will be dropped". 245 returns this count only after the merge, so 250 must compute it before from `subscription_links` (same rule: same currency and amount, the kept merchant's link wins). OK to add that read?
6. **Mobile tab labels.** Five tabs at 360px fit only at 11px text. "Subscriptions" is the longest. OK, or shorten it to "Subs" in the tab bar only?
7. **Total spent hint.** One muted line above the list: "Totals are in EGP. Charges in US dollars that have no rate yet are not counted." Keep it, or drop it?

## 1. Nav fit
- `NAV` gets `merchants: ['store', 'merch']`; `TABS` gets `'merchants'` last (question 1). The desktop sidebar lists the same order, then Check-in and Settings as today.
- Mobile: the tab bar goes from 4 to 5 columns (`grid-template-columns:repeat(5,1fr)` in `web/style.css`). At 360px each tab is 72px. Labels use 11px text; "Subscriptions" fits (question 6). Arabic labels are shorter. Each tab keeps the 44px minimum height (`--tabbar-h`).
- Icon: `store`. It is not in `UI_ICONS` yet: add one `store` glyph to the sprite and to `UI_ICONS` in `web/icons.js` (the picker library already has `store-front`; the nav needs the small UI one). No other icon is new: `edit` (rename), `down`, `x`, `chev`, `warn`, `info`, `check`. `merge` (two nodes joining) is new too, for the row action.
- The route is `#merchants`, added to `SCREENS` as `./screens/merchants.js`.

## 2. Row
- Shared `listRow`-style row: `avatar` (logo from `logo_data`, loaded only on this screen; letter tile when none), then:
  - line 1: name (`display_name`, else the bank descriptor `id`) and total spent, right-aligned (start-aligned mirror in RTL);
  - line 2 (only when renamed): "Bank name: <descriptor>" in the mono font, `dir=ltr`;
  - line 3: "14 transactions · Last 28 Nov 2026".
- Tap targets, each at least 44px, each with its own `aria-label`:
  - the **row body** (avatar, text, amount, chevron) is one button: "Show transactions of {name}. {count}. {total}". It opens `#transactions?merchant=<id>`;
  - the **category chip** (the shared combobox trigger): "Category of {name}: {category}. Change";
  - the **rename pencil**: "Rename {name}";
  - the **merge** icon: "Merge {name} with other merchants".
  The three controls sit in a second line under the body on mobile and on the right on desktop. None is nested inside the body button.
- **Total spent** = `spent_egp`. One muted hint line above the list says USD charges with no rate are not counted (question 7).
- **Last seen**: shown in line 3, and is a sort key.
- **0 transactions**: shown at the bottom whatever the sort, ordered by name. Line 3 reads "No transactions yet"; the amount shows "—" (no fake zero). Tap still works and opens an empty filtered Transactions list with an explanation.
- Long names wrap (`overflow-wrap:anywhere`); nothing truncates.

## 3. Category change from the row
- **Decision: inline, the shared category combobox.** The category chip is the combobox trigger (`chip` option). No dialog: one tap, one pick, same as Review's inline pick. On mobile the shared combobox already becomes a bottom sheet.
- Writes `merchants.category_id` for that one merchant (as `review.js` does). Toast: "Category of {name} saved: {category}." `dataChanged()` fires. Failure: toast "Couldn't save. Nothing was changed. Try again." (same string as Review's `fail`).
- The first option is "No category" (clears it).

## 4. Search and sort
- **Search:** the shared search input (as Transactions): `type=search`, `dir=auto`, label and placeholder "Search by name or bank name". It matches `display_name` and `id`, case-insensitive, live. Max 100 characters.
- **Sort:** the shared **combobox** (not `segmented`: four labels do not fit at 360px). Options: Most spent, Most transactions, Name A to Z, Last seen. Trigger text "Sort by: Most spent". Spend, count and last seen go high or new first; name goes A to Z. No direction toggle.
- **Default:** Most spent.
- **Hash:** kept, `#merchants?sort=spend&q=nile`. Read on load, written with `replaceState`. Default sort and an empty query are omitted in the build.
- Search and sort are hidden in the loading, empty and error states.

## 5. Merge selection (no new component)
Decision: a row action "Merge…" opens a dialog. It works with existing components only. The select-mode alternative is **not** needed.
- Entry: the merge icon on a row. That merchant is selected and is the default "keep".
- Dialog "Merge merchants" (`dialogShell`, `dialogFooter`, `field`, `notice`):
  1. one line: "Move everything from these merchants into one. The others are deleted.";
  2. **Merchants to merge**: the selected merchants as removable `chipOf` chips (remove button 44px, `aria-label` "Remove {name}"; no remove button while only one is left), then the shared **merchant combobox** with search ("Add a merchant"), listing merchants not yet selected;
  3. **Keep this merchant**: a shared combobox over the selected ones, help "It keeps its own name, category and logo.";
  4. a summary box (one row per merchant: name, count, total, "Kept" tag on the kept one) and a highlighted last row "After the merge: {kept}, N transactions, EGP total" (the sums);
  5. an info `notice` with the known limit (wording below);
  6. footer: Cancel and primary "Review merge". With fewer than 2 merchants the button is `aria-disabled` and a visible line above says "Choose at least 2 merchants to merge." (not disabled with no reason).
- Why not radios: `segmented` cannot hold per-merchant details and no shared radio list exists; a combobox for "keep" plus the summary box does the same job with no new control.
- Up to 50 merchants (the RPC limit): the chips wrap; the summary scrolls with the dialog.

### Wording of the known limit (proposed)
EN: "If the bank later sends a message under an old bank name, that merchant comes back. Merge it again then."
AR: "إذا أرسل البنك لاحقًا رسالة باسم بنك قديم، يعود ذلك التاجر. ادمجه مرة أخرى حينها."
It appears on step 1 (so it informs the choice) and again as the last bullet on the confirm step.

## 6. Confirm step
Second step in the same dialog (the `confirm-delete` pattern), with **Back** to return to step 1 with the selection kept.
- Title: "Merge {n} merchants into {kept}?" (names the kept merchant).
- Red error-style `notice`, first line bold: **"This cannot be undone."** Then bullets:
  - "{N transactions} move to {kept}."
  - "{k merchants} will be deleted: {names}."
  - (only when count > 0) "{d} subscription link(s) will be dropped, because {kept} already has one for the same price." (question 5)
  - the known-limit line.
- Footer: Back, and a **danger** button "Merge and delete {k}". Focus starts on Back (the safe choice), not the danger button.
- While working: the button reads "Merging…", `aria-busy`, `aria-disabled`; Back and close stay usable only before the request starts.
- **Success:** dialog closes, the list refreshes, focus goes to the page heading (the row is gone), toast "Merged {n} merchants into {kept}. {N transactions} moved." (`role=status`).
- **Error:** the dialog stays open on the confirm step, an `alert` banner above the footer: "Couldn't merge. Nothing was changed. Try again." The button is enabled again and takes focus. (The RPC is one transaction, so nothing is half done.) The prototype's "Merge result" control shows both.
- Counts and totals come from the loaded list; the merge refreshes the list afterwards, so totals are not trusted from the client.

## 7. Transactions merchant filter (for 249)
- Hash `#transactions?merchant=<id>` (id is URL-encoded; it can contain spaces and `*`).
- Shown as a removable active-filter chip in the existing chip row: store icon, the merchant's name (`display_name`, else id), x button "Remove filter: {name}". It joins the other filters; "Clear all" removes it too.
- **Month picker while the filter is set: hidden and replaced by one line**, "**All months.** A merchant filter shows every month. Remove it to pick a month." Reason: a month picker that does nothing breaks "visibility of system status". Removing the chip brings the picker back at the last month used. Other filters (search, category) still work on top of the merchant filter, across all months.
- The header sub-line shows "{count} transactions · EGP total" for the merchant (from the same data, not the month).
- A "Back to Merchants" button shows above the title only when the merchant filter is set; the chevron mirrors in RTL. Browser back also works.
- A merchant with 0 transactions gives the empty state: "No transactions for this merchant".
- Nav: Transactions stays the active tab.

## 8. States
All drawn in the prototype (state switcher), EN and AR, light and dark, mobile and desktop.
- **Loading:** five skeleton rows, `role=status` "Loading merchants"; shimmer stops under `prefers-reduced-motion`.
- **Empty (no merchants):** store icon, "No merchants yet", "Merchants appear after the Mac syncs your first bank messages."
- **No search results:** "No merchant matches “{q}”", "Check the spelling, or search by the bank name.", button "Clear search". Search and sort stay visible.
- **Error:** `alert`, "Couldn't load merchants", "Your data is safe. Check your connection and try again.", button "Try again".
- **Long content:** names and bank descriptors wrap.
- **No permission:** not applicable (owner-only app; RLS returns nothing for others, which shows the error state).

## Shared components
Used as they are (no fork, no new component): `listRow` pattern, `avatar`, `chipOf` (selected merchants, active filter chip), `dialogShell`, `dialogFooter`, `field`, `notice`, `pageHeader`, `stateLoading`, `stateEmpty`, `stateError`, `toast`, `web/combobox.js` (category pick, sort, add a merchant, keep a merchant), `web/dialogs/merchant-edit.js` (rename; the dialog already exists and is reused unchanged), the Transactions search input and active-filter chips.

New options or additions (never forks):
1. `combobox`: a `chip` visual option for the row trigger (compact pill, 44px high, colour dot plus name). If the existing trigger already supports a compact variant, use that instead.
2. `icons.js`: glyphs `store` and `merge`.
3. `web/dialogs/merchant-merge.js`: the merge dialog is a **dialog**, not a shared control, so it follows `confirm-delete.js` and `merchant-edit.js` (one dialog module that takes data and callbacks from the screen; the RPC call lives in the screen). It composes only the components above.
4. `web/style.css`: the tab bar columns 4 to 5 and 11px tab labels.

Nothing else. The screen `web/screens/merchants.js` calls the components and passes data, labels and callbacks.

## Impact on tasks 249, 250, 251
- **249** (Transactions merchant filter): matches section 7, including hiding the month picker and the "All months" line, the hash param and the chip. Add the "Back to Merchants" button.
- **250** (Merchants screen): sections 1 to 4, plus the `combobox` chip option and the `store` and `merge` icons. Row layout and the 44px targets as in section 2.
- **251** (merge dialog): sections 5 and 6, including the pre-merge dropped-links count (question 5), danger button, focus rules and both toasts.
- No scope change is needed if the owner accepts the proposals; revisit after the answers.

## Accessibility
- Contrast: tokens only (both themes); red uses `--color-error`, white text on it is at least 4.5:1 in light; check the dark value in the build.
- Never colour alone: the category chip shows a name, the kept merchant has a "Kept" text tag, the error has an icon and text.
- Every icon button has an `aria-label` and a 44px target; chip remove buttons are 44px.
- Dialog: native `<dialog>`, focus to the first control, Esc closes, focus returns to the opener or the heading if the row is gone; dialog title is the accessible name.
- Combobox: trigger has `aria-haspopup=listbox` and `aria-expanded`; arrows, Enter, Esc work.
- RTL: logical properties only; chevrons mirror; bank descriptors and amounts are `dir=ltr` islands; the AR plural for counts uses the app's existing plural helper (the prototype uses a fixed form).
- Mobile bottom tab bar keeps `aria-label` "Main"; the active tab uses `aria-current=page`.

## Prototype limits
The combobox in the prototype copies the behaviour of `web/combobox.js` and opens as a popup, not a bottom sheet. Dialogs open as a bottom sheet under 600px wide in the browser window, not inside the 360px frame. Numbers and merchants are made up.
