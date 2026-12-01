# UI audit A: Overview, Transactions, Subscriptions and their dialogs (task 209)

Date: 2026-12-01. Standard: `.claude/skills/ui-ux-standards/SKILL.md`, section 10 checklist (item names below follow it).
Method: code only (no signed-in browser; the Overview/Transactions combobox crash is fixed locally but not deployed, so nothing was rendered). Contrast ratios were computed from `web/tokens.css` values and the `color-mix` rules in `web/style.css`. Approved designs used as the reference: `docs/design/dashboard/DESIGN.md` (Overview, Transactions, Subscriptions, charts 014) and `docs/design/subscriptions/DESIGN.md`. No real data appears here; all names are made up.

Severity: **P0** blocks use or loses data. **P1** fails WCAG 2.2 AA or a trust rule in the checklist. **P2** misses a checklist item, hurts daily use. **P3** polish or a documented exception.
Not verified (needs a browser): rendering at 375/1280, Arabic long strings, 200% zoom, real focus order, screen reader output, RTL placement of the combobox panel.

Scope read: `web/screens/{overview,overview-calc,overview-insights,overview-charts-trend,overview-charts-category,transactions,subscriptions,sub-watch}.js`, `web/dialogs/{confirm-delete,merchant-edit,transaction-detail}.js`, `web/ui.js`, `web/combobox.js` (Esc/focus only), `web/app.js` (router, FAB), `web/index.html`, `web/style.css`, `web/tokens.css`, `web/tabs.css`.

## Summary

| Sev | Count | Headlines |
|---|---|---|
| P0 | 0 | none found in code (the combobox crash is already fixed locally, deploy pending) |
| P1 | 4 | `<main aria-live>` wraps the whole page (X-1); transaction row `aria-label` hides amount (T-1); raw DB error text shown in dialogs (D-1); amounts not mono/tabular anywhere (X-2) |
| P2 | 21 | see tables (plus 6 P2 in the duplicates list) |
| P3 | 22 | see tables (plus 4 P3 in the duplicates list) |

What already passes (do not regress): text and UI contrast (table at the end), 44px targets on rows, chips, edit pencil and dismiss, `:focus-visible` 3px ring, dialog Esc and focus return to opener (native `<dialog>`), no dialog stacked on a dialog (the same `#dlg` is reused), labelled fields with `role=alert` inline errors in the merchant dialog, sign plus text on amounts (declined rows struck through and chipped), original amount + converted amount + rate source on foreign rows, "what counts" and "money moving" cards with the total reconciled, chart text alternatives (table twin, `aria-label` summaries, keyboard arrows), `prefers-reduced-motion` on skeleton, donut, switch and chevron, logical CSS properties almost everywhere, `html lang/dir` switched in `web/i18n.js:4`.

## Cross-cutting (affects all three screens)

