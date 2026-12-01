# UI audit: merged and prioritised (task 211)

Date: 2026-12-01. Merges `screens-a.md` (task 209, IDs X-, O-, T-, S-, D-, DU-) and `screens-b.md` (task 210, IDs S1.., R, T1.., V, C, X1.., F, I, K, L, H, D1..). Standard: `.claude/skills/ui-ux-standards/SKILL.md`. Method of both inputs: code reading only, nothing rendered, so every layout claim is unverified (see "Needs a browser").
Severity: P0 blocks use or loses data. P1 fails WCAG 2.2 AA or a trust rule. P2 real gap with a workaround. P3 polish or documented exception.
ID prefix note: B-IDs are written `B:S1`, `B:T2` etc. when they collide with A-IDs (`S-1` is Subscriptions in A, `S1` is shared in B).

Totals after dedupe: P0 0, P1 6, P2 about 38, P3 about 40. Passes are not listed (both inputs record what already works: contrast, 44px targets, native dialog Esc/focus, chart text alternatives, tabs ARIA, reduced motion).

## Top 10 to fix

Ranked by user harm times reach, then by cost. "Level" = where the fix lives (see Build split).

| # | Issue | Merged from | Sev | Level | Why first |
|---|---|---|---|---|---|
| 1 | `<main aria-live="polite">` makes the whole page a live region | A:X-1, B:S3 | P1 | shell (index.html) | One attribute, every screen, every route/month/step change is read out in full |
| 2 | Raw `error.message` shown to users (dialogs, toasts, banners) | A:D-1, B:S1/C1/C3 | P1 | shared (error helper + dialogs) | Trust rule and NN 9; friendly strings already exist, just stop preferring the raw one |
| 3 | Backdrop click closes any dialog and discards typed input; also nested icon-picker dialog | A:D-2, B:S7/C4/C5 | P2 (data loss) | shared (`ui.js` dialog) | Only data-loss path found; fix in one place covers all dialogs |
| 4 | Amounts not mono/tabular/end-aligned; money formatter copied 5+ times | A:X-2, DU-7, B:R6/D12/I3 | P1 | shared (`ui.js` money node + `.amt`) | Finance core; one helper fixes every screen and table twin |
| 5 | Transaction row `aria-label` replaces content, hides amount, category, account | A:T-1 | P1 | screen (transactions) | Screen reader users cannot read the main list |
| 6 | Bulk "Assign to selected" / "Make a rule" has no undo or confirm | B:R1 (+ B:C4, I12 toast undo) | P1 | shared (toast action) + screen (review) | Silent mass reclassification plus permanent rule |
| 7 | Card errors without retry, blank panels on load failure, no loading state | B:I2, T2, T3, X1, I1; A:X-6/X-7 | P1 | shared (`stateError`/`stateLoading` options) + screens | Dead-end states on 6+ screens; one helper with Retry and a shaped skeleton |
| 8 | Focus lost or obscured: no `scroll-padding`, no skip link, focus falls to body after Save/redraw/lang switch/login | A:X-5, D-3; B:S4/H2/R2/V4/L3 | P2 | token/shell + shared dialog | WCAG 2.4.11, 2.4.3, 2.4.1 in one block of work |
| 9 | Toast and result messages not announced (hidden then shown with text) | A:D-9; B:S2/L1/I9 | P2 | shared (`toast`) + login | One always-present `role=status` node fixes all |
| 10 | Duplicated components: notice, chip, card, empty, meter, field, table, insight shell, disclosure | A:DU-1..9; B:D1..D15, L7 | P2 | shared (`ui.js`) | CLAUDE.md first rule; precondition for the calm redesign (212) and cheapest way to apply 1 to 9 everywhere |

## Cross-screen themes (stated once)

