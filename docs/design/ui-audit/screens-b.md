# UI audit B: Review, Settings, insight cards, check-in, login, tabs

Task 210. Date 2026-12-01. Against `.claude/skills/ui-ux-standards/SKILL.md` (section 10 checklist).
Method: read code only (no signed-in browser). Nothing was rendered, so contrast beyond the token pairs checked below, 320px reflow and 200% zoom are **unverified** and listed under "Not checked". No real data used.

Scope: `web/screens/{review,review-groups,settings*,checkin*,cash-check,fees,heatmap,left-today,letter,regret,sub-watch,usd-view}.js`, `web/login.js`, `web/tabs.js`, `web/tabs.css`, `web/index.html`, plus the shared pieces they use (`ui.js`, `style.css`, `tokens.css`).
Out of scope: Overview, Transactions, Subscriptions and their dialogs (audit A, `screens-a.md`).

## Format
Severity: **P0** blocks use or loses data, or fails a WCAG A criterion. **P1** clear standard failure users will hit. **P2** real gap, workaround exists. **P3** polish.
Columns: ID, checklist item (section 10 group or SKILL section), evidence (`file:line`), severity, suggested fix. Fixes are suggestions only; nothing was changed.

## 0. Shared findings (affect several screens)
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| S1 | Calm: raw errors never shown | `settings-common.js:44` `failToast` puts `e.message` in the toast; `settings-categories.js:180`, `settings-tags.js:128` put `error.message` in the dialog banner ("Couldn't save: {m}") | P1 | Show a fixed plain message plus Retry; log the raw text with `console.error` only |
| S2 | Status messages (SC 4.1.3) | `ui.js:28-34` toast: the element is `hidden` then un-hidden with its text in one step, 4s auto-hide; `index.html:70` | P2 | Keep the `role="status"` node always rendered (not `hidden`), change only its text; keep 6s+ or pause on hover/focus |
| S3 | Status messages / noise | `index.html:64` `<main aria-live="polite">`: the whole screen is a live region, so every re-render (Review redraw, tab change, wizard step) may be read out in full | P2 | Remove `aria-live` from `main`; announce only counts and results in small `role="status"` nodes; move focus to the new heading/card on step change |
| S4 | Keyboard: focus not obscured (SC 2.4.11); bypass blocks (SC 2.4.1) | No `scroll-padding` anywhere (`grep` in `style.css`, `tabs.css`); sticky `.bulk` at `style.css:178`, fixed bottom `.tabs`/`.fab`; no skip link in `index.html` | P2 | `html{scroll-padding-block:72px 140px}`; add a "Skip to content" link before the side nav |
| S5 | Tokens: spacing and type only from scale | 12px is used ~79 times in `style.css` (not in `--space-*`, which is 4/8/16/24/32/48); raw font sizes 10, 18, 20, 22, 24, 28, 32 (`style.css:568,589,635,686`, `.ci .nm/.big/.stat b`); `h3{font-size:16px}` (`style.css:25`); `h2` uses the H3 token (`style.css:24`) | P2 | Add `--space-12` or move to 8/16; add `--text-*` tokens for the hero numbers; point h2/h3 at the section 7 roles |
| S6 | Calm: no gradient (two exceptions) | `style.css:500` `conic-gradient` colour swatch with six hard-coded hex values | P3 | Acceptable as a "custom colour" affordance, but document it as a third exception or use an icon (audit A may own this: colour field) |
| S7 | Dialogs: no dialog on a dialog; error prevention | `dialogs/icon-picker.js:37,124` opens a second `<dialog>` over the category dialog; `ui.js:40-42` backdrop click closes any dialog with no dirty check, so a half-typed category or tag is lost by a stray click | P2 | Make the picker an inline panel inside the dialog, or close-on-backdrop only for read-only dialogs; confirm or keep draft when the form is dirty |
| S8 | Reduced motion | `style.css:188-190` covers `.skel`, `*{scroll-behavior}`; `.slice`, `.sw`, `.chev` covered; `tabs.js:33` `scrollIntoView` is instant (ok) | pass | none |
| S9 | Logical properties | `style.css:177` `.rv details p{text-align:left}` (physical, plus forced `direction:ltr`); `style.css:491` `.cb-panel{left:0;right:0}` is symmetric (ok) | P3 | `text-align:start` on `.rv details p` (the LTR direction for SMS text can stay) |