| ID | Checklist item | Evidence | Sev | Finding | Suggested fix |
|---|---|---|---|---|---|
| X-1 | Status messages / live regions (SC 4.1.3, 1.3.1) | `web/index.html:64` `<main id="main" tabindex="-1" aria-live="polite">` | P1 | The whole page is one polite live region. Every route change, month change and skeleton-to-content swap makes a screen reader try to read the full new page. Real status messages (`role=status` on the n-shown line, toast, readouts) are already separate. | Remove `aria-live` from `main`. Keep focus move to `main` on route change (already in `app.js:105`). |
| X-2 | Finance: amounts mono, tabular, inline-end aligned | `web/ui.js:25` `bidi()` returns `<span dir=ltr>` with no class; `.amt` (`style.css:33`) is used only on the donut legend percent (`overview-charts-category.js:88`) | P1 | All money on Overview hero, KPIs, "what counts", rows, table twins, subscriptions renders in the proportional body font. Digits do not line up in the "what counts" list, the transaction list or the table twins. Tables use `td` with `text-align:start`, not end (`overview-charts-trend.js:94-96`, `style.css:314`). | Make the amount helper add `class="amt"` (one place: `ui.js`), and put `.end` on numeric `td`. No per-screen change. |
| X-3 | Reuse and tokens: type from scale, spacing only `--space-*` | `style.css:125` hero 32/40px, `:130` 24px, `:551` 20px, `:240`; spacing 6, 10, 12, 14, 20, 52px throughout (`:111`, `:143`, `:152`, `:547`) | P2 | Sizes 32/40/24/20 and spacing 12/10/6/52 are not tokens. `h2` is wired to the H3 tokens (`style.css:24,235`), so the "H2 28/24" role is unused. | Add tokens for hero number and KPI number sizes and for `--space-12` only if the redesign keeps 12; otherwise map to 8/16. Decide the h2 mapping in the redesign. |
| X-4 | Type weights: only 400/600 (+500 caption) | `style.css:482` and `:495` weight 700; weight 500 on `.hero .lab`, `.tabs a`, `.seg button`, `.toast` | P3 | Weight rule from sec 7 not followed. | Use 600. |
| X-5 | Focus not obscured (SC 2.4.11) | no `scroll-padding` anywhere (`grep scroll-padding web/style.css` empty); `.top` sticky (`style.css:42`), `.tabs` fixed 56px (`:55`), FAB fixed (`:64`) | P2 | Tabbing to a row under the sticky top bar or the bottom bar can hide the focused element. `main` has 140px bottom padding, which helps the end of the page only. | `html{scroll-padding-block:72px 140px}` (tokens for the bar heights). |
| X-6 | Loading state: skeleton shaped like final content | `ui.js:84-86` N identical 64px `.skel` rows; router `app.js:83` two rows | P2 | Same grey bars for every screen. Layout jumps when content arrives (hero, charts, KPI row differ). NN/g and sec 5 want a skeleton shaped like the page. Shimmer gradient is the allowed exception and does honour reduced motion (`style.css:190`). | Per-screen skeleton option on `stateLoading` (shape: hero, kpi, list). Keep shimmer off for reduced motion (already). |
| X-7 | Error state: keep last good data, offline vs failed | `overview.js:124,138`, `transactions.js:192`, `ui.js:94-97` | P2 | A failed refresh after a month change shows the skeleton first and then only the error card, so the last good figures are gone. One generic "Couldn't load this screen" for all causes; no offline wording. | `stateError` option to render above stale content with "Updated <time>"; distinguish `navigator.onLine === false`. |
| X-8 | Visibility of status: last synced / updated | no "last synced" or "updated" on any of the three screens | P2 | Sec 1.1 and 5 ask for a last-synced cue. A user cannot tell if SMS from today are in. | One shared "Updated <time>" line in the page header, from the latest `ingested_at` (needs the planner to say where it comes from). |
| X-9 | Full re-render on every data change | `app.js:122` `floosy:data-changed` calls `route()` | P2 | Toggling one tag or saving a note in the dialog re-renders the whole screen behind it (skeleton flash, scroll reset, Transactions filters survive only because of module state). Checklist item "Visibility of system status". | Re-render only the affected list/card, or keep scroll and show no skeleton on refresh. |
| X-10 | Router error card has no `h1` | `app.js:88-90` replaces `main` before the screen adds `.page-h` | P3 | One `<h1>` per view is lost on the error path. | Router adds the page title before calling the screen. |
| X-11 | Heading order | `overview.js:44` notices use `h3` before any `h2` | P3 | h1 jumps to h3 on Overview. | Use `h2` in notices (style stays). |
| X-12 | Reflow at 320px | `style.css:102` `.chip{white-space:nowrap}`, `:162` `.tx .end{max-width:48%}`, `:168` `.usdline` | P2 (unverified) | The rate chip "@ 48.50 · Online rate" and the USD chip sit in a column about 130px wide at 320px; Arabic strings are longer. Likely clipping or overflow. | Check at 320px in both languages; allow `.chip` wrap inside `.usdline`, or move the rate chip to the second line. |

## Overview (`web/screens/overview.js` + charts)