- **Spacing and type tokens.** 12px spacing used about 79 times and not in `--space-*` (4/8/16/24/32/48); raw font sizes 10, 18, 20, 22, 24, 28, 32 and 700/500 weights; `h2` wired to H3 tokens, `h3` at 16px. (A:X-3, X-4; B:S5.) Decide in 212: add `--space-12` or map to 8/16; add `--text-hero`/`--text-kpi`; fix h2/h3 mapping; add `--topbar-h`, `--tabbar-h` (also feed scroll-padding, `.bulk{top:60px}`, B:R7).
- **Colour.** All text/UI contrast passes (computed, both themes). Notes: `.chip.ok` text on tint is 4.47:1 in light (just under 4.5); card borders 1.26 to 1.34:1 so cards read flat; `conic-gradient` swatch and the green hero fill are the calm-rule exceptions to document or drop (A:O-1, B:S6, B:I14); error red used for non-errors (B:I6, A:O-5 is ok). Checkin dots are colour-only (B:K1).
- **States.** Skeleton is the same grey rows everywhere; failed refresh drops last good data; no offline wording; no "updated/last synced" cue; full re-render on every `floosy:data-changed` flashes skeleton and resets scroll; empty states in 8 hand-built forms; chart/insight errors swallowed silently. (A:X-6..X-9, O-16, S-2; B:I1, I2, I10, D2, D4.)
- **RTL and bidi.** Mostly logical properties and `html dir` switching; gaps: literal "→" text arrows (A:S-5), `.rv details p{text-align:left}` (B:S9), `.cb-panel` physical `left/right` (A:D-10), `dir="auto"` missing on free-text fields and preview (A:T-2, D-7; B:C9), Arabic-Indic digits rejected in budget (B:C7), control-character string splits (B:I11/D5), `heatmap` hard-coded `en-US` EGP (B:I3). Chart RTL decisions exist only in 014 prose (A:O-11).
- **Accessibility.** Live regions (1, 9 above), names/labels (A:T-1, T-2; B:R3, V1), headings jumping h1 to h3 (A:X-11; B:R3), router error card without h1 (A:X-10), toggle semantics (A:O-9 `aria-pressed` plus changing label; B:V5), disclosure depth and hand-wired `aria-expanded` (B:R4/D13), dialog roles (A:D-4), `role=alert` missing on inline errors (B:L1).
- **Calm and trust.** Overview shows 10 to 18 groups (A:O-2); Subscriptions repeats one row in up to 4 cards and renders empty cards (A:S-1, S-2); Transactions rows carry up to 8 chips (A:T-4); no tap-through from totals to transactions (A:O-3); gamified streak/sparkle and "Regret" wording (B:I5/K3). Filters not in URL (A:T-3).
- **Mobile.** Sheet uses `vh`, dead `.sheet-grab` CSS (A:D-8); two Add buttons under 900px (A:T-7); heatmap cells 38px wide (B:I8); checkbox negative-margin hit areas (B:R8); 320px reflow of rate/USD chips (A:X-12).

## Build split

| Level | Items | Notes for the build tasks |
|---|---|---|
| **Token / base CSS / shell** (task 213) | Spacing and type tokens, weights, `--topbar-h`, scroll-padding, remove `main aria-live`, skip link, `dvh`, delete dead CSS (`.sheet-grab`, `.cat`, `.bar`, `.sub`, `.tgpick/.tgb/.tagbox/.inhlist` after D9), duplicate `.chip.info`, two settings-row blocks, `text-align:start` | Items 1, 8 (part). Mechanical, safe, no screen edits |
| **Shared component** (task 214) | `moneyNode`+`.amt`+`dataTable` end-align; `notice`; `chip` generic; `card`; `insightCard`; `meter`; `stateEmpty`(compact, action); `stateError`(retry, no-body, offline, stale); `stateLoading`(shape); toast (always-present status, longer, Undo action); dialog (dirty-aware backdrop, focus fallback, `alertdialog`, footer option); `fill()`; `field()`; `disclosure()` only; `combobox` owns `.field`; `cairoDay` to `format.js` | Items 2, 3, 4, 6 (toast), 7, 9, 10. One place each, then screens adopt |
| **Screen** (215 to 220) | Overview: density, drill-down links, `h2` notices, view-as-table label, readout live region. Transactions: row label, visible search label, filter chips and URL state, row density, header Add button, "Show" split. Subscriptions: one list plus filter, hide empty sections, Save wording and toast, "→", raw descriptor size, approx EGP line. Review: undo, focus after assign, checkbox name, headings, rule toggle, group cap. Settings: tab loader try/catch and loading, rates try/catch and `toast` format, categories empty state and icon picker inline, features text, view focus restore. Insight cards: loading shell, error retry, calm wording, heatmap money. Check-in: dot pattern, Back hidden, Retry. Login: field(), autofocus, sending label, focus to result | Item 5 (T-1) is screen-only |

