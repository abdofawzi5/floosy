---
name: ui-ux-standards
description: Concrete UI/UX standards for Floosy (bilingual EN/AR finance dashboard) - Nielsen heuristics, WCAG 2.2 AA, Material 3 / Apple HIG points, finance-app patterns, calm visual style, type/spacing tied to web/tokens.css, RTL, and a review checklist. Use when designing, building, reviewing or verifying any screen, component or style change.
---

# UI/UX standards (the content; `ui-ux-first` is the process)

Sources, checked against the official pages on 2026-12-01: **NN** = Nielsen's 10 heuristics https://www.nngroup.com/articles/ten-usability-heuristics/ ; **WCAG** = WCAG 2.2 https://www.w3.org/TR/WCAG22/ (each SC anchor is its name in kebab-case, e.g. `#target-size-minimum`); **M3** = Material 3 https://m3.material.io/ ; **HIG** = Apple Human Interface Guidelines https://developer.apple.com/design/human-interface-guidelines/ ; **W3C i18n** https://www.w3.org/International/. Numbers marked "house rule" are Floosy choices, not from a standard. Sections 3, 5, 6, 8 and 9 open with a scope line; any number or claim with no URL, SC number or NN heuristic name is a house rule. Apple and M3 pages are script-rendered and could only be confirmed through search results, not read in full; claims I could not confirm were removed or relabelled as house rules.
Token names are from `web/tokens.css`; they feed the MUI theme and the Tailwind config, so use the theme/Tailwind name, never the raw value. Never hard-code a value that has a token. Reuse a shared component before building one (CLAUDE.md "one component per UI element").

## 1. Nielsen's 10 heuristics, applied
1. **Visibility of system status (NN):** show sync/loading/saved state; skeleton while loading; say which month is selected; show "last synced".
2. **Match with the real world (NN):** say "Spent", "Left", "Salary", not table names; real merchant names and logos; dates and currency in the user's locale.
3. **User control and freedom (NN, "emergency exit"):** undo or confirm on delete; every dialog has Cancel and Esc; filters have a "Clear" action.
4. **Consistency and standards (NN):** one component per control; same verb for the same action everywhere; platform conventions (bottom tabs on mobile, sidebar on desktop).
5. **Error prevention (NN):** validate amount and date inline; disable Save only with a visible reason; confirm destructive bulk actions.
6. **Recognition over recall (NN):** show current filters as chips; show category icon plus name; do not make users remember a rate or a rule.
7. **Flexibility and efficiency (NN):** keyboard shortcuts and search for power use; bulk categorise in Review; sensible defaults (current month, default currency).
8. **Aesthetic and minimalist design (NN):** one primary number per card; hide secondary detail behind a tap; no decoration that carries no meaning.
9. **Help users recognize, diagnose and recover from errors (NN):** plain-language message, what happened, what to do, a retry button. Never show raw DB errors.
10. **Help and documentation (NN):** short inline hints ("Why is this uncategorised?"), tooltips for jargon (rate source, "counts toward budget").

