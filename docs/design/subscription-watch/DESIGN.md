# Subscription watch: alerts and cancel candidates (task 122)

**Approved:** 2026-11-29: approved by delegation (owner waived review). Approved: this DESIGN.md and prototype.html as written, including the manager decision that the screen gets an "All subscriptions" section using the same row component. The owner has not seen the prototype; any change they ask for later goes back to the designer before the build task.

Flag: **`sub_watch`** (Settings, Features). Style, palette, type and tokens: unchanged, see `docs/design/dashboard/DESIGN.md` (brand is fixed, so `ui-ux-pro-max` was not needed). Rows, dialogs and panels: unchanged from `docs/design/subscriptions/DESIGN.md` (task 071).
Open `prototype.html`. Top bar: language, theme, and screen state (Loaded / Loading / Empty / Error / Flag off). Click a row to expand, the pencil for the edit stub, "Dismiss" on an alert. All data is made up.

## Where it lives
The existing Subscriptions screen, no new route, no tab badge. Section order when the flag is on:
1. **Alerts** (new card)
2. **Cancel candidates** (new card)
3. The 071 sections (Needs attention, Renewing in 7 days, Renewing in 30 days). **"Price increases" is not shown while the flag is on**, because every price rise is an alert (and stays visible in All subscriptions).
4. **All subscriptions** (new, manager decision): every subscription, A to Z by shown name, same row component. A subscription that renews in over 30 days and is neither stopped nor failing was in no section before; now it can be expanded and edited. This section is shown whether the flag is on or off.

In the prototype only 1, 2 and 4 are drawn; the 071 sections are unchanged and omitted.

## Flag off
Nothing of this feature is shown: no Alerts card, no Cancel candidates card, no alert chips, no "Worth it" reasons. The screen is the 071 screen (including "Price increases") plus All subscriptions. No placeholder, no upsell. The build reads `isOn('sub_watch')` once per render. The "Flag off" state in the prototype shows a dashed note explaining this; that note is prototype-only.

## Rule for each alert (no extra data needed beyond existing columns)
| Alert | Chip | Fires when | Message (EN) |
|---|---|---|---|
| Price rise | Price rise (warn, up arrow) | `previous_price` is set, `price > previous_price`, and the change was in the last 60 days. Price drops never alert. | Now EGP 180.00 / month, up from EGP 150.00 (+20%) since 20 Oct 2026. |
| New recurring charge | New (info, plus) | First seen in the last 30 days and detected as recurring (2 or more charges at the same cycle). | New recurring charge of EGP 75.00 / month. First seen 3 Nov 2026, 2 charges so far. |
| Back again | Back again (info, arrow) | A subscription that looked stopped ("Probably stopped") was charged again in the last 30 days. | Charged again on 14 Nov 2026 after 4 months with no charge. |

AR messages: "أصبح الآن ... بعد أن كان ... (+20%) منذ ..."; "رسم متكرر جديد بقيمة ... أول ظهور ...، و2 رسوم حتى الآن."; "تم الخصم مجددًا في ... بعد 4 أشهر بلا خصم." Full set in `watch.js` (`T`).
Newest alert first. One alert per subscription per type. Amounts keep their own currency; amounts and dates are `bdi dir="ltr"` inside RTL text.

## Alert item
Reuses the 071 row (logo, name, raw id, amount line, chevron, edit button; expandable and editable) with the alert chip in the chip line. Under it, aligned to the text (52px from the start): type icon, message (14px), and a **Dismiss** ghost button (44px min height, end side, `aria-label` "Dismiss alert for {name}").

### Dismiss
Session-only, in memory (a `Set` in the screen; no storage, no database column). Reloading the page brings the alerts back. Dismiss removes the item, shows the toast "Alert dismissed. It returns when you reload.", and moves focus to the next Dismiss button, or to the card heading when none is left. When every alert is dismissed the card shows "All alerts dismissed. They return when you reload." Persistent dismissal is not designed; ask if wanted (it needs a table and a migration).