## 1. Review (`review.js`, `review-groups.js`)
Standards fit: good keyboard support (native checkboxes, buttons, `disclosure()`), inline validation with `aria-invalid`, plain-language errors, plural-aware Arabic strings, loading/empty/error states all present, live preview of rule matches.
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| R1 | NN 3 / finance: destructive or bulk actions confirmed or undoable | `review.js:68-78` `assign()` writes at once; "Select all" then "Assign to selected" (`review.js:150-155,200`) reclassifies every merchant, and "Make a rule" also inserts a permanent rule (`review.js:75`); the toast has no Undo. Design 063/review-groups accepted "no undo" (`docs/design/review-groups/DESIGN.md:45`), but SKILL section 8b says undo over confirm | P1 | Add an Undo action to the toast (restore previous `category_id`, delete the inserted rule), or at minimum confirm bulk assigns of more than N merchants naming the count and category |
| R2 | Status messages; keyboard | `review.js:60-66` after assign the row vanishes and the list redraws; focus is lost to `body` (only checkbox actions pass `keepFocus`); the result is announced only through the toast (S2) | P2 | After `done()`, focus the next card heading or the list heading; keep the success text in an always-present `role="status"` node |
| R3 | Accessible names; headings | `review.js:119` merchant checkbox `aria-label` is the raw merchant id, not the display name; group card uses `h3` (`review.js:164`, `grp-toggle` uses `strong`) with no `h2` above it, so headings go h1 then h3 (SC 1.3.1) | P2 | Label with `merchantName(id)`; use a real `h2` for group titles or demote consistently |
| R4 | Disclosure depth (NN, max 2 levels) | Group card, then member cards, then "Make a rule" panel, then example SMS `<details>`: 4 levels (`review.js:116-127,178-181`); "Make a rule" button sets `aria-expanded` by hand but no `aria-controls` and is not wired through `disclosure()` (`review.js:113-114`); example SMS uses native `<details>` instead | P2 | Use `disclosure()` for the rule toggle; open the rule panel inline beside the Assign button; keep SMS example as the only `<details>` or convert it too |
| R5 | Density | A group lists all members (`review.js:171`); no cap or "Show more" for a long group; the page shows every merchant (no pagination) | P3 | Cap at ~7 with "Show more"; paginate beyond ~50 cards |
| R6 | Finance patterns: amounts | Amounts use `bidi(money())` (good) but the `.stats` line is a flat flex row of three facts (`style.css:174`); money not mono/tabular there (`.amt` class not applied) | P3 | Apply the `.amt` class to totals |
| R7 | Tokens | `.bulk{top:60px}` hard-coded to the top bar height (`style.css:178`) | P3 | Token `--topbar-h` shared with the top bar and S4 scroll-padding |
| R8 | Touch targets | Checkbox input 24px inside a 44px label (`style.css:419-421`) with negative margin `-10px`; neighbours may overlap hit areas | P3 | Verify in browser; replace negative margins with padding |