## 2. WCAG 2.2 AA must-haves (levels verified; AAA items are marked)
- **Text contrast 4.5:1; large text (>=24px, or >=18.66px bold) 3:1** (SC 1.4.3, large = 18pt or 14pt bold, i.e. 24px / 18.66px). **UI components, icons, chart marks, focus rings 3:1** against neighbours (SC 1.4.11). Check both themes and both languages.
- **Never colour alone** (SC 1.4.1): add sign, icon or text. Applies to income/expense, status, chart series (add labels or patterns).
- **Target size: at least 24x24 CSS px** (SC 2.5.8 AA, https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html ; smaller targets pass only if a 24px circle on each does not overlap another target). Floosy goes further (house rule): `--button-min-height: 44px` for all tappable controls, matching HIG 44x44pt (https://developer.apple.com/design/human-interface-guidelines/buttons) and M3 48x48dp (https://m3.material.io/foundations/designing/structure); 8px gap between neighbours is a house rule (an M3 8dp spacing figure could not be confirmed on the script-rendered page).
- **Focus visible** (SC 2.4.7) and **not obscured** (SC 2.4.11): sticky top bar, bottom tab bar and FAB must not cover the focused element (use `scroll-padding`). Existing ring: `:focus-visible` 3px `--color-primary`. Keep it.
- **Focus appearance (SC 2.4.13) is AAA**; still keep the ring 2px+ and 3:1 (house rule).
- **Reflow** (SC 1.4.10): works at 320 CSS px wide with no two-axis scrolling (data tables may scroll in their own container). **Text spacing** (SC 1.4.12) and **200% zoom** (SC 1.4.4): no clipped text; use `rem`/`em` or tokens, no fixed heights on text boxes.
- **Keyboard** (SC 2.1.1, 2.1.2, both A): everything operable, no traps; dialogs trap focus inside while open and return it on close; logical tab order (SC 2.4.3).
- **Names and labels** (SC 1.3.1, 3.3.2, 4.1.2): every input has a visible `<label>`; icon buttons have `aria-label`; custom controls (combobox, switch, tabs) expose role, name, value, state.
- **Status messages** (SC 4.1.3 AA, https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html): toasts and result counts use `role="status"`; error warnings `role="alert"`; sequential progress `role="log"`.
- **Error identification and suggestion** (SC 3.3.1, 3.3.3): name the field and say how to fix it. **Redundant entry** (SC 3.3.7, A): do not ask for data already given. **Accessible authentication** (SC 3.3.8 AA, https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html): an emailed sign-in link passes; a code field must allow paste and autofill (manual transcription of a code fails); never block paste or password managers.
- **Dragging alternatives** (SC 2.5.7, AA): any drag action has a click/tap alternative.
- **Reduced motion:** honour `prefers-reduced-motion: reduce` (SC 2.3.3 is AAA; adopted as house rule; Apple's equivalent is the Reduce Motion setting): remove slides/parallax, keep instant state change. No flashing >3/s (SC 2.3.1).
- **Language** (SC 3.1.1 A, 3.1.2 AA; https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html): `<html lang>` set, switched with the app language; mark inline foreign text with `lang`.
- **Page title and landmarks** (SC 2.4.2, 1.3.1): one `<h1>` per view, `main`, `nav`, headings in order.

## 3. RTL and Arabic (the app is bilingual)
Scope: items with a W3C/WCAG/Material URL are sourced; the rest are house rules.
- Use **logical properties** only: `margin-inline-start`, `padding-inline-end`, `inset-inline-end`, `text-align: start`. No `left`/`right` (the FAB already uses `inset-inline-end`). Set `dir` as an HTML attribute on `<html>` with the language, not via CSS; `lang` does not set direction, so set both (W3C, https://www.w3.org/International/questions/qa-html-dir ). Use `dir="auto"` on inputs and text inserted at run time. Reading order follows the DOM (WCAG SC 1.3.2).
- **Mirror** layout, back/forward chevrons, progress direction, sidebar side, and slider direction. **Do not mirror**: logos, clocks, media controls, and numbers (Material lists these under bidirectionality: https://m2.material.io/design/usability/bidirectionality.html ).
- **Numbers and money:** keep one numeral system per screen; Floosy uses Latin digits in `--font-mono`. Wrap amounts in an element with `dir="ltr"` (or `<bdi>`) so "-1,200.00 EGP" does not reorder inside Arabic text (W3C: text with no strong direction characters, such as "123-456", lays out LTR, and auto-detection is not foolproof). Put the currency code in a fixed position, not mirrored.
- **Arabic type:** use `--font-arabic`; line-height `--text-line-height-body-arabic` (1.7) because of diacritics and taller glyphs; **no letter-spacing** (house rule: tracking can break the joins between Arabic letters; already enforced by `html[lang="ar"] *{letter-spacing:0}` in `web/style.css`); no italics or all-caps; leave spare width for translated strings (house rule: test with the longest string; no fixed-width labels).
- Charts (house rule, sources conflict): Material's older guidance mirrors charts and timelines; Wikimedia Codex warns against mirroring time-based or chart elements when it changes interpretation (https://doc.wikimedia.org/codex/latest/style-guide/bidirectionality.html). Floosy decision: time axis runs inline-start to inline-end (flips in RTL), legends and tooltips use logical placement, numeric tick labels stay LTR. Record the choice in DESIGN.md.
- Test every screen in `ar` with long names, mixed Arabic/Latin merchant names, and 200% zoom. Icons with direction (arrow, back) flip; others do not.

## 4. Material 3 and Apple HIG points that apply
- **Navigation:** M3 navigation bar is for 3-5 destinations with a 1-2 word label each; more than 5 collides with translated text, so use a rail or drawer (https://m3.material.io/components/navigation-bar/guidelines ). Wide windows use a navigation rail (https://m3.material.io/components/navigation-rail/guidelines ). HIG tab bars: fewer tabs are easier, avoid a "More" overflow tab, tabs are for navigation not actions (https://developer.apple.com/design/human-interface-guidelines/tab-bars ). Floosy: 4 destinations + Settings; badge for counts (Review) is a house choice.
- **Window size classes:** compact <600dp, medium 600-839, expanded 840-1199, large 1200-1599, extra-large >=1600 (https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes , which maps to M3 breakpoints https://m3.material.io/foundations/layout/breakpoints ). Floosy breaks at 900px (house rule); content max width 1080px keeps line length readable (house rule).
- **Touch targets:** M3 48dp, HIG 44pt (links in section 2). Use 44px minimum (house rule).
- **Dialogs (house pattern):** bottom sheet on mobile, centred modal on desktop; one primary action, clear Cancel, never a dialog on top of a dialog.
- **Type:** a small fixed scale with roles, not ad-hoc sizes; use relative units so text resizes (WCAG SC 1.4.4).
- **Elevation/shape (house rule):** prefer tonal surfaces and 1px borders over shadows for calm; consistent radii by role (`--radius-card`, `--radius-button`).
- **Colour roles (house rule):** use roles (primary, surface, on-surface, error), not raw hex; every "on-X" colour must pass 4.5:1 on X.
- **Dark mode (house rule):** not inverted light; lower-saturation accents; re-check contrast; avoid pure #000/#fff blocks.
- **Feedback:** every tap gets an immediate visual state (hover, pressed, focus, disabled); disabled looks disabled and is explained. Motion 150-250ms ease-out is a house rule; NN/g gives 100ms for simple feedback, 200-300ms for larger changes, and warns >=500ms feels slow (https://www.nngroup.com/articles/animation-duration/ ).

## 5. Finance-app patterns
Scope: these finance patterns are house rules (no authoritative source on finance-app UX was found); only items naming a WCAG SC are sourced.
- **Amounts:** monospace with tabular figures (`--font-mono`, `font-variant-numeric: tabular-nums`) so columns align; right-aligned in tables (inline-end in RTL); group thousands, fixed 2 decimals for money; format with `Intl.NumberFormat` and the active locale, never string concatenation.
- **Sign and colour never alone** (WCAG SC 1.4.1): show "-" / "+" or "Income"/"Expense" text; red/green only as reinforcement, and pick shades that stay distinguishable for colour-blind users. Do not use red for every expense: spending is normal, not an error. Reserve `--color-error` for problems.
- **Currency:** always show the currency code or symbol next to non-default currency; show the original amount and the converted amount with the rate source and date; label estimated values as "approx." Do not mix currencies in one total without saying so.
- **Hierarchy:** one hero number per view (spent this month), then context (vs salary/budget), then detail. Delta vs last month with direction text, not only an arrow.
- **Empty state:** say why it is empty and what to do ("No transactions this month. Sync your SMS or add a cash expense") with one action.
- **Loading state:** skeletons shaped like the final content; keep layout stable (no jump); do not show a spinner over stale numbers without marking them stale.
- **Error state:** keep last good data visible if possible, show an inline message with Retry; distinguish "offline" from "failed".
- **Partial/stale data:** show "Updated <time>" and flag uncategorised or missing-rate items instead of silently excluding them from totals.
- **Trust cues:** show data source ("from SMS", "Manual"), what counts toward totals, an audit path (tap number -> its transactions), no surprise auto-changes, destructive actions confirmed, private data masked where it is not needed (card numbers last 4 only), no real data in screenshots or docs.
- **Calm tone:** neutral, factual copy; no shaming ("You overspent!"); no urgency tricks.

## 6. Calm visual style rules
Scope: house rules that define the calm style chosen in `docs/design/dashboard/DESIGN.md` (Gestalt proximity named as background, not as a cited source); reduced motion is sourced in section 2.
- **Few colours:** neutrals for most of the screen; one primary; semantic colours only for meaning. House rule: max ~5 hues visible per screen; chart palette `--pal-1..10` only when a chart needs it.
- **Flat and quiet:** 1px `--color-border` cards, no gradients at all, one shadow token only (`--elevation-popover`: combobox panel, dialog, toast, Review bulk bar, mobile FAB), no glow, no pure-saturated large fills. Large areas use `--color-background`/`--color-surface`.
- **Whitespace is structure:** group by proximity (Gestalt) before adding borders or boxes; more space between groups than inside them.
- **Status chips are neutral:** `--color-surface-sunken` fill, `--color-text` text; only the icon carries the semantic colour.
- **One accent action per view:** a single primary button; the rest secondary or text buttons.
- **Motion:** only to explain state change; house rule 120-200ms via `--motion-fast` / `--motion-base` (`--ease-standard`); both become 0ms under `prefers-reduced-motion`; no looping animation, no auto-playing anything.
- **Icons:** one set, one stroke weight, inline SVG, always with a text label or `aria-label`; no emoji as icons.
- **Density control:** house rule: show max ~5-7 items per group before grouping, "Show more" or a table; type weights follow the one rule in section 7.
- **Low stimulation:** no badges that never clear; no red dots unless action is needed; notifications only for things the user can act on.

## 7. Type and spacing scale (from `web/tokens.css`)
| Role | Token (desktop / mobile) | Use |
|---|---|---|
| Hero | `--text-hero-size-desktop` 40 / `-mobile` 32, Plex Mono 600 | the one hero number per screen |
| H1 | `--text-h1-size-desktop` 28 / `-mobile` 24, weight 600 | page title, one per view |
| H2 | 20 / 18 | section title |
| H3 | 16 / 16, weight 600 | card title |
| KPI | `--text-kpi-size-*` 20, Plex Mono 600 | secondary figures |
| Body | 16 / 16, line-height 1.5 (Arabic 1.7) | default; never below 16px for body on inputs (house rule: iOS Safari zooms into inputs with smaller text) |
| Small | 14 / 14 | secondary text, table cells |
| Caption | 12 / 12, weight 500 | labels, axis ticks; not for essential info |
Spacing: only `--space-4/8/12/16/24/32/48`. Usage (house rule): 4 = icon gap, 8 = inside chips/buttons, 12 = gap inside rows and between a label and its control, 16 = card padding and form gaps, 24 = between cards, 32-48 = between sections. Radii: `--radius-button` 12, `--radius-card` 16, `--radius-chip` 999. Layout tokens: `--topbar-h`, `--tabbar-h`, `--sidebar-w`, `--content-max`, `--reading-max`, `--avatar-size`. Input, checkbox, switch and outline-button borders use `--color-border-strong` (>=3:1); card outlines stay `--color-border` (decorative). Fills for chips, skeletons and hover use `--color-surface-sunken`. Fonts: `--font-body` (Plex Sans + Plex Sans Arabic), `--font-mono` for amounts. Line length for prose 45-75 characters (house rule from common typographic practice; WCAG SC 1.4.8 is AAA and asks for no more than 80 characters). Type weights (house rule, one rule for the whole app): only 400 and 600, plus 500 for the caption role; at most 2 of these weights inside one card.
A new size, space or colour needed? Add a token in `tokens.css`, do not inline it.

## 8. Data-dense dashboard rules
Scope: items with a URL or WCAG SC are sourced (more in 8b); the rest are house rules.
- **Hierarchy (progressive disclosure; NN/g: more than 2 levels hurts usability, https://www.nngroup.com/articles/progressive-disclosure/ ):** summary -> breakdown -> transactions. Detail lives one tap deeper (dialog/sheet), not on the main view.
- **Scan pattern:** most important top-start; consistent card order across months; align numbers on one edge.
- **Tables:** sticky header, sortable only where useful, row height >=44px for touch (house rule, from the 44px target rule), zebra or 1px dividers (house rule: not both; NN/g says either helps keep place, https://www.nngroup.com/articles/data-tables/ ), truncate with tooltip/`title` for long names, keyboard-focusable rows that open details. On mobile switch to a card/list per row, not a shrunk table.
- **Filters:** visible as chips with a Clear all; keep filter state in the URL/hash so back works; show the result count.
- **Charts:** pick the simplest type (bar for compare, line for trend over time, donut only for <=5 parts (house exception: NN/g rates pie/donut poor for comparison), otherwise a sorted bar); start bar axes at zero; label directly instead of legend where possible; always give a text/table alternative or `aria-label` summary; no 3D, no dual axes; house rule: limit to ~5 series then group as "Other" (`--color-chart-other`); do not rely on colour alone (WCAG SC 1.4.1, 1.4.11); tooltips also reachable by keyboard.
- **Comparisons:** same period length, same scale; label the period ("Nov vs Oct").
- **Large lists:** paginate or virtualise; keep scroll position when going back.

## 8b. Further practices (sourced; research pass 2026-12-01)
- **Chart encoding:** show numbers by length or 2D position (bar, line); avoid area, angle and 3D (pie, donut, treemap, gauge); sort bars; never use colour to show magnitude, only to highlight or group, and pair it with shape or position. https://www.nngroup.com/articles/dashboards-preattentive/
- **Chart text alternative:** give a short description plus a long one (scales, values, trends); show the long text or a data table on the page for everyone, not only via `aria-describedby`. https://www.w3.org/WAI/tutorials/images/complex/
- **Chart colour cue:** distinguish series with symbol, line style or direct labels as well as colour (also Android guidance on cues other than colour). https://developer.android.com/guide/topics/ui/accessibility/principles
- **Loading:** under 1s show nothing; 2-10s a spinner (single card) or a skeleton shaped like the page (full page); over 10s a progress bar with a cancel. https://www.nngroup.com/articles/skeleton-screens/ and https://www.nngroup.com/articles/response-times-3-important-limits/
- **Calm skeletons:** NN/g says shimmer or pulse is optional and can distract or cause accessibility problems; prefer a static skeleton (house decision: the one shimmer exception in section 6 should respect reduced motion).
- **Empty states:** say what is happening (no results, not "loading"), teach what belongs there, and give a direct button to start. https://www.nngroup.com/articles/empty-state-interface-design/
- **Errors:** put the message next to the field, never rely on colour alone, scale severity (inline for minor, modal only for serious), say the specific problem and a way forward, keep what the user typed, avoid blame words like "invalid" or "incorrect"; do not flag a field before the user has finished with it. https://www.nngroup.com/articles/error-message-guidelines/
- **Undo over confirm:** prefer undo for reversible actions; confirm only costly or irreversible ones, name the item and use outcome labels ("Delete rule" / "Keep rule", not Yes / No); routine confirms train users to click through. A bank example in the article confirms only payments above the user's normal range. https://www.nngroup.com/articles/confirmation-dialog/
- **Disclosure depth:** show only a few important options first; max 2 disclosure levels; label the trigger clearly. https://www.nngroup.com/articles/progressive-disclosure/
- **Tables:** freeze header row and first column when the table scrolls; dividers or zebra help users keep their place. https://www.nngroup.com/articles/data-tables/
- **Reduced stimulation by timing:** keep feedback animation near 100ms and larger transitions 200-300ms; longer than 500ms reads as a delay. https://www.nngroup.com/articles/animation-duration/
- **Code entry:** allow paste and browser autofill in sign-in code fields. https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html
- **Bidi inputs:** use `dir="auto"` on free-text fields (merchant names, notes) so mixed Arabic/Latin text lays out per its own direction. https://www.w3.org/International/questions/qa-html-dir
- **Finance-specific note:** no NN/g or platform-owner page on budgeting-app UX was found; the finance patterns in section 5 are house rules built on the sources above. Re-check if a primary source appears.

## 9. Style catalogue (pick one, say so in DESIGN.md)
Scope: house analysis, not from a standard; WCAG references are named inline.
| Style | Use when | Risks |
|---|---|---|
| **Calm minimal** (flat, bordered, neutral + one accent) | personal finance, daily use, reading numbers | can feel bland; weak hierarchy if everything is grey |
| Soft neumorphic-lite (soft shadows, tonal surfaces) | marketing, onboarding, hero cards | low contrast edges fail WCAG 1.4.11; shadows add noise; avoid for data UI |
| Editorial (large type, generous whitespace, serif accent) | monthly letter/summary pages | poor density; long scrolling; Arabic serif pairing is hard |
| Data-dense pro (small type, tight rows, many widgets) | analysts, trading, many accounts | overwhelms; small targets; high cognitive load; wrong for a calm tool |
| Glassmorphism (blur, translucency) | media/overlay accents | contrast varies with background; battery/perf cost; fails reduced-transparency |
| Playful/gamified (illustration, streaks, confetti) | habit-forming, youth | conflicts with calm and trust; can shame users; motion heavy |
| Dark-first "fintech neon" | trading/crypto | high stimulation; saturated-on-dark contrast and halation issues |
| Bento grid (modular cards of mixed size) | overview dashboards | breaks reading order and RTL mirroring if sizes vary; keep a strict grid |
**Floosy fits: Calm minimal**, with a light bento-style card grid on Overview (strict 12/16-based grid) and an editorial touch only for the monthly letter. This matches the approved dashboard design (flat, 1px borders, radius 16/12, no shadows or gradients).

## 10. Review checklist (reviewer and verifier tick each)
**Reuse and tokens**
- [ ] Uses existing shared components; no copy of a dropdown, dialog, chip, picker, switch
- [ ] No hard-coded colour, font size, spacing or radius outside tokens; new needs added to `tokens.css`
- [ ] Spacing only from `--space-*`; type only from the scale in section 7
**Accessibility (WCAG 2.2 AA)**
- [ ] Text contrast >=4.5:1 (large 3:1); icons, borders of inputs, focus ring, chart marks >=3:1; checked in light, dark, EN, AR
- [ ] Meaning never by colour alone (sign, icon, label present)
- [ ] All targets >=44px (never below 24px SC 2.5.8) with spacing
- [ ] Full keyboard use, visible focus, focus not hidden by sticky bars, dialogs trap and restore focus, Esc closes
- [ ] Inputs have visible labels; icon buttons have `aria-label`; live regions for toasts/errors
- [ ] Reflow OK at 320px and 200% zoom; no clipped text
- [ ] `prefers-reduced-motion` honoured; no flashing
**RTL and i18n**
- [ ] Only logical CSS properties; layout, chevrons and sidebar mirror in `ar`
- [ ] Amounts/IDs isolated with `dir="ltr"`/`<bdi>`; Arabic line-height 1.7, no letter-spacing
- [ ] No hard-coded strings in components; strings translated in both languages; the longest translated strings still fit (house rule)
**Finance patterns**
- [ ] Amounts: mono, tabular, `Intl.NumberFormat`, aligned to inline-end, currency shown, sign not colour-only
- [ ] Non-default currency shows original, converted, rate source
- [ ] Empty, loading, error, success, long-content states all exist and match the design
- [ ] Totals state what is included/excluded; stale or missing data flagged
- [ ] Destructive actions confirmed or undoable; no raw errors shown
**Calm and density**
- [ ] One primary action and one hero number per view; no gradient, glow, emoji icon; the only shadow is `--elevation-popover`
- [ ] Secondary detail behind a tap; <=~7 items per group before grouping (house rule)
- [ ] Charts: simplest type, zero baseline, labelled, text alternative, <=5 series then "Other" (house rule)
**Process**
- [ ] Matches the approved `docs/design/<feature>/` prototype; deviations listed
- [ ] Checked at 375px and 1280px, both themes, both languages
