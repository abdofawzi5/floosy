# Date-range tags (task 125)

**Approval: by delegation 2026-11-29 (owner waived review).** The user has not seen this design. Build tasks that depend on it must wait for the manager to record approval at the bottom.

Files: `prototype.html` + `drange.css` + `drange.js` (open from disk; extends `../dashboard/prototype.css` and `../settings-tabs/tabs.css`). The dashed PROTOTYPE bar is prototype-only. URL params for screenshots: `&w=375`, `&lang=ar`, `&theme=dark`, `&view=tx`, `&flag=off`, `&state=empty|loading|err`, `&dlg=1..5|new`.

## Design system
Unchanged from `docs/design/dashboard/DESIGN.md`. `ui-ux-pro-max` not used: brand fixes style, palette, type. Reused as is: card, tag chip `.tg`, chip, notice, dialog, field, switch, toast, skeleton, empty state, tag picker `.tgb`. Nothing new except the "outside dates" chip variant and the date fieldset.

## Decisions (defaults, owner can change)
1. **A range is optional and belongs to one tag.** A tag has zero or one range (start and end, both inclusive, whole days). No time of day, no repeats.
2. **Single day is allowed** (start = end).
3. **Overlap is allowed**, never blocked. A trip can overlap a wedding. The dialog shows an info notice naming the other tag(s) while editing; saving is not blocked.
4. **Dates never tag anything by themselves.** Tagging stays manual. When a transaction's date falls inside a range and it lacks that tag, the transaction dialog offers a one-tap suggestion ("Add 'Dubai trip'"). No auto-apply, no bulk retro-tag (out of scope).
5. **A tagged transaction outside the range keeps its tag** and shows a dashed warning chip, so a wrong date is visible but nothing is removed.
6. **Clearing dates** = button "Clear dates" in the dialog; the tag becomes ordinary. It untags nothing. **No tag delete** (014 rule unchanged); disabling stays as in 014.
7. **Dates are stored as calendar dates** (no timezone). Format shown: `5 – 10 Nov` (same year as today, month shared), `28 Dec 2026 – 3 Jan 2027` otherwise, single day `5 Nov`. Latin digits in both languages, as the rest of the app.

## Settings > Tags (flag `trip_tags` on)
- Same card as 014. Each row: name (600) + status chip, then a sub line: calendar icon, range, "N days" (or "One day only."), and "N transactions".
- Status chip, by today: **Now** (ok), **Upcoming** (info), **Past** (tint). Colour is never the only signal: the word is shown. No chip for undated tags.
- Row action: **Edit** (44px). Rows keep the 014 order; no re-sorting by date.
- Row wraps at 375px: info on top, Edit below at the inline end.

### Tag dialog (add and edit)
Fields: Name (English), Name (Arabic), then the **Dates (optional)** fieldset. Colour and active fields from 014 stay as they are (not redrawn here).
- Fieldset `<fieldset><legend>Dates (optional)</legend>`, help "For a trip or event. Leave both empty for an ordinary tag.", two **From** / **To** fields side by side (stacked at <= 420px), then a ghost **Clear dates** button (44px).
- **Date input = native `<input type="date">`** with a visible label each. Reason: free keyboard entry (type or arrows per segment), built-in picker, correct RTL and locale handling, nothing to build or test. The To field gets `min` = From so the picker greys earlier days. Values are `YYYY-MM-DD`; the field itself is `dir="ltr"`, mono font, text aligned to the inline start so digits never reverse.
- Keyboard: Tab goes From, To, Clear dates, Save. Native segment arrows and Enter/Space open the picker. After "Clear dates" focus returns to From.
- **Validation** (on edit once both are set, and again on Save), shown in one `role="alert"` line under the fields and `aria-invalid` on both inputs, never colour alone (warning icon):
  - Only one date: "Add both dates, or clear them." (focus goes to the empty one)
  - End before start: "The end date is before the start date."
  - Unparsable: "Enter a valid date."