## 2. Settings host and tabs (`settings.js`, `tabs.js`, `tabs.css`)
Standards fit: `tabs()` is a correct ARIA tabs pattern (roles, `aria-selected`, roving `tabindex`, arrow/Home/End, RTL-aware arrow direction, panel `tabindex=0` and focus ring, deep link via `?tab=`, 48px targets, selected state is not colour-only: weight + underline). Lazy-loads each tab.
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| T1 | Keyboard / WCAG 2.1.1 | `tabs.js:44` Left/Right only; Up/Down not needed. In RTL the arrow mapping flips (good) | pass | none |
| T2 | Error state | `settings.js:33-34` loader import failure (`await LOADERS[id]()` is outside `try`) rejects unhandled: the panel stays empty, no message | P2 | Move the import inside the `try`, show `stateError` with Retry |
| T3 | Status / loading | Tab panels show nothing while a tab module loads and fetches (no `stateLoading` before `mod.render`) (`settings.js:33-34`) | P2 | Call `stateLoading(panel)` before render |
| T4 | Headings; page title | `document.title` is "floosy · Settings" for every tab (`app.js:106`); each panel starts with `h2` (ok) | P3 | Optional: append the tab name to the title |
| T5 | Reflow (SC 1.4.10) | 5 tabs, `overflow-x:auto` on the tablist (`tabs.css:3`): scrolls in its own container (allowed); selected tab scrolled into view (`tabs.js:33`) | pass | Verify at 320px in a browser |
| T6 | Contrast | `.tab` muted `#4F625D` on page `#FBF8F3` = 6.1:1 (computed); selected primary on same is higher | pass | none |
| T7 | Tokens | `tabs.css:2,3,5` use px 16/4/8 and `--r-md`; `gap:4px` ok | pass | none |

## 3. Settings > View (`settings-view.js`)
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| V1 | Labels (SC 1.3.1, 3.3.2) | `setrow` label is a `<span>` with no association (`settings-view.js:43`); the segmented group has its own `aria-label` so the name is exposed, but there is no visible `<label>`/`legend` tie | P3 | Use `<fieldset><legend>` or `aria-labelledby` pointing at the visible label |
| V2 | Feedback; error recovery | Save failure: toast only, button state restored (`settings-view.js:53-57`); good, but plain "Couldn't save" has no retry | P3 | acceptable; add retry via re-click (already possible) |
| V3 | Disabled explained | USD disabled with visible reason and link (`settings-view.js:48,68`) | pass | none |
| V4 | Language/theme change | `setLang` re-renders the whole app; focus is lost to the body (no focus restore after re-render) | P2 | After a language switch, refocus the segmented control that changed |
| V5 | Consistency (NN 4) | Choices are `aria-pressed` toggle buttons (`ui.js:165`), not radios; screen readers announce "toggle button, pressed" rather than "radio 1 of 2" | P3 | Consider `role="radiogroup"` + `role="radio" aria-checked` with arrow keys, or keep and test with a screen reader |

## 4. Settings > Categories and Tags (`settings-categories.js`, `settings-tags.js`, `settings-common.js`)
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| C1 | Raw errors | See S1 | P1 | see S1 |
| C2 | Empty states | Categories list has no empty state (`settings-categories.js:229`: empty `ul` renders nothing); tags has one (`settings-tags.js:167`) but hand-built | P2 | One `stateEmpty` for both with an "Add" action |
| C3 | Error state | `render` errors use `stateError` with Retry (good) (`settings-categories.js:210`, `settings-tags.js:146`); row switch failure toast says "No row changed." raw text (`settings-common.js:53`) | P2 | Plain message, no internal text |
| C4 | Error prevention; user control | Backdrop click closes a dirty dialog (S7); toggling a tag on an existing category runs an in-dialog "past or future?" question (`settings-categories.js:146-162`), good pattern, with Cancel; disabling a category has no confirm but the toast explains what happened and enabling reverts (`settings-common.js:18-19`) | P3 | Add Undo to the disable toast |
| C5 | Dialog structure | Two stacked dialogs (S7); an `ask` panel inside the form changes the form content under focus (focus moved to first button, ok) | P2 | see S7 |
| C6 | Names and labels | `srow` Edit button label is "Edit · Name" (`settings-common.js:60`) - good; switch has `aria-label` "Name: Enabled" (`ui.js:154`) | pass | none |
| C7 | Finance: budget | Budget field accepts `1,200.50` (commas stripped) but not Arabic-Indic digits (`settings-categories.js:87-89`) | P3 | Normalise digits before the regex |
| C8 | Calm: stimulation | Disabled items sort to the bottom, shown with "Disabled" text (`byDisabled`) - good | pass | none |
| C9 | Bidi | EN and AR name inputs carry `dir`/`lang` (good), preview text and merchant-style names use `dir="auto"` only in some places | P3 | `dir="auto"` on the preview `strong` |