| ID | Checklist item | Evidence | Sev | Finding | Suggested fix |
|---|---|---|---|---|---|
| O-1 | Calm: no large saturated fill | `style.css:124` `.hero{background:var(--color-primary)...}` (approved in 013, so a documented design choice) | P3 | A full deep-green card is the one large saturated fill; sec 6 says large areas use background/surface. White on primary is 7.8:1, so it is readable; it only conflicts with the calm rule. | Keep for now or switch to a tonal hero in the redesign (task 212 decides). |
| O-2 | One hero number, hierarchy | `overview.js:88-105` | P2 | After the hero there are 2 KPI cards, up to 3 notices, up to 8 flag-gated insight cards (`overview-insights.js:6-15`), 4 charts and 2 data cards: 10 to 18 groups on one page. Sec 6/8 allow about 7 groups, detail one tap deeper. | Keep hero + net + pace; move "what counts" and "money moving" and insights behind a disclosure or second tab; cap insights to the top 2. |
| O-3 | Trust: audit path (tap number to its transactions) | `overview.js:90,96-97,101-105` | P2 | The hero total, salary, left, and every "what counts" row are plain text. Only category bars and legend drill down. | Make the hero and each `kv` row link to `#transactions?show=...&month=...` (the filters already exist). |
| O-4 | Hero change chip: direction text, no shame | `overview.js:58-59` | pass | Text "N% more than Oct" plus icon; neutral tone. | none |
| O-5 | Finance: net colour semantics | `style.css:131` `.kpi.neg .big{color:var(--err)}`, `overview.js:97` | P3 | Negative "Left after spending" turns the number red. It is a real problem state so red is allowed, and the minus sign is present (not colour alone), but sec 5 says reserve error for problems and the design said "red with minus". | Keep; make sure copy stays neutral. |
| O-6 | Notices: totals state what is included | `overview.js:70-75` | pass | Pending-rate charges and unreviewed merchants are flagged with amounts, not silently excluded. | none |
| O-7 | Charts: simplest type | `overview-charts-category.js:68-82`, design 014 item 4 | P3 (documented exception) | Donut with up to 7 named slices plus Other. Sec 8 limits donut to 5 parts; the user asked for a donut, the design applied limits (fewer than 3 slices: list only; legend is the table). | Keep; reduce to 5 + Other when redesigning. |
| O-8 | Charts: colour not alone, 3:1, text alternative | `overview-charts-category.js:65`, `trend.js:78-143` | pass | Donut has a legend with name, percent, amount; pace chart has a dashed forecast line plus hollow dot and a table twin; month bars highlight with fill plus printed value. Slice colours were checked: palette 4:1 or more on surface in light, 3.8:1 or more in dark (list at end). | none |
| O-9 | "View as table" toggle: name and state | `overview-charts-trend.js:68-71` | P2 | The same button flips `aria-pressed` and changes its text between "View as table" and "View as chart". A toggle must keep its name and use only the pressed state, or use a plain button with a changing name and no `aria-pressed`. Screen readers will read "View as chart, pressed" while the table is shown. | Drop `aria-pressed` and keep the changing label (simplest), or keep a fixed label. |
| O-10 | Chart axis tick text 12px mono, colour muted | `style.css:290` | P3 | Caption role allowed for axis ticks, contrast 6.1:1. Axis values are not the only way to read data (readout line, table twin). | none |
| O-11 | Charts: RTL decision recorded | `overview-charts-trend.js:49-56,105` | pass | Time axis flips, value labels on inline-start, ticks use Latin digits. The decision matches the skill, but it lives only in 014 prose. | Add it to the redesign DESIGN.md. |
| O-12 | Keyboard: chart readout | `overview-charts-trend.js:99-141` | P3 | The readout is `aria-live=polite` and is updated on every `pointermove`; harmless for mouse users but noisy if a screen reader user also hovers. | Only update the live region on keyboard focus. |
| O-13 | Empty state | `overview.js:132-135` | pass | Why empty plus one action ("Add transaction"). | none |
| O-14 | Duplicated chip | `overview.js:58` builds `h('span',{class:'chip'},...)` by hand | P2 | See duplicates list D-A. | Use `chip` component. |
| O-15 | USD missing-rate state | `overview.js:51-53` | pass | Explains the problem, two actions (Add rate, Switch to EGP); approx. notice for estimated rate (`:66-67`). | none |
| O-16 | Insight cards fail silently | `overview-insights.js:19-21`, `overview.js:83,86` | P3 | A broken card or chart is swallowed (`catch {}`); the user sees a missing card with no message. The design reason (totals must survive) is sound. | Log to console in dev; show a small "could not load" row. |

