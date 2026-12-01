**Approved:** 2026-12-01 — owner approved revision 1 in chat. Decisions 3-5 approved as the designer defaults (donut in "More detail", "Latest bank SMS" cue, "Worth it?" label). Totals use the link amount.

# Floosy calm redesign (task 212)

**Status: awaiting owner approval.** No build task (213 to 220) starts before the approval line is added here.

**Owner feedback, round 1 (2026-12-01, relayed by the main session; applied in this version):**
- Decided: language and theme switches live only in Settings > View and on Login. **Yes.**
- Decided: Review keeps the current **no-undo** behaviour. The Undo proposed for Review is removed. Undo stays for deleting a cash expense (Transactions).
- Review's category picker is the shared custom combobox (`web/combobox.js`) with category icon and colour, and it is searchable. Not a native `<select>`.
- Review rows are compact: one row per merchant inside one card, so more merchants fit on a screen.
- Subscriptions gets a summary at the top: renewals in the next 7 days, monthly cost total and yearly cost total, with yearly-billed plans normalised and named.
- Still open: questions 3, 4 and 5 (see "Open questions"). The proposals stay as defaults until the owner answers.

Files: `prototype.html` (one file, no network; fonts load from `web/fonts/`). The dashed "PROTOTYPE" bar is not part of the app. It switches language (EN/AR), theme (light/dark) and state (normal/loading/empty/error), and its "Contrast check" button measures every token pair live. "Login screen" opens the sign-in view. A URL like `prototype.html?lang=ar&theme=dark&state=empty#subscriptions` opens a view directly. All names, amounts and messages are made up.

Folder note: task 212 named `docs/design/calm-redesign/`; the main session asked for `docs/design/redesign/`. This folder is the one; tasks 213 to 220 now point here.

## Goal
The owner said the app "is not easy to use and not visually relaxing". The target is **calm, easy, trustworthy**. The redesign fixes the AUDIT.md P1 items and the P2 items that cause noise (density, repeated cards, chips per row, missing states) without new features.

## Style
**Calm minimal** (catalogue in `.claude/skills/ui-ux-standards/SKILL.md` section 9). In `ui-ux-pro-max` terms this is "Minimalism & Swiss Style" (`rtl_level: full`, accessibility risk low). The tool's default for "personal finance" was Glassmorphism with Caveat/Quicksand fonts. It was rejected: blur and translucency make contrast unpredictable, it ignores reduced transparency, it adds visual noise, and the brand fonts (IBM Plex Sans / Plex Sans Arabic / Plex Mono) are already approved.

Seven rules the whole app follows:
1. **One hero number per screen.** Everything else is smaller and muted.
2. **Neutral surfaces; colour only means something.** The brand teal is for the primary action, the selected nav item and the meter fill. No large colour fills.
3. **Status = icon + word on a neutral chip.** Chips are `--color-surface-sunken` with text in `--color-text`; only the icon carries the semantic colour. That fixes the `.chip.ok` 4.47:1 problem and removes the coloured patches from lists.
4. **One primary button per view.** Others are outline or text buttons.
5. **Detail is one tap deeper.** Rows show at most: logo/icon, name, one meta line, amount, one status chip. The rest is in the row's dialog. Disclosures go one level deep only.
6. **Undo over confirm, except Review.** Deleting a cash expense acts at once and shows a toast with Undo. Disabling a category is undone with the same switch. **Review keeps the owner's no-undo rule:** an assigned merchant disappears and a toast confirms it, with no Undo.
7. **Quiet chrome.** Sidebar (desktop) or top bar plus 4 tabs (mobile). Language and theme switches are only in Settings > View and on Login (owner decision).