## 5. Settings > Rates (`settings-rates.js`)
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| X1 | Error state | `render` has no `try/catch` around `load()` (`settings-rates.js:104`); only the `fx_rates` error is handled, so a failed `load()` leaves the panel blank | P2 | Wrap in `try`; use `stateError` with Retry |
| X2 | Finance: currency and rate source | Table shows rate, source ("Online rate" / "By hand") and estimate chip with the month used (`settings-rates.js:84-93`) - good | pass | none |
| X3 | Table pattern | `.tbl` has a sticky header and `scope` attributes (good); the tbody rows are fine on mobile within `.tbl-wrap` scroll; no card/list layout on narrow screens (SKILL section 8) | P3 | Acceptable (3 short columns); check at 320px |
| X4 | Validation | Inline error, `aria-invalid`, `aria-describedby`, numeric rule with 4 decimals (good); error text "Enter a rate above zero..." is clear | pass | none |
| X5 | Success feedback | Toast says "Saved. {m} now uses {r}" (`settings-rates.js:68`): `r` is the raw typed string, not formatted | P3 | Use `rate()` from `format.js` |

## 6. Settings > Features (`settings-features.js`)
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| F1 | Feedback | Switch gets `aria-busy` and is disabled during save; error row with Retry (`settings-features.js:37-43`) - good | pass | none |
| F2 | Bilingual helper text | Every feature shows its description in both languages (`settings-features.js:53`): the second line is the other language in muted text | P3 | Noise; show the active language only (the dual line looks like a leftover) |
| F3 | Calm / honesty | Disabled-state text is "Off/On" next to a switch whose own label says Enabled/Disabled (`ui.js:154`) | P3 | Use one pair of words ("On"/"Off") across switch label, toast and error |
| F4 | Disabled explained | "Features are not available yet" notice with `role="status"` (`settings-features.js:24`) | pass | none |