## Transactions (`web/screens/transactions.js`)

| ID | Checklist item | Evidence | Sev | Finding | Suggested fix |
|---|---|---|---|---|---|
| T-1 | Names and labels (SC 4.1.2, 1.3.1) | `transactions.js:115` `'aria-label': \`${title}, ${kindName}\`` on the row button | P1 | `aria-label` replaces the button's content as its name. Screen reader users hear merchant and kind, never the amount, category, account, date or tags. Overview does it right (`overview-charts-category.js:43-48` puts amounts in the label). | Build the label from title, signed amount, category, account (or drop the `aria-label` and let content form the name). |
| T-2 | Inputs have visible labels | `transactions.js:198` search input has `aria-label` and placeholder only | P2 | Placeholder disappears on typing; sec 2 wants a visible `<label>`. The four comboboxes have labels. | Add a visible label (or a labelled search pattern), and `dir="auto"` for mixed Arabic/Latin queries (sec 8b). |
| T-3 | Filters as chips, Clear all, state in URL | `transactions.js:36-38,135-140,207-208` | P2 | Active filters are visible only as the selected text in each combobox. "Clear filters" exists only inside the no-results empty state (`:186`). Filter state lives in a module variable, not in the hash; Back does not restore it and a refresh loses it. | Chip row for active filters with "Clear all"; write `show/category/tag/q` to the hash. |
| T-4 | Hierarchy/density per row | `transactions.js:99-123` | P2 | One row can carry icon, merchant, Manual chip, Edited chip, Hidden chip, category, Disabled chip, account, 2 tag chips plus "+n", amount, USD chip and rate chip: up to 8 chips. Sec 8: secondary detail one tap deeper. | Keep merchant, category, amount; move tags beyond one, rate and "Edited" to the detail dialog. |
| T-5 | Amount presentation | `transactions.js:90-97` | pass / P2 | Signed amounts (sign not colour only), refunds and income in green with plus, declined struck through with a chip, non-expenses dimmed and labelled. Foreign rows show original + EGP + rate source (`:112`). Missing: monospace/tabular (see X-2) and no mention that EGP is converted at the charge-date rate ("approx." is not needed since rates are stored). | Fix via X-2. |
| T-6 | Loading and error states | `transactions.js:176,192` | pass with X-6/X-7 | Skeleton, error + retry, empty, no-match and hidden-empty states all exist. | See X-6, X-7. |
| T-7 | Two add buttons on mobile | `transactions.js:211` header button plus the global FAB (`app.js:76,120`) | P3 | Two controls do the same thing under 900px; sec 6 wants one accent action per view. | Hide the header button when the FAB is visible. |
| T-8 | Result count and tag total | `transactions.js:148,181` | pass | `role=status aria-live=polite` and "N shown", tag expense total. | none |
| T-9 | "Show" filter mixes two ideas | `transactions.js:33,208` | P3 | "All activity / Expenses / Cash / Dollar / Waiting for a rate / Money moving / Edited / Hidden" combines kind, currency, state flags and a different data source (Hidden ignores month and other filters, `:196`). Eight options in one list; a user cannot combine "Dollar" and "Edited". | Split into a kind filter and a "More" set of flags; or keep and explain with a hint when Hidden disables the rest. |
| T-10 | Large lists | `transactions.js:31,159-170` | pass | 100 per page with a "Load more" button, request dedupe by id. Scroll position after Back is lost (X-9). | none |
| T-11 | Reflow of header | `transactions.js:210-212`, `style.css:69` | pass (unverified) | `.page-h` wraps; month picker 180 + 2x44 + gaps fits 288px. | Verify at 320px. |

## Subscriptions (`web/screens/subscriptions.js`, `sub-watch.js`)

