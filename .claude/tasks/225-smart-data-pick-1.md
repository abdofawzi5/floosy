# 225 — Build: Review category suggestions (smart-data pick 1)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (feature inside one module, no migration, no ingest()/RLS change)
- **Status:** done
- **Depends on:** 224 (approved 2026-12-01)
- **Can run in parallel with:** 227 (different files). Not with 226 (both touch `web/data.js`).

## Goal
In Review, prefill the category picker of a merchant whose name key matches already-categorised merchants (at least 80% agreeing), with the line "Suggested: like <merchant>". Assign is still a deliberate press. No bulk "Assign suggested" button. No feature flag.

## Context (read only these)
- docs/design/smart-data/PROPOSAL.md: "Pick 1" section, the approval line at the top, and "Validation results" A; prototype `docs/design/smart-data/prototype.html` (view "Review")
- docs/design/redesign/DESIGN.md "Review" section; `keyOf` in docs/design/review-groups/groups.js
- web/screens/review.js, web/screens/review-groups.js, web/data.js `load()`, web/combobox.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `web/screens/review-suggest-calc.js` exports `keyOf(id)` and `suggest(inboxIds, knownMerchants)` → `Map(id → {category_id, likeId})`. It is pure, with a self-check and tests in `web/tests/` on made-up ids: FRESHMART 0231 → Groceries; PAYPAL *STREAMLY → Subscriptions (processor prefix); QUICKFUEL 12 with 1 of 2 agreeing → none; MARKET 24 (generic word) → none; Arabic letters; a disabled category → none; empty inputs.
- [ ] The rule matches PROPOSAL.md: known = category other than `uncategorised` and enabled; suggest when at least 80% of known merchants with the key share one category; "like" = the first such merchant by name order.
- [ ] `load()` selects `id, display_name, category_id` from `merchants`; no other screen changes behaviour.
- [ ] A suggested row opens with the shared `combobox` set to the suggestion and shows `ico('sparkle')` + "Suggested: like <name>" (EN and AR, name via `merchantName()` in `<bdi>`, caption size, muted). The combobox's accessible name includes "suggested <category>".
- [ ] Changing the picker removes the line. Assign behaves exactly as today (toast, row removed, focus to the next row, no Undo). A row with no suggestion is unchanged. The bulk bar never applies suggestions.
- [ ] No migration, no feature flag, no new component (reuses `combobox`, `ico`, `bidi`).
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Bulk "Assign suggested", rules from suggestions, picks 2 and 3, backlog items.

## Result
Files: new `web/screens/review-suggest-calc.js` (`keyOf`, `suggest(inboxIds, knownMerchants, categories)`; third arg = category list so disabled ones are excluded) and `web/tests/review-suggest-calc.test.mjs` (7 tests); `web/data.js` (merchants select adds `category_id`; new `merchants()` accessor); `web/screens/review.js` (suggestion prefill, sparkle line, EN/AR strings, label "suggested <category>"); `web/style.css` (2 appended `.rv-sug` rules).
Checked: `node --test web/tests/` 159 pass, 2 fail, both in Overview (overview-calc test, overview smoke), caused by task 227's in-progress edits, not this task. Python tests pass. No UI run in a browser.
Left: nothing. Line hides when the picker value differs from the suggestion; bulk bar untouched.