## 7. Insight cards (cash-check, fees, heatmap, left-today, letter, regret, usd-view) and sub-watch
Shared fit: each is a `section` with `aria-labelledby` and an `h2`, uses `bidi()`/`ctx.M()` for amounts, mostly bilingual and flag-gated; bars are `aria-hidden` with text alongside; heatmap uses glyph marks (not colour alone) and offers a table alternative.
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| I1 | Loading state | Only `fees.js:26` and `sub-watch.js:50` show a skeleton. `letter.js:31` shows plain "Loading". `cash-check`, `regret`, `usd-view` render nothing until their query returns (the card appears late, layout jumps) | P2 | Render the card shell at once and `stateLoading` inside (as `fees.js` does) |
| I2 | Error state | `usd-view.js:24` error is a bare `<p>` with no `role="alert"` and no retry; `cash-check.js:48`, `regret.js:24` use `errorBanner` but no retry; only `fees.js` (stateError) and `letter.js` (action button) offer Retry. Messages are plain (good) | P1 | One card error with Retry everywhere (same helper) |
| I3 | Finance: currency and locale | `heatmap.js:29` formats `EGP ${n.toLocaleString('en-US')}`: ignores the default currency (USD view) and the active locale, text only in aria-labels and the table. `heatmap.js:59` same for the legend | P2 | Use `money()` and the user's currency |
| I4 | Finance: what is included | `usd-view.js` shows rate per month and "estimate" chips, but only for 4 months with no note of the window; `fees.js` says "Included in Spent" (good), "not tied to month picker" is stated in cash-check and fees (good) | P3 | Add the same "not tied to the month picker" line to `usd-view` |
| I5 | Calm tone | "Regret spending" title and "Not worth it" framing (`regret.js:10`); check-in "streak" with sparkle icon (`checkin.js:67`, `style.css:679-680`) and heatmap "No-spend streak" are gamified and nudge guilt; SKILL section 5 calm tone, section 9 playful risk | P2 | Rename to neutral wording ("Marked not worth it"); drop the streak chip or show it as a plain count without an icon; same for heatmap streaks |
| I6 | Over-budget wording | `left-today.js:30` "You are over your monthly budgets. Nothing is left to spend." in an error-coloured notice (`notice err`) - states a fact, but red + warn icon for normal spending is against "reserve error for problems" | P3 | `notice warn` or a neutral note |
| I7 | Charts and bars | `.bar`, `.meter`, `.trk`, `.dots` are four different progress-bar styles (`style.css:138,590,327,703,652`); `left-today` meter has `role="img"` plus label (good); `regret` and `fees` bars `aria-hidden` and the amounts sit next to them (good) | P2 | One shared `meter()` component (see duplicated UI D3) |
| I8 | Touch targets | Heatmap day cells: min-height 44, width about 38px at 320px (7 columns in a card, `style.css:617-619`) - above 24px (SC 2.5.8), below the 44px house rule; 31 buttons in the tab order, none roving | P3 | Accept at 320px or use a roving tabindex grid; arrow-key navigation |
| I9 | Actions with silent failure | `letter.js:48` clipboard failure is swallowed (`catch { return; }`), "Copied" only changes the button text (no live region) | P2 | Show a fallback ("Select and copy the phrase") on failure; announce "Copied" via `role="status"` |
| I10 | Empty states | Heatmap, usd-view, fees use a plain `<p>` or none; cash-check uses a custom `.cc-empty`; regret `.chart-empty`; only sub-watch uses `stateEmpty`. Copy is useful (what to do next) in cash-check, fees, regret | P2 | One empty component with optional action (D2) |
| I11 | Left today: link as button | `left-today.js:27` link styled as a button to Settings, ok; text pieces split with control characters (`left-today.js:29,32`), fragile for RTL word order | P3 | Use the shared `fill()` (D5) |
| I12 | Sub-watch dismiss | Dismiss is session-only by design (`sub-watch.js:36`), moves focus after dismiss, toast confirms, no undo, label includes merchant name (good) | P3 | Offer Undo in the toast |
| I13 | Mixed-direction text | Letter body sets `lang` and `dir` from the stored language (good, `letter.js:40`); line length capped at 68ch (good, `style.css:716`) | pass | none |
| I14 | Contrast (computed) | `--color-text-muted` on background 6.1:1; `--color-accent-text` `#8A5A0B` on white 5.9:1; card border `#E4DED3` on `#FBF8F3` is 1.26:1 (decorative card edge, passes only because content does not depend on it; SC 1.4.11 applies to input and control borders, which use `--input-border`) | pass / note | Cards read as flat; if borders are meant to define regions, darken a step |

## 8. Weekly check-in (`checkin.js`, `checkin-prompt.js`, `checkin-calc.js`)
Fit: one card per transaction, answers save at once with inline Back (which restores DB state: a real undo), progress is text plus a progressbar role, cards are `tabindex=-1` and focused on step change, errors are inline banners with plain text, "Skip" and "Not now" exist, flag-off redirect.
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| K1 | Colour not alone | Progress dots show done/changed/skipped/current only by fill colour or outline (`style.css:654-659`); the text "3 of 12" and the `aria-valuenow` carry the count, but the per-card state is colour only | P2 | Add a pattern or a title; or drop the dots and keep the text |
| K2 | Disabled explained | Back is `disabled` on the first card with no reason (`checkin.js:148`) | P3 | Hide it on card 1 |
| K3 | Gamified tone | Streak chip, sparkle icon, "Streak is kept" copy (`checkin.js:67,21`) | P2 | See I5 |
| K4 | Error / data loss | Resume state is in `localStorage` per week (`checkin.js:44-46`); in private mode saves silently fail (documented); network failure on a card shows an inline banner without a Retry button (`checkin.js:106`) | P2 | Add Retry to the in-card banner (`errorBanner` already supports `action`) |
| K5 | Page structure | Each card is `article` with `h2` under the page `h1`; the summary view reuses `h2` (good); the intro has an `h2` with a date range as the title (`checkin.js:153`) | P3 | Make the intro title the descriptive phrase, date as subtitle |
| K6 | Keyboard | Combobox, tag toggles and rating buttons are shared components (good); after "Change" the panel opens but focus stays on the button (`checkin.js:118`, no move) | P3 | Focus the first control in the panel |
| K7 | Reduce stimulation | `checkin-prompt` is a prompt on Overview that appears every week; no dismiss other than "Not now" per visit | P3 | Fine; confirm it clears after completion |