| ID | Checklist item | Evidence | Sev | Finding | Suggested fix |
|---|---|---|---|---|---|
| S-1 | Hierarchy: one hero number then detail | `subscriptions.js:111-117` | P2 | Up to 7 cards in a column: Monthly cost, Alerts, Cancel candidates, Needs attention, Renewing in 7 days, Renewing in 30 days, All subscriptions. The same subscription appears in up to 4 of them, each a full expandable row (`line()` is called per section). Design 013 listed 4 sections; the watch cards (flag `sub_watch`) were added later. | One list with a segmented filter (All, Needs attention, Renewing soon), alerts as a short strip above. |
| S-2 | Low stimulation: empty groups | `subscriptions.js:93,115-117` | P2 | `section()` always renders a card, so quiet states are cards of "Nothing needs attention", "Nothing renews this week", "No price changes". Four near-empty cards compete with data. | Hide empty sections or merge into one line "Nothing needs attention". |
| S-3 | Finance: currencies, totals | `subscriptions.js:39-41,95-98,112-114` | pass / P3 | Monthly cost is one figure per currency, never summed, and the card says so. A USD subscription has no EGP equivalent, so the user cannot compare it with the EGP total. | Show an "approx. EGP" line using the month's rate, labelled as an estimate. |
| S-4 | Not colour alone | `subscriptions.js:99-105` | pass | Status and price change chips carry icon and words; renewal chip says "in 3 days". | none |
| S-5 | RTL: text arrows | `subscriptions.js:67,104` and `sub-watch` message strings use a literal "→" | P3 | The arrow character does not mirror in Arabic. Amounts are wrapped in `bidi` so the order of the two amounts stays but the arrow points the wrong way for an RTL reader. | Use the `ico('chev','flip')` pattern or a logical arrow. |
| S-6 | Disclosure row (expand + edit) | `subscriptions.js:75-92`, `ui.js:185-191` | pass | Native button with `aria-expanded`, `aria-controls`; sibling edit button 44px with a named `aria-label`; chevron respects reduced motion (`style.css:545`). | none |
| S-7 | Raw descriptor text | `subscriptions.js:81` `.raw` | P3 | The bank descriptor under the name is 12px mono muted (`style.css:539`). It is the way to recognise a charge, so it is essential info on a caption-size line. | Use the small (14px) role. |
| S-8 | Page is a lot of `T`, `STOPPED`/`FAILING` strings in code | `subscriptions.js:32` | P3 | DB status strings ("Probably stopped", "Failing (declined)") are used as logic keys and also match display text; a rename in the Mac script breaks the screen with no error. | Use status codes from the view if the planner adds them; not a UI task. |
| S-9 | Watch cards: dismiss and error | `sub-watch.js:56-60,84-85` | pass / P3 | Dismiss has a named button, a toast and moves focus. `stateError(..., { body: ' ' })` is a hack to suppress the default text (also `subscriptions.js:60`). Dismiss is session only and the text says so. | Give `stateError` an option for no body. |
| S-10 | Edit dialog button text | `merchant-edit.js` `T.en.save: 'Save name'`, title `Edit subscription` (`subscriptions.js:90` passes it), dialog also saves the app domain | P2 | The button says "Save name" and the success toast says "Renamed. Every transaction of this merchant shows the new name." even when only the domain changed. Match with the real world. | "Save" and a toast per change ("Saved"). |
| S-11 | Loading/empty/error | `subscriptions.js:124-136` | pass with X-6/X-7 | Skeleton, empty ("No subscriptions found" with explanation), error with retry; each panel has its own states (`:57-61`). | See X-6. |

## Dialogs (`web/dialogs/*`, `web/ui.js`)

