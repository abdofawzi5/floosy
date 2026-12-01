# 289 — Web: Review card rows show the link logo when there is one

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 286, 287, 288
- **Files:** `web/screens/review-missing.js`

## Goal
`missingCards` always draws a letter avatar. When the item has a link with `logo_data`, the row should show that logo, with the letter as fallback.

## Context (read only these)
- `web/screens/review-missing.js` L96-103 (`listRow({ lead: avatar({ name: c.title(it) }) ...`)
- `web/ui.js` `avatar` (L213)

## Acceptance criteria
- [ ] The row lead is `avatar({ linkLogo: (it.link ?? it.row?.link)?.logo_data, name: c.title(it) })`. If the field names differ, use the same idea; check the item shapes for cases B, D, E, F and G.
- [ ] Rows without a link logo still show the letter. Case G (no link) is unchanged.
- [ ] No other change. `node --test web/tests/` passes.

## Out of scope
- Merchant logos in these rows. The dialog.

## Result
- Files changed: `web/screens/review-missing.js` (one line, L99: `avatar({ linkLogo: (it.link ?? it.row?.link)?.logo_data, name: c.title(it) })`).
- Item shapes checked in `review-missing-calc.js`: B `{link}`, D `{row}` (no link), E/F `{row, link}`, G `{month, count}` (no link). So D and G fall back to the letter; B, E, F use the link logo.
- Checked: `node --test web/tests/` 284 pass, 0 fail; `node --check` on the file OK. No browser check run (not required by the criteria).
- Not touched: merchant logos in these rows (out of scope). Other modified files in `git status` (`docs/ARCHITECTURE.md`, `web/config.js`, `web/dialogs/subscription-link.js`, `web/index.html`, `.claude/launch.json`) were not changed by this task.
- Not committed (per instructions).
