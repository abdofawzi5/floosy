**Approved:** 2026-12-01 — owner approved revision 2 in chat (both edit dialogs, merge rule, no icon choice, skip shared merchant logo; no chip on healthy rows and Undo on remove as defaults).

# Subscription logos and app links (task 199)

**Status: awaiting owner approval of revision 2.** Owner decisions of 2026-12-01 are applied (see "Owner decisions"). Build tasks 203 onward do not start before an `**Approved:**` line is added here.

Prototype: `prototype.html` (one file, no network, fonts from `web/fonts/`). The dashed "PROTOTYPE" bar switches language (EN/AR), theme (light/dark) and list state (normal / loading / empty / error). Click a row to open its dialog. Click "Add subscription" for the no-charge case. `?lang=ar&theme=dark&open=5` opens a state directly (open = 1 to 7 for a row). All apps, amounts and charge names are made up.

## Owner decisions (2026-12-01, applied in revision 2)
1. **Keep both edit dialogs.** Each row opens the link dialog (tap the row) and has a pencil button at the end for the existing merchant rename and website dialog (`merchant-edit.js`). Drawn in the prototype (`?merchant=2`). The pencil is hidden on rows with no bank charge yet (no merchant).
2. Healthy linked rows have no chip (designer default, not asked).
3. **Price-change merge approved as proposed** (one orphan link and one unmatched charge for that merchant and currency; otherwise link by hand).
4. **Icon choice dropped.** No icon column, no icon picker in the dialog.
5. Remove link uses Undo (designer default, not asked).
6. **Shared merchant logo skipped.** When a merchant is shared by several links (for example the Apple bill), the avatar goes link logo, then first letter.

## Alignment (not re-opened)
Style, tokens, avatar tile, fallback order, chips, list row, summary cards and the "Latest bank SMS" cue come from the approved `docs/design/redesign/DESIGN.md` (approved 2026-12-01). The summary (monthly and yearly cost, renewing in 7 days) is unchanged and not redrawn; it uses the link price when a link exists. The prototype copies the tokens and shared component CSS from the redesign prototype. Only the link dialog layout and a few small rules (`.dlgsrc`, `.err`, `.hint`) are new, and all use existing tokens.

## Logo source decision (planner default, kept)
- The Mac sync fetches the logo from the link's `app_domain` and stores it as a `data:` raster URI. Only the domain name leaves the Mac. The browser never fetches a third-party image. CSP stays `img-src 'self' data:`. No hotlinking.
- Fallback order (the `avatar` component, revision 2): 1. link logo, 2. merchant logo, only when the merchant is not shared by several links, 3. first letter. The picked-icon level is not used for links: the screen passes no `icon`. (The shared `ui.js` avatar still has an icon level for other callers; task 203 must not pass one for links.) Only `^data:image/(png|x-icon|gif|jpeg|webp);base64,`. No SVG, no http(s). A broken image falls to the next level on the `error` event (build behaviour; the prototype uses valid images, so it does not draw this).
- Why the link and not the merchant: every Apple subscription shares one merchant, so a merchant logo would be the same for all. The link's `app_domain` is per subscription.

## User flow
1. Owner opens Subscriptions. Rows show logo, name, plan and cycle, renewal line, price, at most one status chip.
2. Owner taps a row. One dialog opens. For a detected charge not yet linked, the dialog is "Link to an app" and is prefilled from the charge. For a linked row it is "Edit subscription".
3. Owner sets name, plan, price, cycle, next renewal and app website. The logo preview and the line "Showing: ..." update as they type.
4. Save creates or updates the link (`subscription_links`). The row updates. The logo appears after the next Mac sync, and the dialog says so.
5. For a subscription with no SMS charge yet (App Store), the owner taps "Add subscription". Same dialog, empty, with currency choice. It saves a link with no merchant.
6. "Remove link" deletes the link, shows a toast with Undo (redesign rule 6, undo over confirm).