## Cancel candidates
Header: "Cancel candidates", sub line "Worth a second look. Floosy cannot cancel for you." Each item is the same row with **reason chips** (one per reason) and a line "EGP 2,160.00 a year if you keep it" (monthly x 12, yearly as is, in its own currency; currencies are never added). No cancel button: the app cannot cancel anything. No Dismiss here (it is a list, not a notification).

**How they are chosen**, printed on screen under the list (box "How candidates are chosen"):
- Its price rose in the last 12 months. (chip "Price rose 20%")
- Your latest rating for it is "Not worth it". (chip "Not worth it", thumbs-down icon). **Only listed and only used when flag `worth_it` is on**; when off the line is absent and the rule is not applied.
- It charged again in the last 6 months after it looked stopped. (chip "Came back after stopping")
- Footer: "Any one is enough. More reasons rank higher, then by name. We cannot see whether you use an app, so usage is not a reason."

"Not used" is deliberately not a criterion: there is no usage data, and guessing would mislead. Sort: number of reasons desc, then name (no cross-currency cost sort).

## States
| State | Alerts card | Cancel candidates card | All subscriptions |
|---|---|---|---|
| Loaded | items | items + "How" box | rows |
| Loading | two skeleton bars, `role="status"` | same | same skeleton as the rest of the screen |
| Empty | "No alerts right now." + "We tell you about price rises, new recurring charges and charges that come back after stopping." | "Nothing to cancel right now." + "No subscription matches the reasons below." (How box stays) | rows (or the existing screen empty state when there are no subscriptions) |
| Error | `notice err` "Could not load the alerts." + Try again (`role="alert"`, retries this card only) | hidden (its data is the same call) | unaffected |
| All dismissed | "All alerts dismissed. They return when you reload." | unaffected | unaffected |
| Long content | names and raw ids wrap, never truncate | same | same |
| No permission | not applicable (single owner, RLS) | | |
| Flag off | not rendered | not rendered | rendered |

## Responsive, RTL, themes, a11y
- 375px: single column, message wraps under the icon, Dismiss stays 44px, chips wrap. 1280px: same stack in the content card width (prototype caps at 760px).
- RTL: logo and text on the right, edit and Dismiss at the left (logical properties); chevron mirrored as in 071. Numbers `bdi dir="ltr"`.
- Light and dark: tokens only (`--warn`, `--info`, `--err` and their `-bg`), no new colours. Meaning never by colour alone: each chip has an icon and text.
- Each card is a `section` labelled by its heading. Dismiss and edit buttons have names that include the subscription. Focus ring is the global 3px outline. Contrast uses the existing chip pairs.

## Shared components reused (no forks)
071 row with its disclosure, edit button and panel; `.chip`; `.btn-ghost`; `.notice`; `.card`; `stateLoading/Empty/Error`; toast.
**Options to add** (not new components):
1. The subscription row takes an `extra` list of chips/nodes for its chip line (today it picks one chip by section). The alert and candidate cards pass theirs.
2. A thin "alert item" wrapper (row + message line + optional Dismiss) is needed by Alerts and Cancel candidates (the latter without Dismiss). Build it once in `web/ui.js` (or the screen's helpers) with a `onDismiss` option; do not build two.
Icons: thumbs-down, plus, rotate-ccw, arrow-up come from the Lucide library (`web/icon-lib.js`); the prototype uses hand-drawn paths.

## Copy (EN / AR)
Alerts / التنبيهات; Cancel candidates / مرشحة للإلغاء; All subscriptions / كل الاشتراكات; Dismiss / إخفاء; Price rise / ارتفاع السعر; New / جديد; Back again / عاد من جديد; Not worth it / لا يستحق; How candidates are chosen / كيف نختار المرشحة; Try again / حاول مرة أخرى. Full set in `watch.js` (`T`).

## Build notes
Alert and candidate rules are pure functions over the existing subscriptions rows (`previous_price`, price, first seen, last charge, status) and, for one rule, the latest `worth_it` rating. No new table. Thresholds (60 / 30 / 30 days, 12 / 6 months) are constants in one place.

## Result of approval
2026-11-29: approved by delegation. Prototype checked with a node fake-DOM smoke render (all states, EN and AR, dismiss, expand); real browser click-through (375px / 1280px, RTL, dark) still needs a human.