## Decisions on the AUDIT.md open items
| Item | Decision |
|---|---|
| Green hero fill (A:O-1, B:S6) | **Dropped.** The hero is a normal surface card. The number is `--color-text` in Plex Mono at `--text-hero-size`. Teal appears only in the "left after spending" meter. |
| Conic-gradient "Custom" swatch | **Dropped.** The Custom swatch is a neutral circle with a dashed `--color-border-strong` outline and a pipette icon, labelled "Custom". |
| Skeleton shimmer gradient | **Dropped.** Skeletons are static `--color-surface-sunken` blocks shaped like the final content (NN/g: shimmer is optional and can distract). |
| Popover shadow | **Kept, as the only shadow:** token `--elevation-popover`, used by combobox panel, dialog, toast, Review bulk bar and the mobile FAB. |
| Result: calm rule | "No gradients at all; one shadow token." 213 updates section 6 and the checklist line in `ui-ux-standards/SKILL.md` to say this. |
| "Updated <time>" cue (A:X-8) | **Build it now with existing data:** "Latest bank SMS: today, 09:14", from the newest `occurred_at` of bank (SMS) rows in `v_transactions` (`source <> 'manual'`). No schema change. It is honest wording: it is the newest message time, not the sync time. Shown in the page header of Overview, Transactions and Subscriptions. A true "Last synced" needs a timestamp written by `ingest()` (a migration and a security-sensitive change). **Deferred** to the planner. |
| 12px spacing (79 uses) | **Add `--space-12`.** It is the gap inside rows and between a label and its control; mapping all 79 to 8 or 16 would change every layout for no calm gain. |
| h2/h3 mapping, raw sizes 18 to 32 | Fixed by the type tokens below. Weights only 400 and 600 (500 for caption). |
| Card border 1.26:1 | **Kept light.** Card outlines are decorative; cards are told apart by surface vs background and spacing. Input, checkbox, switch and segmented outlines use the new `--color-border-strong` (3:1 or more). |
| Donut (A:O-7) and Overview density (A:O-2) | Overview main view: hero, "Needs a look", "Where it went" (top 5 + Other), pace chart. Everything else sits in "More detail" disclosures. The donut moves into "More detail" as "Share by category", 5 slices + Other (not drawn in the prototype; same component as today). |

## Token changes (diff against `web/tokens.css`)
Added (+), changed (~), unchanged values are not listed. Light / dark.

**Colour**
- `+ --color-surface-sunken`: `#F3EEE5` / `#10231F`. Chips, skeletons, segmented track, avatar tile, hover. Replaces the derived `--muted-bg` in `style.css`.
- `+ --color-border-strong`: `#7E8A84` / `#6E8780`. Outlines of inputs, selects, checkboxes, switches, outline buttons, removable chips. Replaces the derived `--input-border`.
- `+ --color-border` dark value `#2A413B` (dark had none in `tokens.css`).
- `~` no other colour values change. `--color-success` light stays `#1E7A4C`; the chip issue is solved by rule 3, not by a new shade.
- Use of `--color-accent` (gold `#E8B84A`, 1.84:1 on white) is decorative only: the logo dot. Gold text uses `--color-accent-text`.

**Type** (one value per role; mobile values in a `max-width:899px` block)
- `~ --text-h1-size`: 36/28 becomes **28 desktop / 24 mobile** (page title; quieter next to the hero number).
- `~ --text-h2-size`: 28/24 becomes **20 / 18** (section title).
- `~ --text-h3-size`: 20/18 becomes **16 / 16**, weight 600 (card title).
- `+ --text-hero-size`: **40 / 32**, Plex Mono 600, line-height 1.15. Shrinks with `min(…, 9vw)` only below about 360px so 320px reflow holds.
- `+ --text-kpi-size`: **20**, Plex Mono 600 (secondary figures: left after spending, subscription totals, dialog amount).
- Body 16, small 14, caption 12 unchanged. The currency code inside an amount uses the body font at 0.85em, so `ج.م` is not drawn in a monospace fallback.

**Spacing:** `+ --space-12: 12px`. Scale is now 4/8/12/16/24/32/48.

**Radius:** `+ --radius-chip: 999px`. Cards 16, buttons 12, avatar tile `--radius-icon-tile` 23% unchanged.

**Elevation:** `+ --elevation-popover: 0 8px 24px color-mix(in srgb, var(--color-text) 14%, transparent)` (18% today, softer). Nothing else has a shadow.

