# Subscription charges, last paid date, Review "what's missing" (task 234)

**Approved:** 2026-12-01 — whole design as drawn, with every owner-question default: D has Skip only (no storage, no migration), G kept last, nav badge counts all groups except D, declined charges shown with a chip and left out of the total, "Last paid" on "Probably stopped" rows only, tapping a charge does nothing in v1.

Prototype: `prototype.html` (with `prototype.css`, `prototype.js`; CSP meta tag, no inline script or style, no network, tokens from `web/tokens.css`, fonts from `web/fonts/`). The dashed "PROTOTYPE" bar switches screen (Subscriptions or Review), language (EN/AR), theme, list state (normal, loading, empty, error), charges dialog state (normal, loading, empty, error) and "Next save" (works or fails). Deep links: `?view=review`, `?lang=ar&theme=dark`, `?charges=1` to `?charges=6` (charges dialog of that row), `?ask=A|B|D|E|F|G` (the one-question dialog of that case). All names, amounts and dates are made up.

Style, palette, type: unchanged from the approved calm redesign (`docs/design/redesign/DESIGN.md`) and `web/tokens.css`. The brand is fixed, so no new design system was generated. Standards checked: `.claude/skills/ui-ux-standards/SKILL.md`.

## Open owner questions (answer or accept the default)
1. **Case D, "No, this is not a subscription".** Needs a place to store the answer (a migration, for example `merchants.not_subscription boolean`, or a new table). Default: **no storage in v1.** The dialog has Skip only; D items come back on every visit and do not count in the nav badge. If you want a real "No", it becomes a follow-up task with a migration.
2. **Case G (US dollar rate), in or out.** Default proposal: **keep it, last in the order.** Reason: it is the only case that blocks correct totals. Against: Settings > Rates already does the same job, and G is the only case that needs a number field. If you cut it, task 240 drops G and the `number` option of task 239.
3. **Nav badge scope.** Default: the badge counts every group **except D** (D is a suggestion, not a gap; with no "No" answer it would never reach zero). Today it counts category items only. Alternative: category items only, as now.
4. **Tapping a charge in the charges dialog.** Default: **does nothing** in v1 (the rows are plain, not buttons). Opening the transaction detail would stack a second dialog on the first. If you want it, the build closes the charges dialog first, then opens the detail.
5. **Declined attempts in the charges list.** Default: **shown**, with a "Declined" chip, struck-through amount, and **not counted** in "Total paid". This explains a "Failing (declined)" row. Alternative: paid charges only.
6. **"Failing" rows show the last paid date too?** Default: **no.** Only "Probably stopped" does (see 2 below). A failing row's last *successful* charge needs the charges query, so it would cost one more read per row.

## Decisions summary
- **Charges control:** a separate icon button (receipt) between the row and the pencil. Not inside the link dialog, because the link dialog is an edit form and a read-only list inside it would mix two jobs.
- **Last paid:** "Last paid {date}" replaces the renew text on `Probably stopped` rows only, from `subscriptions.last_charge`. No new query.
- **Review cases kept:** A, B, D, E, F, G. **Case C is cut** (reason below).
- **One shared dialog**, "ask one question", used by every case, with a walk through the group.

## 1. Charges per subscription

### Control
`line()` today is `.sub2` = row button + pencil (`.sub2-edit`). New: `.sub2` = row button + **charges button** + pencil. Both buttons are `icon-btn`, 44x44px, 4px apart (the existing `.sub2` gap), so row tap (link dialog), charges and rename never overlap.
- Charges: receipt icon, `aria-label` and `title` "Show charges of {name}" (AR: "عرض خصومات {name}").
- Pencil: unchanged, "Rename {name}".
- Order is receipt then pencil, so the pencil stays at the row end where it is today.
- **Orphan links** (a link with no merchant, so no bank charge) get **no** charges button, the same way they get no pencil today. Nothing disabled is drawn (a disabled button with no reason is worse than no button). The row already says "No charge seen yet".
- The row's accessible name and tap target do not change.