## P0

None found in code. The Overview/Transactions combobox crash is fixed locally and awaiting deploy.

## P1

| ID | Issue | Screens | Standard | Fix | Shared component |
|---|---|---|---|---|---|
| A:X-1 = B:S3 | `main aria-live` wraps the page | all | SC 4.1.3, 1.3.1 | Remove attribute; keep focus move to `main` | none (index.html) |
| A:X-2 | Amounts proportional, not tabular; table `td` start-aligned | Overview, Transactions, Subscriptions, tables | Finance patterns (mono, tabular, end) | Helper adds `class="amt"`, `.end` on numeric `td` | money node (`ui.js` `bidi`), dataTable |
| A:T-1 | Row `aria-label` hides amount, category, account | Transactions | SC 4.1.2, 1.3.1 | Build label with signed amount, category, account, or drop `aria-label` | none (screen) |
| A:D-1 = B:S1 = B:C1 | Raw `error.message` in dialogs, toasts, banners | confirm-delete, merchant-edit, transaction-detail, categories, tags, settings-common | NN 9, calm rule | Always show translated string; `console.error` raw | dialog/`failToast`/`errorBanner` |
| B:R1 | Bulk assign and rule creation: no undo, no confirm | Review | NN 3, skill 8b | Toast Undo (restore category, delete rule) or confirm over N | toast action |
| B:I2 (+ A:X-7) | Card errors: bare `<p>`, no retry, no `role=alert` | usd-view, cash-check, regret, letter | NN 9, SC 3.3.1 | One card error with Retry | `stateError` |

Six distinct P1 issues after merging overlaps.

## P2