**Motion:** `+ --motion-fast: 120ms` (hover, switch), `+ --motion-base: 200ms` (disclosure, sheet), `+ --ease-standard: cubic-bezier(.2,0,0,1)`. Under `prefers-reduced-motion: reduce` both durations are `0ms`. No looping animation anywhere.

**Layout:** `+ --topbar-h: 56px`, `+ --tabbar-h: 64px`, `+ --sidebar-w: 240px`, `+ --content-max: 1080px`, `+ --reading-max: 720px` (Settings), `+ --avatar-size: 40px`. `html{scroll-padding-block: calc(var(--topbar-h) + 16px) calc(var(--tabbar-h) + 16px)}` so focus is never hidden under the bars (SC 2.4.11). The Review bulk bar uses `--topbar-h` instead of `60px`.

**Focus:** unchanged: 3px `--color-primary` outline, 2px offset.

## Contrast (WCAG 2.2 AA), measured in the prototype
Measured by the prototype's "Contrast check" from the computed token values, both themes. Text needs 4.5:1; UI outlines, icons and chart marks need 3:1. **All pass.**

| Pair | Light | Dark |
|---|---|---|
| text / background, surface, sunken, primary-tint | 13.27, 14.06, 12.16, 11.86 | 15.18, 13.44, 14.57, 8.90 |
| text-muted / background, surface, sunken | 6.12, 6.49, 5.61 | 8.65, 7.66, 8.31 |
| primary / surface, background, primary-tint | 7.80, 7.36, 6.58 | 7.17, 8.10, 4.75 |
| on-primary / primary | 7.80 | 8.10 |
| success / surface | 5.33 | 6.62 |
| warning / surface, sunken | 5.92, 5.12 | 6.40, 6.94 |
| error / surface, sunken | 6.54, 5.66 | 5.60, 6.07 |
| info / surface, sunken | 5.57, 4.82 | 6.59, 7.15 |
| accent-text / surface | 5.92 | 8.19 |
| toast: background / text | 13.27 | 15.18 |
| border-strong / surface, background, sunken (3:1) | 3.59, 3.39, 3.10 | 3.91, 4.42, 4.24 |
| chart-gray, chart-other / surface (3:1) | 4.86, 3.19 | 6.25, 3.86 |
| `--pal-1..10` / surface (3:1), lowest | 4.03 (pal-9) | 3.83 (pal-4) |

Language does not change colours; EN and AR use the same pairs. Scripted checks also found no tappable control under 24px (all main controls are 44px) and no horizontal overflow at 320px in any screen, state, theme or language (the Settings tab strip scrolls in its own container, which is allowed).

## Component inventory
Everything lives once in `web/ui.js` (or `format.js` / `i18n.js`); screens call it. Names are proposals for 214.

**Change existing**
| Component | Change |
|---|---|
| `toast` | One always-present `role=status` node; 6s; pauses on hover/focus; optional `{action:{label,onClick}}` for Undo (not used by Review). |
| `openDialog` / `dialogShell` | Backdrop click closes only if nothing was typed; otherwise shows an inline "unsaved changes" line. Focus returns to the opener, or to `main` if the opener is gone. Footer option: one primary, Cancel, optional leading text action (Delete). Sheet uses `dvh`. |
| `errorBanner` / `stateError` | Built on `notice`; always a translated message; `retry` callback; `stale` mode shows the message above the last good data; no `body:' '` hack. |
| `stateEmpty` | Icon, title, one line, optional action; `compact` option for inside a card. |
| `stateLoading` | `shape` option (hero, rows, cards); static blocks; `role=status` text "Loading". |
| `chip` | One generic `chip(kind, icon, text)`; neutral fill, coloured icon; `removable` option (44px, used for active filters). |
| `logoIcon` becomes `avatar` | See "Logo slot" below. |
| `segmented` | `aria-pressed` buttons in a labelled group; optional count per item. |
| `switchControl` | `role=switch`, text label beside it ("On"/"Off"; one word pair everywhere, B:F3). |
| `disclosure` | The only expand/collapse; one level; chevron flips in RTL. |
| `field` | Visible label always; `dir="auto"` on free text; error with icon and `aria-invalid`. Login uses it. |
| `combobox` | **Every picker uses it, no native `<select>` anywhere** (Review row and bulk bar, transaction dialog, add expense, filter sheet, default currency). Owns `.field`; outline `--color-border-strong`; panel uses `--elevation-popover`; logical `inset-inline`; bottom sheet under 900px. Category pickers pass the category `icon` and colour per option (lead tile in the trigger and in each option) and `searchMin: 0`, so search is always shown; search matches the English and Arabic names (option `labelAr`). The panel lives inside the trigger's container so it works inside a modal dialog. Keyboard: Down/Up/Enter/Space open, arrows move, Enter picks, Esc closes and returns focus, Tab closes. |
| `monthPicker` | Unchanged behaviour; arrows flip in RTL. |