## 9. Login (`login.js`)
Fit: passwordless emailed link passes SC 3.3.8; visible label, help text, inline error tied by `aria-describedby`, email autocomplete and `inputmode`, `dir="ltr"` on the field, enumeration-safe messages, language/theme tools on the screen, bilingual.
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| L1 | Status messages | Result card has `role="status"` but is inserted with its text already inside (`login.js:34`); some readers will not announce it. The form's inline error span has no `role="alert"` (`login.js:40`), unlike `field()` | P2 | Insert an empty live region first, then fill it; use `role="alert"` on the error; or reuse `field()` |
| L2 | Feedback while sending | The submit button is disabled with no text change or spinner (`login.js:49`); user may think nothing happened | P2 | Change the label to "Sending..." and keep `aria-busy` |
| L3 | Focus | No focus on the email field when the screen opens, and focus is not moved to the result card after sending (the old form is replaced, so focus goes to the body) | P2 | Autofocus the field; move focus to the result heading on step change |
| L4 | Resend | "Send again" disables itself and the screen re-renders; no cooldown text, the rate-limit failure message tells the user to wait (good) | P3 | Show a short cooldown note |
| L5 | Document title | `login.js:59` sets the title (good); `lang`/`dir` follow the app setting (not verified here) | pass | none |
| L6 | Contrast | Standard `.btn-primary` (white on `#0B5D4F`) well above 4.5:1; input border via `--input-border` | pass | none |
| L7 | Duplicated UI | Hand-built field and error instead of `field()` (see D6) | P2 | Reuse `field()` |

## 10. Shell bits seen from these screens (`index.html`)
| ID | Checklist item | Evidence | Sev | Fix |
|---|---|---|---|---|
| H1 | Landmarks (SC 1.3.1) | `main`, `nav` (with `aria-label`) and `aside.side` present; `<html lang dir>` set in markup (updated by app code); one `h1` per screen | pass | none |
| H2 | Skip link | none | P2 | S4 |
| H3 | CSP and external resources | strict `default-src 'self'`; fonts self-hosted | pass | none |