| ID | Issue | Screens | Standard | Fix | Shared component |
|---|---|---|---|---|---|
| A:D-2 = B:S7 | Backdrop click discards typed text; icon-picker is a dialog over a dialog | all dialogs, categories, tags | Skill 8b, no stacked dialogs | Close on backdrop only if untouched; picker inline | dialog |
| A:D-3 = B:R2 | Focus lost to body after Save/redraw (opener gone) | dialogs, Review | SC 2.4.3 | Fall back to `main`/heading or next card | dialog |
| A:X-5 = B:S4 = B:H2 | No `scroll-padding`, no skip link | all | SC 2.4.11, 2.4.1 | `html{scroll-padding-block}` from tokens; skip link | token, shell |
| A:D-9 = B:S2 | Toast hidden-then-shown, 4s, no pause | all | SC 4.1.3, 2.2.1 | Always-present `role=status`; 6s+, pause on hover | toast |
| A:X-3 = B:S5 | Off-scale spacing and type sizes | all | Tokens | See themes | tokens |
| A:X-6 = B:I1 = B:T3 | Same grey skeleton; cards appear late; tabs show nothing while loading | all, Settings, insight cards | NN 1, skill 5 | Shaped skeleton option; render card shell at once | `stateLoading` |
| A:X-7 | Refresh failure drops last data; no offline wording | Overview, Transactions | NN 9 | Error above stale content, "Updated <time>" | `stateError` |
| A:X-8 | No last-synced cue | Overview, Transactions, Subscriptions | NN 1 | One "Updated <time>" line (planner: source) | page header |
| A:X-9 | Full re-render on `floosy:data-changed` | all | NN 1 | Partial refresh; keep scroll | router |
| A:X-12 | 320px chip overflow (unverified) | Transactions | SC 1.4.10 | Allow chip wrap, rate chip to 2nd line | chip |
| A:O-2 | 10 to 18 groups on Overview | Overview | Skill 6/8 | Hero + net + pace; rest behind disclosure; cap insights at 2 | screen |
| A:O-3 | Totals not tap-through to transactions | Overview | Trust (audit path) | Link hero and `kv` rows to filtered `#transactions` | screen |
| A:O-9 | "View as table" button flips `aria-pressed` and label | Overview charts | SC 4.1.2 | Drop `aria-pressed` | chart switch (DU-6) |
| A:T-2 | Search has placeholder only; no `dir="auto"` | Transactions | SC 3.3.2, 1.3.1 | Visible label, `dir=auto` | field/search |
| A:T-3 | Active filters invisible; no Clear all; state not in hash | Transactions | NN 6, 3 | Chip row, URL state | chip |
| A:T-4 | Up to 8 chips per row | Transactions | Skill 8 density | Keep merchant, category, amount; rest in dialog | chip |
| A:S-1 | Same subscription in up to 4 cards | Subscriptions | Skill 6/8 | One list with segmented filter; alerts strip | card |
| A:S-2 | Empty sections render as cards | Subscriptions | Calm | Hide or merge into one line | card |
| A:S-10 | Edit button "Save name"/"Renamed" even when only domain changed | Subscriptions, merchant-edit | NN 2 | "Save"; toast per change | dialog |
| A:D-6 | Footer holds Delete, Edit, Cancel, Save at equal weight | transaction-detail | One primary action | Save only filled; Edit/Delete in "more" row | dialog footer |
| B:R3 | Merchant checkbox named by raw id; headings h1 to h3 | Review | SC 4.1.2, 1.3.1 | `merchantName(id)`, real `h2` | none |
| B:R4 | Disclosure 4 levels deep; hand-wired `aria-expanded` | Review | NN, `aria-controls` | `disclosure()`; inline rule panel | disclosure |
| B:T2 | Tab loader import outside `try`: blank panel | Settings | NN 9 | Move inside try, `stateError` Retry | `stateError` |
| B:V4 | Language switch re-render loses focus | Settings View | SC 2.4.3 | Refocus the changed control | none |
| B:C2 | Categories has no empty state; tags hand-built | Settings | NN 9 | `stateEmpty` with Add | `stateEmpty` |
| B:C3 | "No row changed." internal text in toast | Settings | Calm | Plain message | toast |
| B:X1 | `settings-rates` `load()` unguarded | Rates | NN 9 | try, `stateError` | `stateError` |
| B:I3 | Heatmap ignores currency and locale (`EGP`, `en-US`) | Heatmap | Finance patterns | `money()` with user currency | money node |
| B:I5 = B:K3 | Gamified streak, sparkle, "Regret"/"Not worth it" | Check-in, heatmap, regret | Calm tone, skill 5/9 | Neutral wording, plain count | none |
| B:I7 | Four progress-bar styles | Insight cards, check-in | Reuse | One `meter()` | meter |
| B:I9 | Clipboard failure swallowed; "Copied" not announced | Letter | NN 9, SC 4.1.3 | Fallback text; `role=status` | toast |
| B:I10 = B:D2 | 8 empty-state variants | many | Reuse | `stateEmpty` compact/action | `stateEmpty` |
| B:K1 | Check-in dots colour only | Check-in | SC 1.4.1 | Pattern/title or drop dots | meter |
| B:K4 | In-card save error has no Retry | Check-in | NN 9 | `errorBanner` `action` | notice |
| B:L1 | Login result not announced; error span lacks `role=alert` | Login | SC 4.1.3 | Empty live region then fill; reuse `field()` | field |
| B:L2 | Submit shows no sending state | Login | NN 1 | "Sending..." and `aria-busy` | button |
| B:L3 | No autofocus or focus move after send | Login | SC 2.4.3 | Autofocus; focus result heading | none |
| A:DU-1..5, DU-7, B:D1..D14 | Duplicated components | many | CLAUDE.md first rule | See Duplicates table | `ui.js` |

## P3