**New**
| Component | Use |
|---|---|
| `moneyNode(amount, currency, {sign})` | Mono, tabular, bidi-isolated; EN `−EGP 1,234.50`, AR `−1,234.50 ج.م`; currency code in body font. Replaces 8+ local copies. |
| `notice({kind, icon, title, body, actions, role})` | All banners and insight lines. |
| `card({title, action}, ...children)` | Every card; `h2` styled as card title. |
| `listRow({lead, title, meta, end, chip, onClick, label})` | Transactions, Subscriptions, Overview "Needs a look", Settings rows. One accessible name that includes the amount (fixes A:T-1). |
| `pageHeader({title, month, updated, actions})` | Page title, month picker and the "Latest bank SMS" cue. |
| `meter({value, max, label})` | Hero meter, budgets, check-in (replaces 4 styles). |
| `dataTable({caption, heads, rows, numericCols})` | Table twins, rates, detail tables; numeric columns end-aligned. |

## Logo slot (for task 199)
One shared component, `avatar({linkLogo, merchantLogo, icon, name}, {size})`. 40px tile (64px in dialogs), radius `--radius-icon-tile`, `--color-surface-sunken` with a 1px `--color-border` edge so white logos still have an edge.
- **Fallback order:** 1. link logo (`subscription_links`), 2. merchant logo (`merchants.logo_data`), 3. the owner-picked Lucide icon (icon picker), 4. the first letter or digit of the name, in `--color-text`, weight 600.
- **Only `data:` raster URLs** are shown: `^data:image/(png|x-icon|gif|jpeg|webp);base64,`. No SVG, no http(s). CSP stays `img-src 'self' data:`. The browser never fetches third-party images; the Mac sync fetches by domain and stores the data URI.
- A broken image falls through to the next level (`error` event).
- The subscription dialog says which level is showing ("Showing: App logo from the link" / "Merchant logo" / "Icon you picked" / "First letter (no logo yet)"), has the "App website" field with the privacy line, and an inline icon choice (radio group, no second dialog).
- States the prototype shows per row: linked with renewal (Tunely Music), merchant logo (CloudBox), picked icon (Orbit VPN), letter + "Price differs from plan" (Pixel Studio), letter + "Probably stopped" (Fitly Gym), "Price up 20%" (Cinemaz), linked but "No charge seen yet" (Lumen Notes), detected but "Not linked to an app" (STOREPAY*APPS). Task 199 refines the copy and the link editing; it should keep this component and these chips.

## Screens
All data screens have four states: loading (shaped static skeleton), empty (why + one action), error (translated message + Try again; Overview, Transactions and Subscriptions keep the last data under the message), normal. One `h1` per screen; `main` is not a live region; focus moves to `main` on route change; a skip link comes first.