### The dialog (task 237)
`dialogShell`/`dialogFooter` (bottom sheet under 900px, modal from 900px). Title "Charges of {name}", close button (x) and a footer Close (primary). Body, top to bottom:
1. Only for a shared merchant: an `info` notice (see the rule below).
2. A summary strip: "Total paid EGP 594.00" and "6 charges". Declined attempts are not counted.
3. The list, newest first, one row per charge. Each row is the **shared transaction row** (below): title is the bank charge name, meta is "date · account", end is the amount, a "Declined" chip when declined (amount struck through, same as Transactions today).
4. If any charge is declined, a one-line hint "Declined attempts are not counted."
5. Limit: the latest 24 charges. If there are more, one line "Showing the latest 24 of {n}." (A yearly plan has few charges; a monthly one has 24 after two years. A longer history is the Transactions screen.)

Shared transaction row (task 235 pulls `row()` out of `transactions.js`): `txRow(x, { accounts, onClick, showDate })`. The charges dialog needs the date, because the title is the same on every row. So the one new option is **`showDate: true`**, which puts the date first in the meta line ("12 Nov 2026 · Everyday card"). Screens do not copy the row; Transactions passes no `showDate` (it groups by day already). With `onClick` absent the row renders as plain text, not a button (decision 4).

### Which charges belong to a row
- Normal row: transactions where `merchant_id` = the row's merchant **and** `currency` = the row's currency.
- Shared merchant (`r.shared`, for example the App Store bill used by several links): also `amount` = the row's price, because the merchant alone would list every app's charges.
- **Cost of the shared rule:** after a price change, charges at the old price no longer match and drop out of the list. The notice says so in plain words: "This bill is shared with other apps, so only charges of EGP 1,400.00 are listed. After a price change, older charges at the old price are not shown." The same limit already exists in how the link matches charges (migration 021), so the list is consistent with the row.
- Kinds: the card charge kind and `declined`. Not refunds, not cash, not transfers.
- Total paid: sum of paid charges only. Currency is the row's currency, never mixed.

### States
Loading (skeleton rows with `role=status`, label "Loading"), normal, empty ("No charges yet. Bank charges for this subscription appear here after a sync."), error (alert notice "Could not load the charges" with "Try again"; the retry shows the skeleton again). All drawn. The query runs when the dialog opens, not when the Subscriptions list loads.

## 2. Last paid date
- For `status = STOPPED` ("Probably stopped"): meta line 2 shows **"Last paid 12 Aug 2026"** instead of "Renews ...". Reason: a stopped plan has no real renewal, and the old renew text is a guess from a plan that stopped.
- Wording: "Last paid {date}" (AR: "آخر دفعة {date}"). The existing key `lastc` ("Last charge {amount}") stays for the "Price differs" row; it shows an amount, this shows a date, so they are different strings.
- Date source: `subscriptions.last_charge`, already in the row. If it is empty, the line falls back to the renew text.
- "Failing (declined)": **not changed** (owner question 6). It shows the renew text as today.
- The chip "Probably stopped" stays. Nothing else on the row changes.

## 3. Review: what's missing

### Final cases
| # | Case | Kept? | Reason | One question | Writes |
|---|---|---|---|---|---|
| A | Uncategorised merchant | Kept | Today's whole Review. | "What category is {merchant}?" | `merchants.category_id` (and `rules`, as today) |
| B | Subscription link with no website | Kept | No website means no logo (3 of 14 today). | "What is the website of {name}?" | `subscription_links.app_domain` |
| C | Merchant with no website or logo | **Cut** | It overlaps B and D. A linked subscription gets its logo from the link's website (B). An unlinked one is solved when it is linked (D), and the link dialog has the website field. A third list for the same logo would ask the owner the same thing twice. The merchant's own website stays editable from the pencil on Subscriptions. | none | none |
| D | Detected subscription not linked | Kept | `needsLook` today. | "Is {merchant} a subscription? Which app?" | Opens the existing link dialog filled in (inserts `subscription_links`) |
| E | Price differs from plan | Kept | `r.differs`. | "{name} now charges {amount}. Update the plan price?" | `subscription_links.amount` |
| F | Link with no billing cycle | Kept | `noCycle`; left out of the monthly cost until set. | "How often is {name} billed?" | `subscription_links.cycle` |
| G | USD charges with no rate | Kept, owner may cut (question 2) | Blocks correct totals. | "What was the US dollar rate in {month}?" | `rates` (same row as Settings > Rates) |