| ID | Checklist item | Evidence | Sev | Finding | Suggested fix |
|---|---|---|---|---|---|
| D-1 | No raw errors shown | `confirm-delete.js:16`, `merchant-edit.js:53`, `transaction-detail.js:53,152` use `error.message` | P1 | The text from the database/PostgREST is shown to the user when present, with the friendly string only as a fallback (`error?.message || L.fail`). Violates the checklist and heuristic 9. The friendly strings already exist in each dialog's `T`. | Always show the translated string; log the raw message to the console. |
| D-2 | Backdrop click closes without warning | `ui.js:40-43` | P2 | A tap or click on the scrim closes a dialog that may hold typed text (note, rate, merchant name, domain) and the input is lost. Sec 8b: keep what the user typed. | Close on backdrop only when the form is untouched; otherwise ignore or confirm. |
| D-3 | Focus returns to the opener (SC 2.4.3) | `ui.js:44` | P2 | Return is skipped when the opener was re-rendered. After Save, `dataChanged()` re-renders the screen (`app.js:122`), so the pencil or row that opened the dialog is gone and focus falls to `<body>`. | Fall back to `main` or the nearest heading when the opener is no longer connected. |
| D-4 | Dialog role for confirmation | `confirm-delete.js:19-22`, `index.html:68` | P3 | The delete confirmation is a plain labelled dialog. For an irreversible confirm, `role=alertdialog` with the description id is better. Focus goes to Cancel (good). | Set `role` and `aria-describedby` per use. |
| D-5 | Undo over confirm | `transaction-detail.js:23`, `confirm-delete.js` | P3 | Delete is confirmed, which the skill allows for irreversible actions ("This can't be undone"). NN/g prefers undo where possible; a cash-expense delete is easy to make undoable (soft delete). | Optional, only if the redesign adds soft delete. |
| D-6 | One primary action | `transaction-detail.js:163-168` | P2 | The footer can hold Delete, Edit, Cancel and Save, all as buttons of similar weight; Delete and Edit exist next to the save button. | Order: Cancel, then Save as the only filled button; Edit and Delete as a separate "more" row. |
| D-7 | Fields: label, help, `dir` | `merchant-edit.js:30-34`, `transaction-detail.js:78,90` | P3 | Labels visible, `aria-describedby`, `role=alert` errors, `aria-invalid` all present. The name input and the note textarea lack `dir="auto"` (sec 8b). The rate input is `dir=ltr` (right). | Add `dir="auto"` on free-text fields. |
| D-8 | Mobile sheet | `style.css:215-217` | P3 | Bottom sheet with `max-height:94vh`; `vh` shrinks badly with the iOS keyboard open. `.sheet-grab{display:none}` (`style.css:203`) is dead CSS; the sheet has no grab handle or swipe, only the Close button. | Use `dvh`; delete the dead rule. |
| D-9 | Toast | `ui.js:28-34`, `index.html:70`, `style.css:204` | P3 | A hidden `role=status` element that is shown at the same time as its text changes is often not announced. 4s auto-dismiss, no undo, no pause. | Keep the live region visible-but-empty (`.sr`-style hide) and clear it after the timeout. |
| D-10 | Combobox | `combobox.js:159` (Esc), `style.css:467,491` | pass / P3 | Esc handled; mobile sheet; tokens used. `.cb-panel` positions with physical `left` and `right` (`style.css:467,491`), set from JS coordinates; RTL placement needs a browser check. | Verify in `ar`; convert to `inset-inline-*` if wrong. |
| D-11 | Chip hint "Edited/Manual/Hidden" etc. | `ui.js:116-127` | pass | One `chip` object with named kinds, used by Transactions and Subscriptions. | none |

## Duplicated UI (component-rule violations)

CLAUDE.md "one component per UI element". Findings are limited to the audited screens and dialogs; other screens have more (listed for context only where it is the same pattern).