### Shell
- **Desktop (>=900px):** sidebar at inline-start: logo, primary "Add expense", Overview, Transactions, Review (count badge), Subscriptions, divider, Settings. Selected item: `--color-primary-tint` fill, teal icon, weight 600.
- **Mobile (<900px):** top bar (logo, Settings icon). Bottom tab bar, 4 tabs, selected one has a 3px teal top bar and teal label. "Add expense" is the round FAB only (no header button; A:T-7). Dialogs are bottom sheets.
- **No language or theme switch in the sidebar or top bar.** They are in Settings > View and on Login only.

### Overview
1. Page header: "Overview", month picker, "Latest bank SMS".
2. **Hero card** (7 of 12 columns): "Spent in November 2026", the total (links to Transactions), one neutral comparison against the same day last month ("EGP 860.50 more than by this day in October"), "Left after spending" with a meter against salary, then "of EGP 20,000.00 salary · On pace for … (day 18 of 30)". Text link "See these transactions".
3. **Needs a look** (5 columns): at most 3 rows: merchants to categorise (to Review), dollar charge waiting for a rate (to Transactions filtered "Waiting for a rate"). Hidden when empty.
4. **Where it went**: top 5 categories + "Other" (which lists what it contains). Icon in the category colour, amount at the end, one shared scale that includes budgets, a 2px budget tick, caption "X of Y budget" / "Over budget by X" (with warning icon) / "No budget set". Each row opens Transactions filtered to that category (audit path, A:O-3).
5. **This month so far**: pace line and dashed forecast, legend with values, "View as table" twin (a plain text button, no `aria-pressed`, A:O-9), `aria-label` summary.
6. **More detail**: disclosures for What counts as spending, Money moving (not spent), Last 6 months, Share by category (donut), Ideas for this month (max 2 insight cards).
- Empty: "No spending in November 2026 yet" + "Add a cash expense". Error: message above the stale cards.

### Transactions
- Header with month and "Latest bank SMS". Toolbar: search (label for screen readers plus a visible placeholder hint; `dir="auto"`) and a "Filters" button with a count badge. The Filters sheet holds Show, Category, Account (and Tag in the build).
- Active filters show as removable chips with "Clear all"; filter state is in the hash (`#transactions?show=usd&cat=groc`), so Back works (A:T-3).
- `role=status` count line: "11 shown · Expenses EGP 1,449.75".
- Grouped by day with the day's spending at the end. Row: category icon, merchant (bidi-isolated), one meta line (category · account, or "Paid in cash"), amount, at most one chip (Manual, Rate pending, Declined, Not an expense). Tags and USD rate move to the row dialog (A:T-4). Below 420px the icon hides.
- Row dialog: amount, merchant, time, USD rate line if any, Category, Note (help "Only you see this."), footer Cancel + Save; manual rows add a leading "Delete" text button; delete shows a toast with Undo.
- Empty: "No transactions in …" + Add. No match: "No matching transactions" + "Clear all".

### Subscriptions
- Header with "Latest bank SMS" (no month picker).
- **Summary, two cards side by side on desktop, stacked on mobile:**
  - **"What you pay"**: a small table with rows EGP and USD and columns **Monthly cost** and **Yearly cost**. A third, muted row gives "US dollars in EGP" as "about …" at the current rate. Currencies are never added together.
  - Normalisation: each subscription counts as `amount × per-month factor` toward Monthly cost and `amount × per-month factor × 12` toward Yearly cost. Factors by `cycle`: Weekly 52/12, Monthly 1, Quarterly 1/3, Half-yearly 1/6, Yearly 1/12. So a monthly plan counts ×1 a month and ×12 a year; a yearly plan counts /12 a month and ×1 a year. Yearly cost is computed from the amounts, not from the rounded monthly total.
  - A line under the table names the yearly-billed plans with their price: "Billed yearly: Lumen Notes (USD 29.99), Atlas Maps (EGP 600.00). Monthly cost counts 1/12 of their yearly price; yearly cost counts them once." A second line: "Currencies are not added together. Subscriptions that probably stopped are left out."
  - **"Renewing in the next 7 days"**: rows sorted by date: logo slot, name, "Fri 20 Nov · in 2 days", amount, and "a month" / "a year" under it. Each row opens the subscription dialog. Empty: "Nothing renews in the next 7 days."
  - Prototype totals (made up): EGP 508.98 a month / EGP 6,107.76 a year; USD 30.48 a month / USD 365.75 a year.