### The screen
- Header "Review" and one line "{n} things need you. Each one asks a single question."
- One card per case that has items, in a fixed order **A, B, D, E, F, G** (C is cut). A card with no items is not drawn.
- Card header: plain title ("Needs a category", "Needs a website", "Not linked to an app", "Price changed", "Needs a billing cycle", "Needs a US dollar rate"), a count badge, and a text button **"Ask one by one"** that opens the dialog on the first item.
- One short line under the title says why it matters, for example "Without a website there is no logo."
- Rows are the shared `listRow` (letter avatar, name, one meta line, chevron). Tapping a row opens the dialog on that item and the walk continues through the rest of that card.
- Case A keeps today's tools in the build (inline category pick, "Suggested: like X", rules, bulk assign, groups from review-groups and smart-data). They are not redrawn here. The prototype shows A rows with a tap-to-ask behaviour and the suggestion chip so the one dialog can be seen with a category. The build keeps A's inline combobox on the row and uses the dialog for the walk only. This keeps A's bulk tools and does not force the owner to open a dialog for each of many merchants.
- States: loading (skeleton), error (alert notice and Try again), empty ("Nothing is missing. Everything has a category, a website, a price and a billing cycle."), normal. All drawn.
- Nav badge: see question 3. The prototype prints the number it would show in the dashed note.

### The one-question dialog (task 239)
One shared component, `askOneDialog(config)`. It holds no case text, no data fetching and no case logic. The screen passes:
- `question` (the title), `hint` (one line of facts), `control` (one of the five below), `saveLabel`, the item list and the start index, and callbacks `onSave(value)` (returns ok or an error) and `onSkip`.
- Parts: progress "2 of 5" (only when the group has more than one item), the question as the dialog title, the hint, one control, an error line, **Skip** and the primary save button, a close button (x).
- Controls (a `control` option, not forks):
  - `category`: the shared combobox (`web/combobox.js`), plus the suggestion line "Suggested: like X" with a "Use {category}" button when the screen passes one (A).
  - `text`: a website field (`dir=ltr`, lowercased, no auto-capitalise). Used by B.
  - `cycle`: the shared `segmented` (Weekly, Monthly, Quarterly, Half-yearly, Yearly). Used by F.
  - `number`: a decimal field. Used by G.
  - `none`: no control, only the hint and the primary action. Used by D (Yes, link it) and E (Update to {amount}).
- **The walk:** Save writes, removes the item, shows the next item in the same dialog (the progress counts down) and, after the last one, closes with the toast "Saved" (or "All done in this group."). Skip moves to the next item without writing and the item stays in the list. Close (x), Esc and the backdrop close the dialog and keep the list. Skipped items return on the next visit (nothing is stored for a skip).
- Keyboard: focus goes to the control when the dialog opens and after moving to the next item (the prototype leaves focus on the close button; the build must focus the control), Enter saves, Esc closes, focus returns to the row that opened it.

### Per case (copy is in the prototype `T` object, EN and AR)
- **A** "What category is CORNER CAFE NASR 112?" Hint "4 charges, last on 26 Nov 2026". Combobox. Save "Assign". Error "Pick a category first."
- **B** "What is the website of Tunely Music?" Hint "Only this website name leaves your Mac, to fetch the logo. Nothing about your spending is sent." Text field. Save "Save website". Errors below.
- **D** "Is STOREPAY*APPS 9921 a subscription? Which app?" Hint "5 similar charges, about EGP 179.00 a month. Not linked to an app yet." Save "Yes, link it" opens the existing link dialog with the charge filled in (task 199, unchanged), then the walk continues. Skip is the only other answer (question 1).
- **E** "Pixel Studio now charges EGP 179.00. Update the plan price?" Hint "Plan price is EGP 145.00. The last charge was on 22 Nov 2026." Save "Update to EGP 179.00". Skip keeps the plan price.
- **F** "How often is Lumen Notes billed?" Hint "Plan price EGP 60.00. Pick the cycle you pay on." Segmented. Save "Save cycle". Error "Pick how often it is billed."
- **G** "What was the US dollar rate in October 2026?" Hint "3 charges in US dollars wait for this rate." Number field "Egyptian pounds for 1 US dollar". Save "Save rate". Error "Enter a number above 0, like 48.50."

