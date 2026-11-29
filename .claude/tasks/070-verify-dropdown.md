# 070 — Verify: dropdown acceptance

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done (verifier PASS on code checks, 2026-11-29; human click-through listed in Result)
- **Depends on:** 069 (and any fixes)
- **Can run in parallel with:** none

## Goal
Check tasks 063–068 acceptance criteria and pass/fail each.

## Context (read only these)
- Task files 063–069, the files they name

## Acceptance criteria
- [ ] Every checkbox in 064–068 is checked against the code (grep for select, innerHTML, style=; keys and ARIA attributes present).
- [ ] Open call sites found: transactions (4), cash dialog, Review, month picker, Settings currency, and 032 (detail) once built.
- [ ] Review 069 has no open critical findings.
- [ ] Pass/fail table in Result.

## Out of scope
- Fixing anything.

## Result
Verdict: **PASS** on everything provable without a browser. Visual, keyboard-in-browser and screen-reader items are "human check", not fails.

Checks run (2026-11-29):
- `node --check` on combobox.js, screens/transactions.js, screens/review.js, screens/settings.js, dialogs/cash-expense.js, dialogs/transaction-detail.js, ui.js: all ok.
- `for f in web/*.check.mjs`: color-utils, combobox, data, icon-picker all exit 0.
- `grep "h('select'"` over web JS and HTML outside vendor: no hits (only a comment in combobox.js line 1). No `<select` in web/.
- `grep "innerHTML\|style="` in combobox.js, transactions.js, cash-expense.js, review.js, settings.js, transaction-detail.js: no hits. ui.js has only a comment. Colour goes through `style.setProperty` (CSSOM).
- Shared files untouched by the swaps: data.js, icons.js, dialogs/icon-picker.js show no modifications in git.
- transactions.js, cash-expense.js, settings.js and transaction-detail.js show no diff against HEAD, so their swap is already committed. The checks above read current file contents, not a diff.

Pass/fail table (070 acceptance):

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1a | 064 API: `combobox({label, options, value, placeholder, onChange, searchMin})`, `.value` get/set | PASS | combobox.js L33; L192 (defineProperty get/set) |
| 1b | 064 ARIA: combobox/listbox/option, aria-expanded, aria-controls, aria-activedescendant, aria-selected, labels | PASS | L48-57, L77, L86-88, L123 |
| 1c | 064 keys and focus: type-to-filter, Up/Down, Home/End, Enter, Esc (returns focus), Tab closes, focus to search on open, click outside closes | PASS (code) | L151-168; L131; L114; L141 |
| 1d | 064 search EN+AR, label follows UI language with fallback; searchMin default 7 hides search; list stays keyboard-operable | PASS | L18-23; L19; L34; L52; combobox.check.mjs |
| 1e | 064 icon / colour dot via categoryIcon and palVar; no edits to data, ui, icons | PASS | L7; L38-43; data.js, icons.js, icon-picker.js unmodified |
| 1f | 064 popover at 1280, sheet at 375 with backdrop, RTL placement, 44px targets, "No results" EN/AR | PASS (code); human check (visual) | CSS L466-495 (popover; `max-width:899.98px` sheet; `::backdrop`); min-height 44px L456, L478; S.none L10, L12 |
| 1g | 064 zero innerHTML and zero inline style= in combobox.js | PASS | grep empty |
| 1h | 064 mixed-case self-test | PASS | combobox.check.mjs ok (EN, AR, alef/diacritic folding, nextEnabled) |
| 2a | 065 transactions: no `h('select'`; select() delegates to combobox | PASS | transactions.js L120; grep empty |
| 2b | 065 Category/Tag carry colour/icon; "All" and "No tag" kept; state and reload unchanged | PASS | L192-194 (icon, color, colorHex); L185 `set`; reload untouched |
| 2c | 065 Show select-only (6 options); Category/Account/Tag searchable EN+AR | PASS | SHOWS L33 (6 <= searchMin 7); rowOpt labelAr L119 |
| 2d | 065 375 sheet, 1280 popover, EN/AR, light/dark | human check | visual only |
| 3a | 066 cash dialog: no native select; value, "Choose" placeholder, aria-invalid validation, category_override save unchanged | PASS | cash-expense.js L79-86; L100-101 (`category_override: cat.value`, e_cat check) |
| 3b | 066 open list stacks above dialog; Esc closes list first | PASS (code); human check (Esc in browser) | popover top layer; combobox.js L159 stopPropagation |
| 3c | 066 Review: each row has a combobox; bulk assign and select-all wired; one list open at a time | PASS (code); human check | review.js L43, L88, L94-95, L138, L177-189; one-open via onOutside combobox.js L111-115 and Tab closes L160 |
| 3d | 066 disabled categories not offered unless current | PASS | pickable() data.js L39 used in cash-expense, review and transaction-detail |
| 3e | 066 EN/AR, light/dark, 375, 1280 | human check | visual only |
| 4a | 067 settings currency: segmented(), no `h('select'`; label and aria-describedby kept | PASS | settings.js L92-102; L111 (`set-cur-h`); grep empty |
| 4b | 067 write error: back to saved currency and fail toast; success: dataChanged() | PASS | settings.js L93-99 (aria-pressed restore, fail toast); L100 dataChanged |
| 4c | 067 keyboard, 44px, EN/AR, light/dark | PASS (native buttons, `.seg` styles); human check (visual) | ui.js L126-130 |
| 5a | 068 monthPicker signature unchanged; arrows and list in sync; prev/next disabled at ends | PASS | ui.js L64 signature; sync L70-71 |
| 5b | 068 month labels EN/AR; aria-live kept | PASS | ui.js L66 labelAr; L69 live region |
| 5c | 068 375, 1280, RTL, dark, keyboard | human check | visual only |
| 6 | 032 detail call site uses combobox, not a native select | PASS | transaction-detail.js L61-63 (auto option); node --check ok |
| 7 | Review 069 has no open critical findings | PASS | 069 lists 0 critical and 2 major. Both majors fixed in code: onLang self-removes when disconnected (combobox.js L181-182, L189); onResize and onScroll skip on MOBILE (L117-118). Device check of the keyboard case still needed. |
| 8 | Pass/fail table in Result | PASS | this table |

Human checks (not fails):
- 375 bottom sheet: open, keyboard up, search focus, backdrop close (064, 065, 068).
- 1280 popover in Add cash dialog: stacking, Esc closes list only, dialog stays open, flip-up (066).
- Review: one list open at a time; bulk assign and select-all (066).
- Arabic RTL, light and dark, `.cb-opt.hl` contrast, 44px targets (all).
- Screen reader names in EN and AR; VoiceOver on Safari for popover inside dialog (064, 069).
- Settings currency error rollback with a real failing write (067).
- Month picker arrow and list sync, and keyboard (068).

Minor items left open (not criteria, not fixed): duplicate `.cb-q` padding line (style.css); unused `.month .lbl` rule; nested role=combobox on the search input plus the trigger (APG-acceptable, worth a look); cash-expense `.cb-label` is a span, so clicking it does not focus the trigger; Review draw() drops an open list.

Model: haiku (verification only, no fixes). Only this task file and WORKLOG were written.