- **Where each figure comes from:**

  | Figure | Linked subscription (`subscription_links`) | Not linked (detected, `subscriptions` from the sync) |
  |---|---|---|
  | Amount and currency | `amount`, `currency` | `amount`, `currency` |
  | Cycle (normalisation factor) | `cycle` | `cycle` |
  | Renewal date (7-day list, row) | `next_renewal` | `next_renewal` |
  | Left out of totals | never (a link means the owner keeps it) unless the matched detected row has `status` "probably stopped" | `status` "probably stopped" |
  | "Price differs from plan" chip | link `amount` differs from the latest charge (`subscriptions.amount`); totals use the link amount; the row shows "last charge USD 27.99" | n/a |
  | USD to EGP "about" | latest saved rate (`fx` rates used by Overview) | same |
  A link whose `cycle` or `next_renewal` is empty falls back to the detected row's value. A link with no detected row ("No charge seen yet") still counts in the totals from its own fields.
- One alert notice when anything needs a look, with "Show them".
- Segmented filter: **All · Needs a look**, each with a count. "Renewing soon" is no longer a filter because the summary shows it. **One list** replaces the four repeated cards; empty sections are not drawn (A:S-1, A:S-2).
- Row: avatar (logo slot), name, plan · cycle (· about EGP for USD · last charge when it differs), "Renews in N days · date" or "No charge since …", one status chip, price at the end. Chevron only at >=600px.

### Review
- Header "Review" with the one-line purpose.
- **One card, one compact row per merchant** (data-dense rules in `ui-ux-standards` section 8; spacing only from the scale). Row height is about 68px on desktop (was a full card of about 350px), so 8 or more merchants fit on a laptop screen.
  - Card header row: "Select all" checkbox and "4 merchants".
  - Desktop (>=700px) columns: checkbox (44px target, named by the merchant name, B:R3) | merchant name as `h2` (one line, ellipsis) with "3 charges · EGP 540.00 · last on 17 Nov" under it | **category combobox** (240px) | "Assign" | a 44px "Details" icon button.
  - Mobile: line 1 checkbox, name and meta, Details button; line 2 the combobox and "Assign".
  - Row padding `--space-8`, column gap `--space-8`, 1px dividers (no zebra).
- The category picker is the **shared combobox** (`web/combobox.js`), not a native select: each option shows the category icon in its colour, the trigger shows the chosen one, and search is always on (`searchMin: 0`) and matches English and Arabic names. Its label is visually hidden ("Category for FRESHMART 0231").
- "Details" opens one inline panel under the row (one disclosure level): the example message and "Make a rule" (pattern field with help, "Save rule and assign").
- Assign without a category: the combobox gets `aria-invalid`, an inline warning appears under the row, and focus moves to the combobox. Picking a category hides the warning.
- Selecting rows shows the sticky bulk bar: "2 selected", the same combobox, primary "Assign to 2".
- After assign the row disappears, focus moves to the next row's combobox, and a toast says "1 assigned to Groceries." **No Undo** (owner decision; the reviewed row is gone, as today).
- Empty: "All caught up". Error: card with Try again (no stale data here). Loading: static row skeletons.

### Settings
- Reading width 720px. Tabs (View, Categories, Tags, Rates, Features) with arrow-key, Home and End support; arrows follow the reading direction.
- View: Language (English / العربية), Theme (Light / Dark), Default currency (combobox) with help. This is the only place in the signed-in app for language and theme.
- Categories: header "Add category". Rows: icon tile, name, budget line, switch with "On"/"Off" text, Edit. Edit dialog: names EN/AR, colour (10 swatches + neutral Custom), budget with help. The icon picker is inline in the dialog, not a second dialog (A:D-2).
- Rates: table month / EGP per 1 USD (end-aligned, mono) / source.
- Tags and Features keep today's content in the new rows and switches (prototype shows a line only).