- **Overlap notice** (info, `aria-live="polite"` region, one per overlapping tag): "These dates overlap 'Friend's wedding' (8 - 9 Nov). That's fine: a purchase can carry both tags." Does not block.
- **Edit impact notice** (warning, same live region, edit only): "N tagged transactions fall outside these dates. They keep the tag." (singular form for 1).
- **Saving:** Save shows "Saving...", `aria-busy`, disabled. **Save error:** `role="alert"` notice in the dialog "Couldn't save the tag. Your changes are still here."; fields keep their values; focus returns to Save. Success: dialog closes, toast "Tag saved." / "Tag added." (`role="status"`).
- Mobile: dialog is the 014 bottom-sheet style; same content, scrolls.

### States of the Tags card
| State | Look |
|---|---|
| Loaded | rows as above |
| Loading | 3 skeleton rows, `aria-busy="true"` |
| Empty | tag icon, "No tags yet", "Add one to group spending across categories. Give it dates for a trip or event." |
| Load error | `role="alert"` notice "Couldn't load your tags." + **Try again** |

## Transaction lists and detail
- **Tag chip** (one shared component `.tg`): with the flag on and the tag dated, a small calendar icon follows the name. The chip's `aria-label` carries the range: "Dubai trip, 5 - 10 Nov".
- **Outside the range:** dashed warning border, warning icon, hidden text "Outside dates"; `aria-label` "Dubai trip, outside its dates". Shown in transaction lists and in the detail dialog.
- **Transaction dialog:** Tags group shows each applied tag as a removable `.tgb` button (label "Remove 'X'"). If the date is in a range and the tag is missing, an info notice (`role="status"`) reads "This purchase falls within 'Dubai trip' (5 - 10 Nov)." with **Add 'Dubai trip'** (secondary, 44px). Adding shows a toast "Tag added to the transaction." and the notice disappears. If several ranges match, one notice per tag.
- List rows are otherwise unchanged. No range text inside list rows (keeps rows one height); the range appears in Settings and as chip `aria-label`.

## Flag off: `trip_tags`
Nothing date-related is shown: no date fieldset in the dialog (dialog saves name only; stored dates are **kept untouched**), no status chips or range lines in the rows, no calendar icon or outside-dates warning on chips, no suggestion in the transaction dialog. Tags behave as the plain 014 tags. The Tags card shows one info note "Trip tags is off. Tags work as plain tags and dates are hidden. Your saved dates are kept. Turn it on under Features." with an **Open Features** link (`#settings?tab=features`). Turning the flag back on restores everything. (Whether other parts of `trip_tags`, such as a trip total, appear is decided in their own tasks.)

## Responsive and RTL
- 375px: single column, From/To stacked, rows wrap, chips wrap in `.rowtags`.
- 1280px: Settings column stays 760px, dialog 520px, From/To side by side.
- RTL: logical properties only; ranges are wrapped in an isolated `bdi` so digits and the en dash stay in order; From is the right-hand field; date inputs keep `dir="ltr"` content.
- Light/dark: tokens only.

## Accessibility
Contrast from tokens (>= 4.5:1); every input has a label; focus ring 3px primary; targets >= 44px; status by word + icon not colour; live regions as above; reduced motion stops the skeleton shimmer.

## Copy
EN and AR strings are in `drange.js` (proposal; the build puts them in the i18n dictionaries only).

## Code notes for the build task (not in scope here)
- The tag chip, tag picker, dialog and field are existing components; add options (`range`, `outside`) to the chip rather than a new chip. Date fieldset = a small shared component if reused (e.g. cash-check) else inline in the tag dialog.
- Needs two nullable `date` columns on `tags` (start, end) with a check `end >= start` and both-or-neither: a new migration, run by the manager.
- Range check is a pure function `inRange(tag, txDate)` on ISO date strings (string compare is enough).

## Checks run
`node --check drange.js`; headless Chrome screenshots at 1280 (EN, dark, edit dialog) and 375 (AR, dark, transactions). Not clicked by a human: keyboard entry in the native date input, picker in RTL, validation messages, flag-off view, loading/empty/error states, screen reader output. Use the prototype bar (Flag off, Loaded/Empty/Loading/Load error, Next save fails).

## Approval record
Approved by delegation 2026-11-29 (owner waived review: "continue until you finish everything, don't wait for my approval or review"). Whole design as written.
