# 320 — Design: "Looks like <app>?" suggestions on Review (shared-bill subscriptions)

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved 2026-12-04 by the owner (proposed defaults; see DESIGN.md line 3)
- **Depends on:** none
- **Can run in parallel with:** 321 (calc only, no UI)

## Goal
Design a Review card that suggests linking charges of a shared-bill merchant (one bank merchant with several subscription links, e.g. a made-up `APP STORE BILL`) to the one link whose currency and amount match exactly. The owner confirms or declines once per subscription, not once per charge. Output in `docs/design/sub-amount-suggest/`. The owner approves before 322 starts.

## Background (planner decisions, do not change without the owner)
- Candidate charge: `kind` in ('charge','refund','declined') (same kinds as rule R1 in migration 028), `subscription_link_source = 'auto'`, `subscription_link_id is null`, its merchant has 2 or more subscription_links, and exactly ONE of those links has the same currency AND the same amount. Zero or 2+ equal links -> no suggestion.
- Suggestions are grouped per link: one item = one link + all its candidate charges.
- Confirm = link all charges of the item: `subscription_link_id = link.id`, `subscription_link_source = 'manual'` (the same write the transaction dialog does).
- "Not this" (owner decision 2026-12-04) writes nothing at once. It asks a follow-up question with two answers:
  (a) "It's a new subscription": opens the existing create-subscription flow (commit 4688204: `web/dialogs/subscription-link.js` `open({ row, linkCount, fromTxn, onClose })`, prefilled from the charges' merchant, currency and amount). When a link is created (`onClose(newLinkId)`), the item's charges are linked to it with source 'manual'. Cancel -> nothing changes, the suggestion stays.
  (b) "Just a normal transaction": `subscription_link_id = null`, `subscription_link_source = 'manual'` (D10 "Not a subscription"). No new schema.
  Either answer removes the item for good (rows are no longer 'auto'). A new charge at that price later is a new suggestion.
- Not counted in the Review nav badge (like case D: a suggestion, not a gap).

## Context (read only these)
- web/screens/review.js (Review layout, case A rows, existing category "Suggested: like X" line with the `sparkle` icon)
- web/screens/review-missing.js (cards B D E F G: `card`, `listRow`, `avatar`, `chargesButton`, "Ask one by one" -> `web/dialogs/ask-one.js`)
- web/dialogs/ask-one.js (cfg: `yesno` control, `saveLabel`, `onSkip`; has no third "Not this" action today)
- web/dialogs/subscription-link.js `open()` header comment (the create-subscription flow, `onClose(newLinkId)`)
- web/dialogs/subscription-charges.js (opened with `merchantId`, `currency`, `amount`, `shared`, `linkId`: lists the charges of one price)
- docs/design/subs-review-missing/DESIGN.md (card order, badge rule, copy style)

## Acceptance criteria
- [ ] `docs/design/sub-amount-suggest/DESIGN.md` plus a clickable prototype in the same folder; light + dark, EN + AR (RTL), mobile + desktop. Made-up apps, merchant names and amounts only.
- [ ] Says where the card sits on Review (order among cards A B D E F G) and its title, help line and per-item copy ("Looks like {app}?", "{n} charges of {amount}, {first month} to {last month}"), EN + AR, with Arabic plural forms.
- [ ] Each item shows: link logo (`avatar` with `linkLogo`), app name, plan if any, count, amount, date span; a way to see the charges (existing `chargesButton` -> subscription-charges dialog); Confirm and "Not this" buttons. States the toast of Confirm, of answer (a) and of answer (b).
- [ ] The "Not this" follow-up step is in the prototype: the question, answers (a) "It's a new subscription" and (b) "Just a normal transaction", Cancel, and (a) handing over to the prefilled link dialog. Uses the existing dialog and choice components (`ask-one.js` with its `choice` or `yesno` control, `subscription-link.js`); no forked dialog. Names any new option added to them.
- [ ] Reuses existing components only (`card`, `listRow`, `avatar`, `chargesButton`, `toast`, `ask-one` if used). If "Ask one by one" is kept for this card, specifies the ONE new option to add to `ask-one.js` (e.g. a secondary action `{ label, onClick }`) instead of a new dialog. Lists every new option added to a shared component, or states none.
- [ ] Defines busy/disabled state while a write runs, error toast on failure (nothing changes), focus after the item disappears, keyboard and screen-reader labels (each button names the app).
- [ ] Empty state: the card is absent when there are no suggestions.
- [ ] Owner approval recorded (date) in DESIGN.md before 322 starts.
- [ ] Task file `Status`/`Result` updated; one WORKLOG entry.

## Out of scope
- Code in `web/`. Schema, migrations, the auto rule R1. Per-charge decline inside the card (owner decision: not needed; it stays in the transaction dialog).

## Result
Design and prototype done in `docs/design/sub-amount-suggest/` (DESIGN.md, prototype.html). New card H after D, no walk. One new shared option: `skipLabel` on `ask-one.js`. Same-price warning lives in `subscription-link.js` create mode (soft notice). 4 open owner decisions listed in DESIGN.md. Approval line in DESIGN.md is PENDING; 322 must wait. Not checked: real device, screen reader.
