# 267 — Show "from account" on inherited tags; account usage in Settings → Tags

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 257 (owner approval, questions 5 and 7), 261 (`account_tags` live), 263 (`accountName`)
- **Can run in parallel with:** 265, 266. Not with 264 if 264 adds an option to `web/ui.js` (both would edit it); then run after 264.

## Goal
In the transaction detail, an inherited tag that comes from the row's account says "from account <name>" (today every inherited tag says "from category"). Settings → Tags counts accounts in a tag's "used by" line, so a tag used only on an account no longer reads "Not used".

## Context (read only these)
- `web/dialogs/transaction-detail.js` lines 50-125 (inherited chips, `from_cat`)
- `web/ui.js` `tagChip` (line ~173: `inherited`, `fromCategory`)
- `web/screens/settings-tags.js` lines 135-160 (usage line)
- `docs/design/accounts/DESIGN.md` questions 5 and 7

## Acceptance criteria
- [ ] Transaction detail reads the row's account tags (one `account_tags` select by `account_id`, only when the row has an account) and labels each inherited tag by its source per DESIGN.md; a read failure falls back to today's label, never an error.
- [ ] `tagChip` gains a generic source option (e.g. `from` text) used for both category and account; no second chip component. Existing callers keep working.
- [ ] Settings → Tags reads `account_tags` (`tag_id` only) and adds "N accounts" (EN/AR, plural forms) to the usage line.
- [ ] Tests pass: `node --test web/tests/`.

## Out of scope
- Labelling date-range tags (already shown as inherited; not requested). Any SQL.

## Result
<!-- Filled by the agent when done. -->

Done 2026-12-01. `tagChip` gained a `fromAccount` option and shared `tagFromText()` in `web/ui.js`. Transaction detail labels inherited tags by source ("From account X", "From category X and account Y"), heading "Inherited tags". Settings > Tags counts accounts. Tests in 268; verified in 270.