## The six states (rows in the prototype)
| State | Example (made up) | Avatar | Row detail | Chip |
|---|---|---|---|---|
| Logo present | Tunely Music | link logo | Family · Monthly / Renews in 2 days · 3 Dec | none |
| Merchant logo only | CloudBox | merchant logo | plan, renewal, "about EGP" for USD | none |
| Shared merchant (merchant logo skipped) | Orbit VPN (Apple-style shared bill; a merchant logo exists but is not used) | first letter | yearly price, renewal 9 Mar | none |
| No logo yet (fallback) | Lumen Notes (domain set, sync pending) and Pixel Studio, Fitly Gym (no domain) | first letter | same lines as above | per state |
| Linked, no SMS charge yet | Lumen Notes | letter | "Waiting for the first charge · Renews 15 Jan" | "No charge seen yet" |
| Unlinked detected | STOREPAY*APPS | letter | raw name, cycle, renewal from the charges | "Not linked to an app" |
| Price changed | Pixel Studio | letter | "last charge EGP 179.00 · Renews 22 Dec", amount shown is the plan price | "Price differs from plan" |
| Probably stopped (existing) | Fitly Gym | letter | "No charge since 12 Aug 2026" | "Probably stopped" |

Healthy linked rows have no chip: calm rule, a chip means "look at this". A link is shown by having a plan and a name, not by a badge.

