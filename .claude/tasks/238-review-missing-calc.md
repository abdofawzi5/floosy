# 238 — Pure calc: what each Review item is missing

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** verified in code (243); owner live check pending
- **Depends on:** 234 (owner approval; final case list)
- **Can run in parallel with:** 235, 236, 237, 239

## Goal
A pure module (no DOM, no fetch), `web/screens/review-missing-calc.js`. It takes already-loaded rows and returns the Review items grouped by case, in the approved order.

## Context (read only these)
- `docs/design/subs-review-missing/DESIGN.md` section 3 (final cases A–G)
- `web/screens/sub-links-calc.js` (`matchLinks`), `web/screens/sub-summary-calc.js` (`needsLook`, `noCycle`)
- `web/screens/review-suggest-calc.js` (style of a pure calc)

## Acceptance criteria
- [ ] `missing({ review, subs, links, merchants, ratePending })` (inputs as DESIGN.md needs) returns `[{ case, items: [...] }]`. Only non-empty groups are included, in the approved order. Each item carries the ids its question needs, and its current value if any.
- [ ] It reuses `matchLinks`, `needsLook` and `noCycle`; their logic is not copied.
- [ ] Case B (no website on a link) and case C (no website on a subscription merchant) never list the same subscription twice.
- [ ] It has no fetching and no DOM. A small self-check or unit test exists. Full tests come in 241.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- UI, writes.

## Result
Files: `web/screens/review-missing-calc.js` (new; `missing()` plus `badgeCount()` = all groups except D), `web/tests/review-missing-calc.test.mjs` (new).
Order A B D E F G (C cut). Items: A `{review}`, B `{link}` (all links with no app_domain, once each), D `{row}`, E `{row, link}`, F `{row, link}`, G `{month, count}` from `ratePending` rows' `occurred_at`. Reuses `matchLinks`, `needsLook`, `noCycle`.
Notes: `merchants` input accepted but unused (C cut). G treats `rate_pending` rows as the missing-rate set; no `rates` input. Checked: `node --test web/tests/` green.

Fixes for 242: case G (calc) and `loadMissing` (review-missing.js) now group/filter by `cairoMonth` from `web/format.js`, not UTC `slice(0,7)`. Stale `merchants` comment removed. Test added: charge at 00:30 Cairo on the 1st lands in the new month.

## Verification (243, verifier, 2026-12-01)
- Criterion 1 PASS: web/screens/review-missing-calc.js:11-25 returns `[{case, items}]` for non-empty groups in order A B D E F G. Items carry link.id, row, and current values (link.app_domain, amount, cycle). Input `merchants` dropped (case C cut in DESIGN, so no merchant input needed).
- Criterion 2 PASS: imports matchLinks, needsLook, noCycle (lines 4-5), no copies.
- Criterion 3 PASS: B lists each link once (`links.filter(!app_domain)`), tests web/tests/review-missing-calc.test.mjs:40-52 pass. C is cut.
- Criterion 4 PASS: no fetch, no DOM; tests in web/tests/review-missing-calc.test.mjs.
- Criterion 5 PASS: `node --test web/tests/` 221 pass.
- 242 fix checked: G month via cairoMonth (review-missing-calc.js:15), test web/tests/review-missing-calc.test.mjs:59 ("G groups by Cairo month") passes.
