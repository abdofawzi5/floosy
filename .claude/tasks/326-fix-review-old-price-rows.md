# 326 — Review: hide old-price rows whose last charge is already linked

- **Role:** executor
- **Complexity:** normal → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
A detected subscription row (from `subscriptions`) whose last charge is linked to a subscription link, but that does not "own" the link because a newer row of the same merchant does, still shows in Review card D "Not linked to an app". Example (made up): a shared bill merchant has rows at 9.99 (old price, last charge linked to link L) and 12.99 (current price, owns L). The 9.99 row shows as unlinked although all its charges are linked. It must not show in card D.

## Context (read only these)
- `web/screens/sub-links-calc.js` `matchLinks()`: `found` (row → link of its last charge) vs `owner` (one row per link, newest last_charge)
- `web/screens/review-missing-calc.js` `missing()`: case D filter `needsLook(r) && !r.orphan && !r.link`
- `web/screens/sub-summary-calc.js` `needsLook()` (the Subscriptions screen "Needs a look" filter uses the same idea; check whether it has the same problem and fix it the same way if so)
- Callers of `matchLinks`: `review-missing-calc.js`, `overview-calc.js`, Subscriptions screen

## Acceptance criteria
- [ ] `matchLinks` rows carry a flag (e.g. `linkedTo`: the link of the row's last charge, even when another row owns it). `link`, `differs`, `shared` and the owner rule are unchanged, so totals and other callers behave exactly as before.
- [ ] Card D excludes rows whose last charge is linked to any link.
- [ ] If `needsLook` treats such a row as "not linked", it uses the same flag. Nothing else on the Subscriptions screen changes.
- [ ] Tests (made-up data): an old-price row whose last charge is linked to a link owned by a newer row is not in D; a row whose last charge is unlinked is still in D; the existing tests still pass.
- [ ] Tests pass: `node --test web/tests/`; `graphify update .` run.

## Out of scope
- Database, sync, MCP server. No new UI.

## Result
Added `linkedTo` to matchLinks rows (sub-links-calc.js); review-missing-calc.js D filter and sub-summary-calc.js needsLook now also require `!r.linkedTo`. needsLook did have the same problem, so it changed. Tests added in review-missing-calc.test.mjs and sub-summary-calc.test.mjs. `node --test web/tests/` green; graphify updated.