### Login
Drawn in the prototype ("Login screen"). No sidebar or tab bar. One card: logo, "Sign in", one line ("We email you a sign-in link. No password."), Email field (`field()`, `type=email`, autocomplete, paste allowed), primary "Send link". Invalid email: inline warning with icon, `aria-invalid`, focus to the field. Sent: "Check your email" heading in a `role=status` region, focus moves to it. Under a divider: the Language and Theme segmented controls.

### Feature screens (task 220, not drawn)
Check-in, cash check, fees, heatmap, left-today, letter, regret and USD view use the same `card`, `notice`, `meter`, `stateError`, `field` and `moneyNode`. Wording is neutral (no streak sparkle, "Regret" becomes "Worth it?"; owner to confirm the label). Check-in dots get a text count. Login (above) adds "Sending…" with `aria-busy` in the build.

## RTL
`dir` and `lang` on `<html>`. Logical properties only. Chevrons and month arrows flip; logos, numbers and the clock icon do not. Names from the bank are wrapped in `<bdi>`; amounts in `moneyNode`. The pace chart's day axis runs inline-start to inline-end (day 1 on the right in Arabic); value labels stay Latin digits. Arabic line-height 1.7, no letter-spacing.

## Build split
| Task | Title | Scope from this design |
|---|---|---|
| 213 | Tokens, base styles and shell | Token diff above; base type, focus, `scroll-padding`, reduced motion; remove `main aria-live`; skip link; sidebar and tab bar look; **remove the language and theme switches from the top bar and sidebar** (they stay in Settings > View and Login); delete dead CSS (`.sheet-grab`, `.cat`, `.bar`, `.sub`, duplicate `.chip.info`); drop skeleton gradient and conic swatch; update `ui-ux-standards` sections 6, 7 and 10 to the new rules. |
| 214 | Shared components | Everything in the component inventory, including `avatar` (logo slot), toast Undo option, and the `combobox` changes (category icon and colour per option, `searchMin` option, bilingual search, panel inside dialogs); replace every remaining native `<select>` with `combobox`; switch callers of the duplicated copies listed in AUDIT.md. |
| 215 | Overview | Overview layout, "Needs a look", ranked bars with drill-down, "More detail" disclosures (donut moves here), "Latest bank SMS" cue, insight cards capped at 2. |
| 216 | Transactions | Toolbar, filter sheet, filter chips and hash state, row density, row accessible name, row dialog footer, delete with Undo. |
| 217 | Subscriptions | Summary: "What you pay" table (monthly and yearly cost per currency, cycle normalisation, yearly-billed note) and "Renewing in the next 7 days" list, using the data sources table; alert notice; segmented filter (All, Needs a look); one list; avatar rows and status chips (keeps 199/203 link data). |
| 218 | Review | Compact rows in one card (grid above), shared `combobox` with category icon and colour and search for the row and bulk pickers (no native select; one-component rule), checkbox names, `h2` names, Details disclosure, bulk bar, focus to next row after assign, confirmation toast with **no Undo**. |
| 219 | Settings | Tabs, View rows, categories rows and dialog (inline icon picker, neutral Custom swatch), rates table, tags, features. |
| 220 | Feature screens and login | Same components and neutral wording on check-in, cash check, fees, heatmap, left-today, letter, regret, USD view; Login as drawn (with language and theme switches). |

## Open questions for the owner
Decided in round 1: language/theme only in Settings > View and Login (**yes**); Review Undo (**no**, keep no-undo).

Still open (the proposals below stay as defaults until the owner answers):
3. The donut moves into "More detail" instead of the main Overview. OK?
4. "Latest bank SMS: today, 09:14" now, real "Last synced" later (needs an `ingest()` change). OK?
5. Rename "Regret" to "Worth it?" on the feature card?

## Not in this design
- No new data, views or migrations. The "Last synced" timestamp is deferred.
- The prototype draws Login, Overview, Transactions, Subscriptions, Review and Settings; feature screens follow the same components (task 220). The donut in "More detail" is not drawn.
