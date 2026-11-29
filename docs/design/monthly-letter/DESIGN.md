# Monthly letter card (task 124)

**Approval:** approved by delegation 2026-11-29 (owner waived review: "continue until you finish everything, don't wait for my approval or review"). Approved: this document and `prototype.html`. Build tasks 143 and 144 may depend on it.

Files: `prototype.html` (open from disk; tokens from `assets/design-tokens.css`; the bar at the top is prototype-only, do not build it). Visual system is the approved dashboard design (`docs/design/dashboard/DESIGN.md`): 1px-bordered card, radius 16, no shadows, Plex fonts, logical CSS properties only. No new tokens.

## What it is
One card in the Overview insight list (registry from 121, order `[left_today, usd_view, heatmap, cash_check, letter, regret, fees]`). It shows the letter stored in `monthly_letters` for one month. The app never writes or generates a letter: Claude writes it in a chat session (task 143) and stores it. No API key in the web app.

## Flag
Flag `letter` (migration 105 table). **Flag off: the card is not rendered at all** (no heading, no spacing, no empty state) and no query to `monthly_letters` is sent. Flag on and no letter: the empty state below.

## User flow
1. User opens Overview with the `letter` flag on. The card shows the letter of the Overview month if one is stored.
2. User steps to earlier or later months with the arrows in the card header.
3. A month with no letter shows the empty state with the phrase to say to Claude. User copies it (button), says it in a Claude session, approves the draft there.
4. Next time Overview loads (or the user retries), the letter appears.

## Layout (one card, full width of the insight grid)
- Header: heading "Monthly letter" (h2) and the **month switcher**: previous button, month label ("November 2026", `aria-live=polite`), next button. Arrow glyphs mirror in RTL. Targets 44px. Previous is disabled at the earliest month the app holds data for (build: earliest month with a transaction or letter); next is disabled at the current month.
- Initial month = the Overview month picker's month. The in-card switcher is local to the card and does not move the Overview picker (default chosen; keeps the other cards stable).
- Body: the stored text, **plain paragraphs only**, split on blank lines, rendered with `textContent` (one `p` per paragraph). Column max 68ch so lines stay readable at 1280px. No headings, bold or lists inside the body: the text is plain.
- Footer (small, muted): "Written 29 Nov", a chip with the language the letter was written in ("Written in English" / "Written in Arabic"), and, when that language differs from the current app language, the line "Letter text is shown as stored; it is not translated."

## Language and tone (decisions)
- Decided with the owner: the letter is written in the app's language at generation time (EN or AR) and the language is stored with it (`language` column, `en` or `ar`).
- The letter body is a block with its own `lang` and `dir` from the stored language, so an Arabic letter reads RTL inside an English UI and the reverse. The card chrome follows the app language.
- UI strings (heading, buttons, empty state, errors) come from the card's own `{en, ar}` table. Arabic strings are in the prototype.
- The app never translates a stored letter. To get the other language the user asks Claude again for that month (a new letter replaces the old one for the month, build 142 decides upsert).
- **Tone for the skill (143):** plain, warm, second person ("you"), calm, never judging or scolding. Short sentences, no jargon, no finance slang. Three short paragraphs: (1) what changed against last month, (2) what grew most and the likely reason, (3) exactly one concrete suggestion. Numbers rounded ("about 15,000 EGP"), never to the cent. Only category and display names, never SMS text, card numbers or merchant ids. About 80 to 150 words. In Arabic: plain modern standard Arabic, same three paragraphs, Western digits, amounts as "16,200 جنيه".

## Empty-state phrase (the trigger shared with skill 143)
The skill does not exist yet, so this design fixes the phrase and 143 must match it:
- English: `Write my monthly letter for November 2026` (month name in English, four-digit year).
- Arabic: `اكتب رسالتي الشهرية لشهر نوفمبر 2026`.
- 143's skill description must trigger on both forms and on the month given as `2026-11`. The card shows the phrase in the current app language and a "Copy phrase" button (copies the exact text; label changes to "Copied" for 1.5s, announced politely).

## States
- **Normal:** letter text, footer.
- **Loading:** skeleton card, `role=status`, labelled "Loading".
- **Empty (no letter, past month):** bold "No letter for September yet", one line saying Claude writes it in a chat session, the phrase in a code-styled block, "Copy phrase", and "You will see it here once you approve it in the chat."
- **Current month with no letter:** info notice "This month is not over yet. A letter can be written after it closes." (default: the card does not push a phrase before the month ends; a stored letter for the current month still displays, e.g. one written on the last day.)
- **Error:** alert notice "Could not load the letter" with "Try again". Other Overview cards unaffected.
- **Flag off:** nothing shown (see Flag).
- **Long content:** body wraps; no scrolling or truncation; 68ch column. Very long letters (build may cap the body at a stored limit, 4,000 characters) just grow the card.
- **No permission / not signed in:** the whole Overview is gated by sign-in, nothing card-specific.

## Responsive
375px: one column, card full width, switcher wraps under the heading if needed, the phrase block wraps (`overflow-wrap:anywhere`) and the copy button drops below it. 1280px: card spans the full insight grid, text stays at 68ch at the start edge.

## Accessibility
Card is a `section` labelled by its heading. Contrast >= 4.5:1 (tokens). Focus ring 3px. Targets >= 44px. Month change announced through the live label. State never colour alone (notices have text and icon in build). Reduced motion disables the skeleton pulse. Light and dark use the dashboard's derived semantic colours; the prototype has both toggles.

## Defaults chosen for open questions (owner waived review)
- Language and tone as above (follows app language at generation, stored, never translated).
- In-card switcher is independent of the Overview picker.
- Plain-paragraph body, no markdown.
- Trigger phrase fixed above; 143 matches it.
- Current month without a letter shows the "not over yet" notice instead of the phrase.
- Copy button is the only action; no edit or delete in the web app (changes happen in the chat).

## Handoff notes
- 144 builds the card with the shared card, button and notice components; the month switcher should reuse the shared month picker if it fits (add an option, do not fork), otherwise raise it before building a new one.
- `monthly_letters` needs `month`, `language`, `body`, `created_at`; if 142 lacks `language`, add it (decided with the owner).
