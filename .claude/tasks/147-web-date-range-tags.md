# 147 — Web: date ranges on tags in Settings → Tags

- **Role:** executor
- **Complexity:** normal   → model: sonnet (UI from an approved design)
- **Status:** done (needs human click-through)
- **Depends on:** 125 (approved), 119 (015 live), 110 (owns settings-tags.js), 111
- **Can run in parallel with:** 126–141

## Goal
Add range add/edit/delete to `web/screens/settings-tags.js`; lists show range tags through v_transactions as any other tag.

## Context (read only these)
- docs/design/date-range-tags/DESIGN.md
- web/screens/settings-tags.js
- supabase/migrations/015_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] since ≤ until enforced in the form and by the DB; errors shown; `floosy:data-changed` dispatched after save.
- [ ] Gated by `isOn('trip_tags')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other tabs.

## Result
Files: `web/screens/settings-tags.js` (dates fieldset, row range line + status chip, flag-off note), new `web/screens/tag-range-calc.js` (pure logic + selfCheck), `web/style.css` (`/* ---- 147 ---- */`). `web/data.js` not needed (isOn already exists).
Behaviour: flag on = `tag_ranges` read as a list, one range per tag (update existing / insert / delete when cleared); native date inputs, `min` on To; errors both/order/invalid; overlap info notices; Clear dates keeps the tag; `dataChanged()` via existing save path. Flag off = no `tag_ranges` query, no date UI, dates untouched, info note with Features link.
Checks: `node --check` both JS files; tag-range-calc selfCheck passes (made-up dates).
Not done / follow-ups: (1) "N tagged transactions fall outside these dates" edit-impact notice skipped (needs a per-tag tx count query). (2) transaction-detail.js (127): "Add tag" suggestion, outside-range dashed warning chip and calendar icon on chips are NOT built; follow-up task for whoever owns that file. (3) Human click-through needed: date entry, RTL, 375 px, save-error path.

### Follow-up 147b (transaction dialog)
- Changed: web/dialogs/transaction-detail.js (tag_ranges list query only when isOn('trip_tags'); one-tap "Add" suggestion via the existing toggle path; dashed warn chip for hand-added tag outside all its ranges; calendar icon on ranged tags), web/ui.js (tagChip options `ranged`/`outside`; tagToggles option `chipOpts`), web/style.css (/* ---- 147b ---- */).
- Calendar icon exists in the sprite (`i-calendar`). Suggestion skipped if the tag is disabled or already in row.tag_ids (inherited counts as on).
- Checked: node --check ui.js + transaction-detail.js; tag-range-calc selfCheck ok. Needs human click-through: suggestion shows and adds, outside chip, RTL, flag off sends no tag_ranges query.

### Review 148 fixes (2026-11-29)
- ui.js tagToggles now passes chipOpts?.(g) to tagChip (detail dialog already returns {ranged,outside}; manual-transaction/checkin pass none, unchanged). settings-tags.js: after a successful tag insert the dialog switches to edit mode with the new id, so a retry saves only the range (retry toast says "saved"). Arabic: sugg singular (transaction-detail.js); d_days plural via local dayKey (no shared plural helper exists).