| ID | Issue | Screens | Fix | Level |
|---|---|---|---|---|
| A:X-4 | Weights 700/500 | style.css | Use 400/600 | token |
| A:X-10 | Router error card has no h1 | all | Router adds title first | shell |
| A:X-11 | Overview notices use h3 before h2 | Overview | h2 | screen |
| A:O-1 = B:S6 | Saturated hero fill; conic-gradient swatch | Overview, categories | Decide in 212; document exceptions | design |
| A:O-5 | Negative KPI red | Overview | Keep, neutral copy | none |
| A:O-7 | Donut up to 7 slices | Overview | 5 + Other | screen |
| A:O-12 | Chart readout live on pointermove | Overview | Update live region on keyboard focus only | screen |
| A:O-16 | Insight/chart failures swallowed | Overview | Small "could not load" row | shared |
| A:T-7 | Two Add buttons under 900px | Transactions | Hide header one | screen |
| A:T-9 | "Show" filter mixes kind, currency, flags, source | Transactions | Split filter | screen |
| A:S-3 | USD sub has no EGP equivalent | Subscriptions | "approx. EGP" line | screen |
| A:S-5 | Literal "→" does not mirror | Subscriptions, sub-watch | `ico('chev','flip')` | shared |
| A:S-7 | Bank descriptor at 12px | Subscriptions | 14px role | screen |
| A:S-8 | Status strings as logic keys | Subscriptions | Status codes from view (planner, not UI) | none |
| A:S-9 | `stateError(..., {body:' '})` hack | Subscriptions, sub-watch | No-body option | `stateError` |
| A:D-4 | Delete confirm is a plain dialog | confirm-delete | `role=alertdialog` | dialog |
| A:D-5 = B:C4 = B:I12 | Undo over confirm / disable / dismiss | several | Toast Undo | toast |
| A:D-7 = B:C9 | `dir="auto"` missing on free text, preview | dialogs, categories | Add | field |
| A:D-8 | `vh` sheet; dead `.sheet-grab` | dialogs | `dvh`, delete | token |
| A:D-10 | `.cb-panel` physical left/right | combobox | Verify in `ar` | combobox |
| B:S9 | `.rv details p{text-align:left}` | Review | `start` | token |
| B:R5 | No cap on long groups, no pagination | Review | Cap ~7, paginate ~50 | screen |
| B:R6 | Review stats not `.amt` | Review | Money node | shared |
| B:R7 = A:X-5 | `.bulk{top:60px}` hard-coded | Review | `--topbar-h` | token |
| B:R8 | Checkbox negative-margin hit areas | Review | Padding | token |
| B:T4 | Same document title for all tabs | Settings | Append tab name | screen |
| B:V1, V5 | Segmented control: span label; toggle vs radio semantics | View | `fieldset/legend`; test radiogroup | shared (`segmented`) |
| B:V2 | No retry on save failure | View | Re-click works | none |
| B:C7 | Arabic-Indic digits rejected in budget | Categories | Normalise | screen |
| B:X3 | Rates table 320px | Rates | Check | none |
| B:X5 | Toast shows raw typed rate | Rates | `rate()` | screen |
| B:F2 | Both-language feature text shown | Features | Active language only | screen |
| B:F3 | On/Off vs Enabled/Disabled | Features, switch | One pair of words | shared (`switch`) |
| B:I4 | usd-view window not stated | usd-view | Add note | screen |
| B:I6 | Over-budget in `notice err` | left-today | `notice warn` | screen |
| B:I8 | Heatmap cells 38px wide, 31 tab stops | Heatmap | Roving tabindex or accept | screen |
| B:I11 | Control-character string splits | left-today | `fill()` | shared |
| B:K2, K6 | Back disabled on card 1 with no reason; focus not moved to opened panel | Check-in | Hide; focus first control | screen |
| B:K5 | Intro `h2` is a date range | Check-in | Descriptive title | screen |
| B:K7 | Weekly prompt only dismissable per visit | Overview | Confirm clears after completion | screen |
| B:L4 | No resend cooldown text | Login | Add note | screen |
| B:X-12/D-10 CSS | Legacy CSS, `.chip.info` defined twice, `.ok` chip 4.47:1 | style.css | Delete; darken ok text one step | token |
| B:I14 | Card border 1.26:1, flat cards | all | Darken a step if regions matter (212) | token |
| B:D15 | `pageHeader` helper | 3 screens | Skip (low value) | none |