| ID | Pattern | Copies (file:line) | Sev | Shared home that should own it |
|---|---|---|---|---|
| DU-1 | Notice/banner (`div.notice` + icon + body) | `overview.js:43` (own `notice()` helper), `ui.js:58` `errorBanner`, `ui.js:95` inside `stateError`, `transaction-detail.js:117` (hand-built `notice info tg-sugg`), `manual-transaction.js:189,232`; elsewhere `cash-check.js:53`, `fees.js:24`, `left-today.js:26,30`, `letter.js:44`, `checkin.js:183`, `settings-features.js:24`, `settings-tags.js:101,165` | P2 | One `notice({ kind, icon, title, body, actions, role })` in `ui.js`; `errorBanner` and `stateError` call it. |
| DU-2 | Chip | `overview.js:58` (raw `h('span',{class:'chip'})`), `subscriptions.js:99-103,109` (4 raw chips), `sub-watch.js:37` (own `chip(cls,icon,text)`), `overview-charts-category.js:54` (raw `chip err`), `transactions.js:122` (`+n` chip), plus other screens (`fees.js`, `usd-view.js`, `checkin*.js`, `settings-rates.js`, `cash-check.js`) | P2 | Extend `ui.js` `chip` with a generic `chip.tone(kind, icon, text)` and use it in all of them. |
| DU-3 | Card with heading + optional subtitle | `overview-charts-category.js:23` `card`, `overview-charts-trend.js:58` `card` (+ `switchable` repeats the head at `:72`), `sub-watch.js:46` `card`, `subscriptions.js:93` `section`, `overview.js:89,96,101,104` inline `section.card` | P2 | `ui.js` `card({ id, title, sub, action }, ...body)`. |
| DU-4 | Chart empty state | `overview-charts-category.js:25` and `overview-charts-trend.js:62` (same markup), plus the page-level `stateEmpty` | P2 | `stateEmpty` with a `compact` option, or one `chartEmpty` in `ui.js`. |
| DU-5 | Data table twin | `overview-charts-trend.js:78` `table()`, `heatmap.js:48`, `.tbl` markup in `transaction-detail.js:85`, `settings-rates.js` | P2 | `ui.js` `dataTable({ caption, heads, rows, numericCols })` (also fixes X-2 alignment). |
| DU-6 | Chart/table switch button | `overview-charts-trend.js:65-76` `switchable` (used twice, and `heatmap.js:48` has its own toggle) | P3 | Keep as one shared control (and fix O-9). |
| DU-7 | Money formatter wrapper | `subscriptions.js:51` `amt`, `transactions.js:88` `amt`, `overview.js:55` `M`, `overview-charts-category.js:32` `M`, `sub-watch.js` receives `amt` through ctx | P2 | One `moneyNode(amount, currency, opts)` in `ui.js` (adds `.amt`, X-2). |
| DU-8 | Local select wrapper | `transactions.js:129` `select()` wraps `combobox` in `div.field`; Review and Settings do the same | P3 | Let `combobox` own the `.field` wrapper through an option. |
| DU-9 | "Key/value" list rows | `overview.js:79` `kv`; `manual-transaction.js` has its own; `.dl`, `.setrow` and `.kv` CSS do the same job (`style.css:142,210,352`) | P3 | One definition-list component. |
| DU-10 | Legacy CSS for components that no longer exist | `.cat`, `.bar`, `.sub`, `.sheet-grab` (`style.css:135-141,183-185,203`); `.tgpick/.tgb/.tagbox/.inhlist` used only by `settings-categories.js` while Transactions uses `tagToggles` (`ui.js:194`) and `tagChip` | P3 | Delete unused CSS; replace `.tgb` with `tagToggles` in Settings (audit B). |

## Contrast (computed; both themes; text 4.5:1, UI 3:1)

| Pair | Light | Dark |
|---|---|---|
| Muted text on background / surface | 6.1 / 6.5 | 8.7 / 7.7 |
| `--ok` / `--err` / `--warn` / `--info` text on surface | 5.3 / 6.5 / 5.9 / 5.6 | 6.6 / 5.6 / 6.4 / 6.6 |
| Same colours on their 13% tinted chip background | 4.47 / 5.3 / 4.9 / 4.65 | 5.2 / 4.6 / 5.1 / 5.2 |
| Input border on surface | 4.1 | 5.5 |
| Card/row border on surface (decorative) | 1.34 | 11.3 |
| Primary on tint (nav, chips) | 6.6 | 4.75 |
| On-primary on primary (hero, button) | 7.8 | 8.1 |
| Grey month bar on surface | 3.4 | 4.7 |
| Chart "other" on surface | 3.2 | 3.9 |
| Chart palette pal-1..10 on surface | 4.0 to 5.8 | 3.8 to 4.9 |

Notes. `.chip.ok` text on its tint is 4.47:1 in light, just under 4.5:1 (P3; `.chip.ok` is used in `settings-tags.js:155` and `cash-check.js:71`, not in the three audited screens). `.tx` row and card borders at 1.34:1 are decoration; the row is identified by its content and hover border, so SC 1.4.11 is met. Dark mode `pal-4` (3.8) and `pal-9` (3.9) are above 3:1 for chart marks but not for text; they are used only as fills.

## Hand-off to the redesign (task 212)

Fix first (small, high value): X-1, X-2, T-1, D-1, X-5, D-2/D-3, O-9. Then the structure items: S-1/S-2 (one subscriptions list), O-2/O-3 (Overview density and drill-down), T-3/T-4 (filter chips, row density), X-6 to X-9 (state design), and the shared components DU-1 to DU-5 and DU-7.