### Price changed: how the link stops matching
The link matches a charge on (merchant, currency, amount) (migration 021). When the price changes, the old link no longer matches and the new charge looks unlinked. The design merges them for display only when it is safe: exactly one orphan link and exactly one unmatched detected charge for the same merchant and currency. They show as one row (the link's name and logo, the new last charge). The dialog shows a warning notice "The last charge was EGP 179.00. Your plan says EGP 145.00." and a button "Use EGP 179.00" that fills the price. Saving updates the link amount, so it matches again. Totals use the link amount, as approved.
If more than one orphan or unmatched charge exists for that merchant (typical for Apple), no merge is guessed: the orphan link shows as "No charge seen yet" and the new charge as "Not linked to an app". The owner links the new charge by opening it and, in the dialog, typing the name. Risk noted below.

## Screen: Subscriptions list
Changes versus the redesign: only the rows' data and the new "Add subscription" button (outline, in the page header; there is no primary action on this screen). Everything else (alert notice, All / Needs a look segmented filter with counts, one list, no repeated cards) is as approved. "Needs a look" counts: price differs, probably stopped, not linked.
- Row: `listRow` with `avatar` (40px), name (`<bdi>`), meta 1 = plan · cycle, meta 2 = renewal line, end = amount (`moneyNode`), cycle word, "about EGP" for USD, one chip. Accessible name "Edit {name}" or "Link {name} to an app". Chevron only from 600px.
- States: loading (static skeleton rows with a 40px tile), empty ("No subscriptions yet" + "Add subscription"), error (alert notice "Could not load subscriptions" + Try again, last list kept below), normal.
- Long content: names and plan wrap in the meta lines, the title ellipsises, amounts never wrap. Mixed Arabic/Latin names are isolated with `<bdi>`.

## Screen: link dialog (edit, link, add)
One dialog, `openDialog` (bottom sheet under 900px, modal from 900px). Footer: leading text button "Remove link" (only for an existing link), Cancel, Save (primary).
Top block: `avatar` at 64px plus "Showing: {App logo from the link | Merchant logo | Icon you picked | First letter (no logo yet)}". If a website is set and no logo has arrived: "Logo is on its way. It appears after the next Mac sync."
Then, in order (the pencil on the row opens the separate merchant dialog: bank name read-only, merchant name, merchant website, same domain check, "logo appears after the next Mac sync"):
1. A notice when needed (price differs, not linked yet, no charge yet). One notice at most.
2. Read-only facts for a detected charge: bank charge name (`dir=ltr`) and last charge.
3. **Name** (required, 80, `dir=auto`). 4. **Plan** (optional, 80). 5. **Price** and **Currency** (currency is read-only for a detected charge because it is part of the match key; a choice of EGP, USD, EUR when adding). 6. **Billing cycle**: segmented "Use the detected cycle", Weekly, Monthly, Quarterly, Half-yearly, Yearly. 7. **Next renewal** (date, optional; empty uses the date worked out from charges). 8. **App website** (domain, `dir=ltr`, lowercased, same rule as the database check) with the privacy line "Only this website name leaves your Mac, to fetch the logo. Nothing about your spending is sent." 9. **Note** (optional, 500).
Validation (inline under the field, warning icon, `role=alert`, `aria-invalid`, focus to the first bad field, typed text kept; no flagging before Save): name empty or over 80, price not above 0, website not a bare domain or over 253, note over 500. Backdrop click with typed text shows "You have unsaved changes" instead of closing. Save shows the toast "Saved". Esc and Cancel close.
Copy for every string is in the prototype `TXT` object (EN and AR).

## Shared components (add or extend, no copies)
| Component | Change | Data it needs |
|---|---|---|
| `avatar` (redesign 214, replaces `logoIcon`) | none new beyond the redesign: levels link, merchant (skipped when shared), letter; returns which level it used so the dialog can say it | `{linkLogo, merchantLogo, name}`, size (no `icon` for links) |
| `listRow`, `chip`, `notice`, `segmented`, `field`, `moneyNode`, `openDialog`, `toast` (with Undo) | used as is | as in the redesign |
| **new: `subscriptionLinkDialog({sub, onSave, onDelete})`** in `web/dialogs/` (like `merchant-edit.js`) | the one dialog above; the Subscriptions screen only calls it | the row's link or detected charge, cycle list, icon list, translations |
| `merchant-edit.js` | kept: opened from the row pencil on Subscriptions and from Transactions | unchanged |
`merchant-edit.js` is reached from the row pencil (revision 2: both dialogs kept). The build passes `shared` (merchant has more than one link) to `avatar` so it skips the merchant logo.

## Data needed from `subscription_links` and the sync
Link: `id, merchant_id, currency, amount, name, plan, cycle, next_renewal, app_domain, note`. Logo: the sync must write a logo per link (a `logo_data` column on `subscription_links`, or a join) and the web must read it. That is a new migration (022) and a sync change (tasks 200, 202); the build must not start the web task until they exist. Detected rows: `subscriptions` (cycle, next_renewal, status, last charge). Rate: the saved USD rate used by Overview for "about EGP".

## Accessibility, RTL, themes, sizes
- Contrast: all colours are the approved tokens (redesign contrast table: all pass AA in both themes). The chip text is `--color-text`; only the icon carries colour. The avatar has a 1px border so a white logo still has an edge on dark.
- Targets 44px (rows, buttons, segmented items are 36px inside a 44px-high control group; see note). Focus ring 3px primary. Keyboard: row is a button, dialog traps focus and returns it to the row, radio groups are labelled. Meaning is never colour alone (icon and word on every chip).
- RTL: logical properties only; the avatar and amounts do not mirror; chevron flips; names, charge names and domains are isolated (`bdi`, `dir=ltr`). Arabic line-height 1.7, no letter-spacing. The prototype checks overflow at 320px in the dialog (none).
- Dark mode is the approved dark palette, not inverted.
- Motion: none beyond the redesign tokens (0ms under reduced motion).
- Note for the build: the segmented items are 36px tall in the redesign; inside the dialog the cycle control should use `min-height: var(--button-min-height)` (44px). The prototype uses the redesign size.

## Decisions for the owner
All six are answered (see "Owner decisions"). Remaining: approve revision 2.

## Risks and not drawn
- The logo shows only after the Mac sync runs; until then the letter shows. The dialog says so.
- Price changes on shared Apple merchants can leave an orphan link plus an unlinked charge (see above).
- A pencil and a row tap are two separate targets on one row (44px each, 8px apart by the row layout); the owner may find two edit paths confusing. Revisit after use.
- Not drawn: the Subscriptions summary cards (approved, unchanged), the old expanded transaction panel (the redesign removes it), logo fetch failure on the Mac (sync task 200).