## Duplicated UI (one component per element)

| Pattern | Copies (examples) | Target in `ui.js` (or `format.js`/`i18n.js`) | Merged IDs |
|---|---|---|---|
| Notice/banner | `overview.js:43`, `errorBanner`, `stateError`, `transaction-detail.js:117`, `manual-transaction.js`, cash-check, fees, left-today, letter, checkin, settings-features, settings-tags | `notice({kind,icon,title,body,actions,role})`; `errorBanner`/`stateError` call it | A:DU-1, B:D4 |
| Chip | raw `h('span',{class:'chip'})` in overview, subscriptions, sub-watch (local `chip`), fees, letter, usd-view, checkin | generic `chip(kind, icon, text)` | A:DU-2, B:D11 |
| Card with heading/sub | chart `card` x2, `sub-watch`, `section()`, inline `section.card`, 8 insight shells | `card({id,title,sub,action}, ...)` plus `insightCard` | A:DU-3, B:D1 |
| Empty state | chart empties, `.cc-empty`, `.chart-empty`, `.empty`, plain `<p>` | `stateEmpty` with `compact`, `action` | A:DU-4, B:D2 |
| Data table | trend `table()`, heatmap, detail dialog, rates | `dataTable({caption,heads,rows,numericCols})` | A:DU-5 |
| Chart/table switch | `switchable` x2, heatmap own | one control (fix A:O-9) | A:DU-6 |
| Money wrapper | `amt`, `M`, `egp` re-declared in 8+ files | `moneyNode(amount,currency,opts)` with `.amt` | A:DU-7, B:D12 |
| Select wrapper | `select()` in transactions, Review, Settings | `combobox` owns `.field` | A:DU-8 |
| Key/value rows | `kv`, `.dl`, `.setrow`, `.srow` | one list/setting row | A:DU-9, B:D10 |
| Meter/progress | `.bar`, `.meter`, `.trk` x2, `.dots` | `meter({value,max,label,tone})` | B:D3 |
| Labelled field | `login.js` hand-built | `field()` | B:D6, L7 |
| Dialog footer and strings | categories, tags, rates | `dialogShell` footer option | B:D7 |
| EN/AR name fields | categories, tags | `bilingualNameFields()` | B:D8 |
| Tag toggles | `.tgb` vs `tagToggles` | `tagToggles` option | B:D9, A:DU-10 |
| Disclosure | `disclosure()`, native `<details>`, hand-wired | `disclosure()` | B:D13 |
| `fill()` / `tr` | cash-check, sub-watch x2, left-today, login | one in `i18n.js` | B:D5 |
| `cairoDay` | 4 files | `format.js` | B:D14 |
| Dead CSS | `.cat .bar .sub .sheet-grab .tgpick/.tgb/.tagbox/.inhlist` | delete | A:DU-10 |

## Needs a browser (unverified, both inputs combined)

- Render at 320, 375 and 1280px, both languages: rate/USD chip clipping, header wrap, rates table, heatmap cells, tabs scroll.
- 200% zoom and Arabic longest strings (clipping).
- Real contrast of tinted chips `.ok/.warn/.err/.info` in light, dark and Arabic (`.chip.ok` 4.47:1 computed).
- RTL placement of the combobox panel (`left/right`) and chart axes.
- Focus order and focus return after dialog open/close/Save, Review redraw, language switch, login send.
- Screen reader output: toast, `main aria-live`, tabs, segmented controls, heatmap grid, "View as chart, pressed", transaction row name.
- iOS keyboard with bottom sheet (`vh` vs `dvh`); sticky bar and FAB covering focused rows.
- Whether the Overview/Transactions combobox fix, once deployed, changes any finding above (nothing was rendered).