## Duplicated UI (component-rule violations: CLAUDE.md "one component per UI element")
| ID | What is duplicated | Evidence | Existing/needed component |
|---|---|---|---|
| D1 | Insight card shell (`section.card.insight` + `aria-labelledby` + `h2` + optional `tabindex=-1`) rebuilt in each card | `cash-check.js:45`, `fees.js:46`, `heatmap.js:23`, `left-today.js:24`, `letter.js:26`, `regret.js:22`, `usd-view.js:22`, `sub-watch.js:46` | One `insightCard({ id, title, kids, full })` in `ui.js` |
| D2 | Empty state: `stateEmpty` exists, but not used by | `cash-check.js:54` `.cc-empty`, `regret.js:26` `.chart-empty`, `settings-tags.js:167` `.empty`, `login.js:35` `.empty`, `checkin.js:194` `.card.empty`, `fees.js:30`, `heatmap.js:25`, `usd-view.js:25` plain `<p>` | `stateEmpty` extended with a `compact` option (no card) and `action` |
| D3 | Progress bar / meter in four forms | `.bar` (`cash-check`, `fees`), `.meter` (`left-today`), `.trk` twice (`style.css:327,703`; `regret`), `.dots` (`checkin`); `.bar.over/.none` variants | One `meter({ value, max, label, tone })` |
| D4 | Error display for a card/section: `errorBanner`, `stateError`, bare `<p>` | `usd-view.js:24`, `cash-check.js:48`, `regret.js:24`, `fees.js:28`, `letter.js:34`, `sub-watch.js:57` (stateError with `body: ' '` hack) | `stateError` with the same Retry in all cards; drop the `body:' '` workaround |
| D5 | Text with embedded nodes ("{amount} of {total}"): `fill()` | `cash-check.js:38`, `sub-watch.js:34` (two copies), `left-today.js:29,32` (control-character split), `login.js:31` (`split('{e}')`) | One `fill(str, vars)` in `i18n.js`, also `tr` with English fallback (`cash-check` uses `T[lang()][k] ?? T.en[k]`, others `t()`) |
| D6 | Labelled field with inline error | `login.js:39-51` (hand-built) vs `ui.js:65 field()` | `field()` |
| D7 | Dialog footer (Cancel + Save) and "Cancel"/"Save" strings | `settings-categories.js:198`, `settings-tags.js:133`, `settings-rates.js:72`; strings in `settings-common.js:10-12` and `settings-rates.js:27-28` | `dialogShell` gets a `footer: { cancel, submit }` option and shared strings |
| D8 | EN/AR name field pair + live preview row | `settings-categories.js:107-118`, `settings-tags.js:81-87` | `bilingualNameFields()` helper |
| D9 | Tag toggle pills | `ui.js:194 tagToggles` (`.tgl`) vs hand-built `.tgb` buttons in `settings-categories.js:137-142` | `tagToggles` with an `iconToggle` option |
| D10 | Two settings list-row patterns | `.setrow` (`settings-view/features`) vs `.srow` (`settings-common.js:58` for categories and tags); two CSS blocks (`style.css:352-361`) | One `settingRow` |
| D11 | Chip builders | `sub-watch.js:37` local `chip(cls, icon, text)`; direct `h('span',{class:'chip gold'...})` in `fees.js:40,47`, `letter.js:41`, `usd-view.js:32,34`, `checkin.js:133,154`; `.chip.info` defined twice in CSS (`style.css:108` and `696`) | Extend `ui.chip` with a generic `chip(variant, text, icon)` |
| D12 | Amount helpers | `egp = v => bidi(money(v,'EGP',lang()))` re-declared in `cash-check`, `fees`, `checkin`, `regret` (via `ctx.M`), `heatmap` with different formatting (I3) | One `egpNode` in `ui.js`/`format.js` |
| D13 | Disclosure | `disclosure()` (`review` groups) vs native `<details>` (`review` SMS) vs hand-wired `aria-expanded` (`review.js:113`, `checkin.js:118`) | `disclosure()` only |
| D14 | `cairoDay` formatter re-declared | `cash-check.js:39`, `heatmap.js:17`, `left-today.js:15`, `checkin-calc.js` (exported, used by prompt) | One in `format.js` (it already has `cairoToday`, `cairoMonth`) |
| D15 | Page header `div.page-h > h1` | `review.js:35`, `settings.js:27`, `checkin.js:49` | `pageHeader(title, actions)` (low value; only if screens grow) |

## Not checked (needs a browser or a signed-in session)
- Real contrast of tinted chips (`.chip.ok/warn/err/info`) in light and dark, and Arabic.
- 320px reflow and 200% zoom for every screen above.
- Focus order after dialog open/close and after list redraws (Review).
- Screen reader output (toast, tabs, segmented controls, heatmap grid).
- Whether any text in Arabic is clipped for the longest strings.

## Counts
P0: 0. P1: 4 (S1 and its repeat C1: raw errors; R1: no undo on bulk assign; I2: card errors without retry). P2: 29. P3: 27. Counted from the severity column; "pass" rows are not counted.
Top fixes by value: R1 undo, S1 plain errors, D1/D2/D4 shared card shell/empty/error, S2/S3 live regions, I5 calm wording, S7 nested dialog and backdrop data loss, S4 scroll-padding and skip link.