### Validation and errors
- Website (B): trimmed and lowercased, then checked with the same rule as `merchants_app_domain_check` and `merchant-edit.js` (`/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/`, 253 characters at most). The error shows **under the field** with a warning icon and `role=alert`, the field gets a 2px red border and `aria-invalid=true`, and focus goes to it. Typed text is kept. Messages: empty "Enter the website, or Skip."; bad "Type only the website name, like example.com. No https://, no slashes, no spaces."; long "The website name is too long (253 characters at most)." The error is shown on Save, not while typing.
- Save failure (network or database): an alert notice inside the dialog "Could not save. Nothing was changed. Try again.", the typed value and the item stay. Drawn through "Next save: Fails".
- Nothing is flagged before the owner presses Save.

## Shared components used or changed (no copies)
| Component | Change | Task |
|---|---|---|
| `txRow` (pulled out of `transactions.js` `row()`) | New shared home. One new option `showDate`; `onClick` optional (plain row when absent). Transactions and the charges dialog call it. | 235 |
| `dialogShell`, `dialogFooter` | Used as is (charges dialog, one-question dialog). | 237, 239 |
| `listRow`, `avatar`, `chipOf`, `notice`, `card`, `moneyNode` | Used as is. Review rows use `listRow` with the letter avatar. | 237, 240 |
| `stateLoading`, `stateEmpty`, `stateError` | Used as is for both new dialogs and the Review screen. | 237, 240 |
| `segmented` | Used as is (cycle control). | 239 |
| `combobox` (`web/combobox.js`) | Used as is (category control). | 239 |
| `field` | Used as is (website and number). | 239 |
| **New:** `askOneDialog` in `web/dialogs/` | The one dialog above. Review calls it six ways; nothing else does. | 239 |
| **New:** charges dialog in `web/dialogs/` | Thin: loads the charges, passes them to `txRow`. Holds no row markup. | 237 |
| Subscriptions `line()` | One more `icon-btn` (charges) and the "Last paid" line. | 236, 237 |

## Accessibility, RTL, themes, sizes
- Targets 44px: charges button, pencil, row, dialog buttons, segmented items (the prototype uses 44px for the cycle control; the redesign's 36px is not used here), combobox options.
- Every icon-only button has an `aria-label`. The charges button also has a `title`. Row labels are full sentences ("Answer {name}").
- Dialogs are `<dialog>` with `aria-labelledby` on the question. Errors are `role=alert` and linked by `aria-describedby`. Focus ring 3px primary. Colour is never the only signal (declined = icon, word and strike-through).
- RTL: logical properties only; chevrons flip; amounts and bank names are `dir=ltr` or `bdi`; Arabic line height 1.7. Checked in the prototype at 420px and 900px.
- Light and dark: tokens only, the approved dark palette. Contrast is the redesign's table (all pass AA).
- Long content: titles ellipsise, hints wrap, amounts never wrap, mixed Arabic and Latin names use `bdi`.
- Motion: none beyond tokens (0ms under reduced motion).

## Data notes for the build (no migration in this task)
- Charges query: `v_transactions` filtered by `merchant_id`, `currency`, and `amount` for shared merchants, kinds charge and declined, newest first, limit 24 (plus a count for the "latest 24 of n" line).
- Review sources: A `v_review`; B `subscription_links` where `app_domain` is null; D `needsLook` (`!r.orphan && !r.link`); E `r.differs`; F `noCycle`; G `v_transactions.rate_pending` grouped by month (and the month with no `rates` row).
- Question 1 (a stored "not a subscription") is the only item that would need a migration. It is not part of this design's build.

## Risks and not drawn
- A is the only group that can be long. The build keeps A's current inline tools, so the dialog walk is optional there.
- The shared-merchant rule hides old-price charges (stated in the dialog).
- Not drawn: the link dialog and rename dialog (unchanged), the Subscriptions summary cards and filter (unchanged), the tab bar and sidebar (the nav badge is only described).
