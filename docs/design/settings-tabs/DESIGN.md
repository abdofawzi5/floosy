# Settings tabs and the Features panel (task 104)

**Approval: by delegation 2026-11-29 (owner waived review; usd_view proposal accepted as default).** The user has not yet approved this design. Build task 109 must not start until the approval record at the bottom is filled in.

Files: `prototype.html` + `tabs.css` + `tabs.js` (open from disk; extends `../dashboard/prototype.css`). The dashed PROTOTYPE bar is prototype-only; do not build it. Extra prototype-only URL params for screenshots: `&w=375`, `&lang=ar`, `&theme=dark`, `&later=1`.

## Design system
Unchanged from `docs/design/dashboard/DESIGN.md` (brand tokens, flat 1px cards, radius 16/12, Plex type, no shadows or gradients). `ui-ux-pro-max` not used: the approved brand fixes style, palette and type. Reused as is: card, segmented control (067 look, 063), switch (`.sw`, role=switch, text beside it), chip, notice, toast, skeleton.

## Layout
- One column, max 760px. Page title, then the **tablist**, then one panel.
- **Tab order:** View, Categories, Tags, Rates, Features. Reserved after them (not built now): Subscriptions (logos), Import. They append to the end; no layout change.
- **Tablist look:** a single row under the title with a 1px bottom border. Tab = 48px tall text button, 16px side padding, no wrap. Selected: primary colour, weight 600, 3px primary bar on the bottom edge (inset 8px, rounded top). Hover: muted background. No icons.
- **375px:** the row scrolls sideways (`overflow-x:auto`, thin scrollbar, no wrapping, no scroll-snap). The selected tab is always scrolled into view (centred) on load, on deep link and on arrow keys. The next tab is cut by the edge, which is the cue that more exist.
- **1280px:** same component, same look. Tabs fit, nothing scrolls. The panel stays the same 760px column.
- **RTL:** the row starts at the right, tabs read right to left, the bar and scroll mirror (logical properties only). ArrowLeft/ArrowRight swap.
- **Light and dark:** tokens only (`--color-primary`, `--color-text-muted`, `--muted-bg`, `--color-border`).

## Tabs and content
| Tab | Id | Content |
|---|---|---|
| View | `view` | Card 1 **Appearance**: Language and Theme segmented. Card 2 **Default currency**: the **067 segmented control** (EGP / USD) with its help text, directly under Appearance |
| Categories | `categories` | The approved 014/047 categories card, unchanged |
| Tags | `tags` | The approved 014 tags card, unchanged |
| Rates | `rates` | The approved "Rates used (EGP per 1 USD)" table and its dialog, unchanged (moved out of the currency card) |
| Features | `features` | The new panel below |

**067 placement:** the currency segmented control lives in **View**, in its own card under Appearance. It is full width up to 360px, two options. The rates table that used to sit under it moves to the **Rates** tab. The help text under the control stays ("Stored amounts never change...").

**Coupling to `usd_view` (proposal, needs a yes):** while `usd_view` is off, the USD segment is disabled (`aria-disabled="true"`, dimmed) and a note under the control says "US dollar view is off. Turn it on under Features to show totals in USD." with a link to the Features tab. Switching `usd_view` off while USD is the default resets the default to EGP. The Rates tab stays visible either way, so saved rates are never hidden.

## Deep link
- Format: `#settings?tab=view|categories|tags|rates|features`. Later tabs use their id the same way (`subscriptions`, `import`) once they exist.
- Unknown, missing or empty `tab` goes to **View**. `#settings` alone is View.
- Clicking a tab **replaces** the hash (`history.replaceState`), so Back leaves Settings instead of walking through tabs. `hashchange` (a link, typed URL) selects the tab. The header Settings link and every other screen link to `#settings`; the "Open Features" link uses `#settings?tab=features`.
- Panels are built once per visit and hidden with `hidden`; switching tabs does not refetch.

## Accessibility
- Container `role="tablist"` with `aria-label` ("Settings sections"). Each tab is a `<button role="tab">` with `id="tab-<id>"`, `aria-controls="panel-<id>"`, `aria-selected="true|false"`.
- Each panel `role="tabpanel"`, `id="panel-<id>"`, `aria-labelledby="tab-<id>"`, `tabindex="0"` (so a panel with no focusable first control is still reachable), `hidden` when not selected.
- **Roving tabindex:** only the selected tab has `tabindex="0"`, the rest `-1`. **Focus order:** Tab enters the tablist on the selected tab; Tab again leaves it into the active panel (the panel itself, then its controls); Shift+Tab goes back. Inactive panels are `hidden`, so they are skipped.
- **Keys (automatic activation: focus and selection move together):** ArrowRight next, ArrowLeft previous (swapped in RTL), both wrap; Home first; End last. Enter/Space on a focused tab keep it selected. Click selects.
- Focus ring: 3px primary, drawn inside the tab (`outline-offset:-3px`) so the scroll area does not clip it. Tab targets 48px tall.
- Colour is never the only signal: the selected tab also has the bar and weight 600.
- Selecting a tab does not steal focus into the panel; it updates the hash only.
- Switches: `role="switch"`, `aria-checked`, `aria-labelledby` (the feature name), `aria-describedby` (its description), text beside the switch (On / Off), 44px high. Row errors are `role="alert"`. The success toast is a `role="status"` live region.

