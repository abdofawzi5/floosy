# 025 — Web UI kit: formatting, icons, shared controls

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 024
- **Can run in parallel with:** 015–022

## Goal
Shared, screen-free helpers so screen tasks can run in parallel without each building their own.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Language and theme, USD rules, Categories and tags in the product, Accessibility
- `docs/design/dashboard/prototype.html` (icon SVGs, chip/toast/dialog/state markup) and `prototype.css` (class names)
- `web/i18n.js`, `web/app.js` (contracts)

## Files and exports
- `web/format.js` (pure, no DOM, no `api.js`): `money(amount, currency, lang)` (EN `EGP 1,234.50`, AR `1,234.50 ج.م`, USD `USD 10.00` / `10.00 دولار`, Western digits), `rate(n)`, `date(d, lang)` and `dayLabel` (Today / Yesterday / date) via `Intl` with `ar-EG-u-nu-latn`, `cairoToday()`, `cairoMonth(ts)`, `prevMonth('YYYY-MM')`, `cairoNoon('YYYY-MM-DD')` → ISO timestamp at 12:00 Africa/Cairo (correct across Egyptian summer time), `largestRemainder(values) → integer percents that sum to 100`.
- `web/icons.js`: UI icons and the 16 category icons (`utensils, cart, car, zap, heart, bag, sub, terminal, calendar, gift, home, plane, book, coffee, phone, card`) plus `tag` and `inherited`, returned as SVG nodes from constant markup.
- `web/ui.js`: `bidi(text)` (isolated span), `toast(msg)` (`role=status`), `openDialog(dialogEl)` (native `<dialog>`, bottom sheet under 900px, Esc closes, focus returns to the opener), `stateLoading/stateEmpty/stateError(container, opts)` (error has "Try again"), `monthPicker(months, current, onChange)` (disabled at the ends, arrows swap in RTL), `chip.*` builders (manual, declined, not-an-expense, usd, rate-with-source, rate-pending, disabled, over-budget), `categoryChip(cat, lang)` (icon in `--pal-N` or grey), `tagChip(tag, {inherited, fromCategory})` (filled + solid + tag icon vs outline + dashed + inherited icon, with hidden "From category X" text and a tooltip), `switchControl`, `segmented`, `dataChanged()` (dispatches `floosy:data-changed`).

## Acceptance criteria
- [ ] Every export above exists; `format.js` imports nothing from the DOM or `api.js`.
- [ ] `cairoNoon('2026-07-01')` and `cairoNoon('2026-01-01')` give 09:00Z and 10:00Z respectively (summer and winter time); quick assert-based self-check in Result.
- [ ] `largestRemainder` sums to exactly 100 for made-up inputs, including ties.
- [ ] Chips and dialogs match the prototype in EN/AR and light/dark; tag chips differ by fill, border style and icon, not colour alone.
- [ ] No `innerHTML` with data.
- [ ] Only the three files above changed.

## Out of scope
- Tests (037 covers `format.js`). Data loading (026).

## Result
Files (new, in `web/`): `format.js`, `icons.js`, `ui.js`. Nothing else changed.

Checks:
- `format.js` self-check in Node (assert-based, run from the scratchpad, not committed; 037 owns real tests): `cairoNoon('2026-07-01')` = 09:00Z, `cairoNoon('2026-01-01')` = 10:00Z; also the DST switch days (2026-04-23 10:00Z, 04-24 09:00Z, 10-29 09:00Z, 10-30 10:00Z). `largestRemainder` sums to 100 for 9 made-up inputs incl. ties (`[1,1,1]` gives `[34,33,33]`), total 0 gives zeros. `money` EN/AR/USD formats, `prevMonth` across January, `cairoMonth` across midnight. `format.js` has no imports.
- Headless Chrome (playwright-core, local server, a throwaway gallery page outside the repo), EN/AR x light/dark x 375/1280: no console or CSP errors; screenshots reviewed (chips, category and tag chips, month pickers, switch, segmented, loading/empty/error, toast). Behaviour: month picker disabled at the ends and fires onChange, switch toggles `aria-checked` and label, Try again fires, `openDialog` opens with focus in the first input, Esc closes and focus returns to the opener, toast has `role=status`.
- Tag chips: hand-added = filled, solid border, tag icon; inherited = no fill, dashed border, arrow icon, `title` and hidden `.sr` text "From category X" (AR: "من تصنيف X").
- `grep innerHTML` on the three files: none.

Decisions: icons come from the existing sprite in `index.html` (it already holds all 16 category icons, `tag`, `inherit`), so `icons.js` wraps `ico()` instead of repeating the SVG markup. Colour goes through `style.setProperty('--c', 'var(--pal-N)')` (N = colour index + 1). `chip.*` and `ui.js` carry their own small EN/AR table. Extra exports beyond the list: `monthLabel` (format.js), `CATEGORY_ICONS`, `UI_ICONS`, `icon`, `categoryIcon`, `tagIcon`, `inheritedIcon`.

Risks / notes for later tasks:
- `money()` returns a plain string; in Arabic wrap it with `bidi()` so the number does not scramble.
- `openDialog(dlg)` does not build the dialog frame (title, close button); each dialog task builds it with `h()` using `.dlg-h`/`.dlg-b`/`.dlg-f`.
- `monthPicker` labels are set at build time; a screen re-render on `floosy:lang` rebuilds them.
- `dayLabel`/`date` take `'YYYY-MM-DD'` or a timestamp; timestamps are converted to the Cairo day first.
