# Subscription category, hand assignment, Subscriptions on stored links (task 271)

**Status: awaiting owner approval of the prototype.** Build tasks 276, 277, 283, 284 and 285 do not start before an `**Approved:**` line is added here.

Prototype: `prototype.html` (one file, no network, fonts from `web/fonts/`). The dashed bar switches language (EN/AR), theme (light/dark) and "Picker" (closed/open), and opens every dialog state. Direct links: `?lang=ar&theme=dark&open=tx:1&picker=1`. `open` = `link:1|2|9`, `tx:1|2|3|4`, `ch:1|3|8`. All names, amounts and merchants are made up. Style, tokens, row, chips and dialog come from the approved `docs/design/redesign/` and `docs/design/subscription-logos/`; combobox, categoryChip and txRow look as they do in `web/`.

## Owner decisions (2026-12-01)
The owner approved D1-D6 as recorded in task 271 and D7-D12 exactly as proposed (D7 = R1).
- **D1** subscription category = link category, else merchant category, else uncategorised.
- **D2** a linked transaction counts under its subscription's category: `coalesce(category_override, kind default, linked subscription's category, merchant category, 'uncategorised')`.
- **D3** the empty choice in the link dialog reads "Same as merchant (<category>)" and saves null.
- **D4** MCP `set_subscription_link` takes `category_id`. **D5** stored link, not amount matching. **D6** the Review inbox does not change.
- **D7 = R1** a charge, refund or declined row is auto-linked when its merchant has exactly one link, at any price. **No** "every charge" switch in the link dialog (that was R2).
- **D8** a merchant gaining a second link: `auto` rows lose their link, `manual` and `claude` rows stay.
- **D9** a deleted link: its rows go back to `auto` and the rule re-runs. A `manual` row loses its hand link.
- **D10** "Not a subscription" is a hand-set empty link, never auto-linked again. "Automatic" returns the row to `auto`.
- **D11** MCP writes `claude`, the web writes `manual`. The DB refuses `claude` over `manual`. The auto rule never touches `manual` or `claude`.
- **D12** a detected row belongs to a link when the transaction of its last charge (same merchant, date, amount, currency) is linked to it. A link with linked charges but no detected row shows its last charge, with no status chip.

## 1. Link dialog: category (answer to Q1)
The category field sits after Plan, before Price. It is the shared `combobox` with `chip: true`, `searchMin: 7`, like merchants. Because `chip` hides the visible label, the dialog draws the label above it with the same `.lbl` span the Cycle field already uses; the combobox keeps its `label` for screen readers.
- Options: first "Same as merchant (<merchant category>)" (value empty, saves null, D3), then a separator, then the user's categories with their icon and colour.
- Help line under it: "Its charges count under this category everywhere." (AR: تُحسب خصومات هذا الاشتراك تحت هذا التصنيف في كل مكان.)
- Because of R1, no switch is added. Two plain lines of help instead, both from the shared `hint` and `notice`:
  - For a merchant that has exactly one link (Tunely, CloudBox), one `hint` at the top: "Every charge from <merchant> is linked to this subscription, at any price. Open a charge to mark one that is not." This is the Amazon warning the owner accepted in D7.
  - When adding a second link for a merchant that already has one, one `notice` (warn): "<merchant> already has a subscription. With two, charges are no longer linked automatically. Open each charge and pick its subscription. Charges you set by hand stay as they are." (D8).
- Remove link: a hint "Charges linked to it go back to Automatic. Ones you set by hand lose that link; Undo restores them." (D9). Undo is the existing toast. The build must remember the ids of the rows it unlinked so Undo can put the same rows back.
- Next renewal, website and note are unchanged and not redrawn (a line in the prototype says so).

## 2. Subscriptions row: category chip (Q2)
One read-only `categoryChip` (icon tile and name, no pill) in the row's meta, on its own line between the plan line and the renewal line. It shows the subscription's category by D1: the link's own category, else the merchant's, else "Uncategorised" (CloudBox shows Software from the merchant, Photo Vault shows Uncategorised). It is not in the end slot, so it never competes with the one status chip. An unlinked detected row has no subscription, so it shows no category chip. Row height grows by one line (about 24px); long names still ellipsise.

## 3. Transaction dialog: Subscription field (Q3)
A `combobox` ("Subscription") under Category, shown only for charge, refund and declined rows. Saved with the dialog's Save, like Category. `searchMin: 7` so the search box appears with many links.
- Options in order: "Automatic (<result or None>)", "Not a subscription", a separator, then one option per link with its logo and name and the plan in muted text.
- "Automatic (<result>)" shows what the rule gives now: the merchant's single link (Tunely Music), "None" for a merchant with 0 or 2+ links (App Store).
- "Not a subscription" saves a `manual` row with no link (D10), for example an Amazon shopping charge. It is how the owner fixes the R1 false match.
- A link option saves `manual` with that link. "Automatic" saves `auto` and the rule runs.
- When the row's source is `claude`, one `hint` under the field: "Set by Claude. Choose a subscription or Automatic to change it." It disappears once the owner picks a value. A `manual` row has no note.
- Help line: "Automatic links a charge to the only subscription of its merchant."
- States drawn: one link (Automatic shows the link), three links (Automatic (None)), "Not a subscription" selected, set by Claude. Opened list drawn in EN and AR.
- **Shared component change:** the combobox option needs one new optional field, `logo` (a `data:` URI or null; null shows the first letter), drawn by the shared `avatar` at 24px in the option lead slot, and a muted `sub` text after the label. The combobox keeps one implementation; no fork. (The prototype's Category field in this dialog is today's, not redrawn beyond the label.)

## 4. Subscriptions screen on stored links (Q4)
Chip order is unchanged and still holds: **Failing > Probably stopped > Price differs > No charge > Not linked**; at most one chip per row. Only the sources change:
| Chip | Now means |
|---|---|
| Failing, Probably stopped | the mapped detected row's status (D12) |
| Price differs from plan | the last **linked** charge's amount is not the link price. Row line: "Last linked charge EGP 179.00 · 20 Nov · Renews 22 Dec". |
| No charge seen yet | the link has no linked transaction |
| Not linked to a subscription | a detected row whose last charge is not linked (copy changes from "...to an app" because a subscription is no longer only an app) |
| none | healthy; also a link with linked charges but no detected row, which shows "Last charge EGP 49.00 · 12 Nov" (D12) |
Previous price and cycle come from the mapped detected row; if there is none, the link's own cycle. "Needs a look" counts Failing, Stopped, Price differs, Not linked (as today). The old "merge an orphan link with an unmatched charge after a price change" rule from task 199 is gone: a price change no longer breaks the link, so nothing needs merging. The "Use EGP 179.00" button in the link dialog's price notice stays (it still updates the plan price).
Drawn rows: Tunely (healthy, own category), CloudBox (category from merchant, USD), Streamly (Failing), Fitly Gym (Probably stopped), Pixel Studio (Price differs), Lumen Notes (No charge seen yet), Photo Vault (linked charges, no detected row), STOREPAY*APPS (Not linked). Loading, empty and error states are unchanged from `subscription-logos` and not redrawn.

## 5. Charges dialog (Q5)
- A row with a link lists that link's linked transactions, any price (Pixel Studio shows 179.00 and 145.00 together). The "shared merchant" notice is **not shown** for it, because nothing is filtered by amount any more. A `hint` replaces it: "These are the charges linked to this subscription, at any price. To link or unlink one, open it."
- A row without a link (unlinked detected row) keeps today's merchant filter and keeps the shared notice, with one added sentence: "Link each charge to its subscription to see them here." So the notice is still needed, only there.
- The list uses `txRow`; tapping a row opens the transaction dialog where the Subscription field lives. Total and count are as today.
- Build note: the dialog needs `linkId` (rows by `subscription_link_id`) or the current merchant args; no new component.

## 6. Strings and components (Q6)
All new strings are in the prototype `TXT` object, EN and AR. New or changed copy: Category, help line, "Same as merchant (...)", the two link-dialog notices, Remove help, Subscription, Automatic (...), None, Not a subscription, Set by Claude, search labels, the charges hint and extended shared notice, "Not linked to a subscription".
Components used, all existing: `combobox`, `categoryChip`, `chipOf`, `field`, `listRow`, `notice`, `txRow`, `avatar`, `segmented`, `openDialog`, `toast`. **No new component.** One option on an existing one: `combobox` option `logo` and `sub` (section 3).

## Accessibility, RTL, themes
- Colours are the approved tokens (AA in light and dark). Meaning is never colour alone: every chip has an icon and a word; the category chip has an icon and a name.
- Targets 44px. The combobox trigger and options are 44px; under 900px the list is a bottom sheet with a Close button; Esc closes and returns focus to the trigger. Arrow-key navigation is the real component's, not rebuilt in the prototype.
- RTL: logical properties; names isolated with `bdi`; amounts `dir=ltr`; chevrons flip; the combobox panel anchors to the trigger's end edge in RTL.
- Dark mode is the approved dark palette. The prototype checks a 500px width in both languages.

## Risks and not drawn
- Amazon-style merchants: R1 links all their charges until the owner marks the odd ones "Not a subscription". The hint in the link dialog tells the owner up front.
- A hand link is lost when its link is deleted (D9); Undo needs the build to keep the row ids.
- The protection of hand links from Claude relies on clients sending the right source (D11).
- Not drawn: the category's own dialog, the Review inbox (D6), loading and error states of the list and dialogs, the full link dialog fields (renewal, website, note), keyboard navigation inside the combobox (the real component has it).

**Approved:** by the owner on 2026-12-02 ("Approve design").