## Features panel
One card titled **Features** with a one-line help ("Switch parts of Floosy on or off. Your data is never deleted; a switched-off feature just hides."), then one row per flag, always in this order. Row: name (600) and one-line description on the inline-start side, the other-language name under it (small, muted), the switch with On/Off text at the inline-end. Mobile: same row, text wraps; the switch keeps its 44px target.

| Flag | EN name / description | AR name / description |
|---|---|---|
| `checkin` | Daily check-in / A short evening prompt to confirm today's spending. | تسجيل يومي / سؤال قصير كل مساء لتأكيد مصروف اليوم. |
| `worth_it` | Worth it? / Mark a purchase as worth it or not, and see the totals. | هل تستحق؟ / علّم المشتريات بأنها تستحق أو لا، وشاهد الإجماليات. |
| `letter` | Monthly letter / A short written summary of the month, shown on the 1st. | رسالة الشهر / ملخص مكتوب قصير للشهر، يظهر في أول الشهر. |
| `sub_watch` | Subscription watch / Flags price rises and subscriptions that look stopped. | مراقبة الاشتراكات / ينبّه إلى ارتفاع الأسعار والاشتراكات التي يبدو أنها توقفت. |
| `cash_check` | Cash check / Compares cash you logged with cash you withdrew. | مراجعة النقد / يقارن النقد الذي سجلته بما سحبته. |
| `fees` | Bank fees / Shows fees and charges apart from your spending. | رسوم البنك / يعرض الرسوم والعمولات بمعزل عن مصروفك. |
| `usd_view` | US dollar view / Lets you show totals in US dollars using the saved monthly rates. | العرض بالدولار / يتيح عرض الإجماليات بالدولار بأسعار الأشهر المحفوظة. |
| `trip_tags` | Trip tags / Groups travel spending under a trip tag with its own total. | وسوم الرحلات / يجمع مصروف السفر تحت وسم رحلة له إجماليه. |
| `heatmap` | Spending heatmap / A calendar that shades busy spending days. | خريطة الإنفاق / تقويم يظلّل أيام الإنفاق المرتفع. |
| `left_today` | Left today / Shows how much you can still spend today within budget. | المتبقي اليوم / يعرض كم تستطيع إنفاقه اليوم ضمن الميزانية. |
| `cash_shortcut` | Cash shortcut / A quick "Add cash expense" button on every screen. | اختصار النقد / زر سريع «إضافة مصروف نقدي» في كل شاشة. |

The wording is a proposal; the flag ids are fixed. The build task edits text through the i18n dictionary only.

### Switch states
- **Off / On:** track dim / primary, knob slides to the inline-end (mirrors in RTL), text "Off" / "On".
- **Saving:** the switch moves at once (optimistic), shows a small spinner and the text "Saving...", is `aria-busy="true"` and `aria-disabled="true"` and ignores clicks until the save ends. Only that row is busy.
- **Saved:** the row returns to normal; a toast "Daily check-in is now On." (`role="status"`).
- **Error:** the switch snaps **back** to its old value; under the description an inline `role="alert"` line with a warning icon: "Couldn't save "Daily check-in". It is still On." and a **Try again** button (44px) that repeats the change. Focus stays on the switch.
- **Panel loading:** five skeleton rows, `aria-busy="true"` on the group. Reduced motion stops the shimmer and the spinner.
- **Panel load error:** a warning notice (`role="alert"`) "Couldn't load your features." with **Try again**. No switches are shown.
- **No empty state:** the list is fixed at 11 flags. A flag with no stored row shows its default and is saved on first change (build detail for 109).

## Code notes for 109 (not in scope here)
- One shared **tabs** component in `web/ui.js` (options: tab list, selected id, label, on-select); Settings passes data and handles the hash. The switch and segmented control already exist: reuse them; the segmented control needs a per-option `disabled` option for the USD case.
- Strings go into the Settings i18n dictionary (EN and AR); no hard-coded text in the component.

## Checks run
`node --check tabs.js`; headless Chrome screenshots at 375 (framed) and 1280, EN/AR, light/dark, later tabs on and off. Not clicked by a human: arrow keys and Home/End, the saving and error rows, deep link via `hashchange`, screen reader output. Try them in the prototype (Next save fails, Load error, Later tabs on).

## Approval record
PENDING. To be filled with the date and what was approved once the user approves.
