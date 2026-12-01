# 203 — Web: Subscriptions shows logos and link details (per approved design)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component from an approved design)
- **Status:** done
- **Depends on:** 199 (approved), 193
- **Can run in parallel with:** 200, 201, 202

## Goal
Build the approved 199 design: shared logo/avatar component and the Subscriptions list/detail showing link name, plan, cycle and next renewal; link edit through a shared dialog.

## Context (read only these)
- docs/design/subscription-logos/DESIGN.md + prototype, web/screens/subscriptions.js, web/ui.js, web/dialogs/, web/data.js, web/icon-lib.js
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule (no innerHTML for data, CSP)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Owner decisions 2026-12-01 (DESIGN.md "Owner decisions"): avatar order for links is link logo, merchant logo only when the merchant is NOT shared by several links, then first letter; do not pass the picked `icon` for links (the shared avatar in `ui.js` still has that level for other callers). No icon choice in the link dialog. Keep BOTH dialogs: tap the row opens the link dialog, a pencil button on the row opens the existing `merchant-edit.js`. Price-change merge only when exactly one orphan link and one unmatched charge exist for that merchant+currency (pure helper, tested); else show them separately.
- [ ] One shared logo component (or the existing one extended), used by every place that shows a merchant/app logo.
- [ ] Pure matching helper (subscription row + links, on merchant_id+currency+amount) in a `*-calc.js` file with a test in `web/tests/`.
- [ ] Works before 022 is applied (no `logo_data` column on links yet: falls back, no error).
- [ ] EN and AR strings in the screen/component tables; light/dark; data only via textContent/DOM nodes.
- [ ] Tests pass: `node --test web/tests/`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Sync, migrations, other screens.

## Result
**Files:** web/screens/sub-links-calc.js (new, pure `matchLinks`: exact match on merchant+currency+amount, safe price-change merge, shared-merchant flag, orphan links as pseudo rows), web/tests/sub-links-calc.test.mjs (new, 5 tests, made-up data), web/dialogs/subscription-link.js (new, the one link dialog: link / edit / add, EN+AR, validation, Remove with Undo), web/screens/subscriptions.js (row now `listRow` + shared `avatar` + `moneyNode` + `chipOf`; tap opens link dialog, pencil opens `merchant-edit.js`; Add subscription in `pageHeader`; links loaded with `select('*')`), web/style.css (3 rules).
**Done:** avatar order link logo, merchant logo (not passed when merchant is shared), letter; no `icon` passed. Works before 022: `select('*')` returns no `logo_data` then, so the letter/merchant logo shows and the dialog says the logo is on its way. After 022 it is used with no change. One chip per row: own state (no charge seen / price differs) first, else the section's chip, else "Not linked to an app". No chip on healthy linked rows only when the section passes none.
**Checked:** `node --test web/tests/` 59/59; `node --check` on changed files. Not checked in a browser (light/dark/EN/AR unverified).
**Left / notes:** The old expanded transaction panel (loadPanel, disclosure) is removed because row tap now opens the dialog (as the redesign says); `sub-group-calc.js` is now unused by this screen and `.sub2-main/.panel/.chev` CSS is dead (217). Summary cost still uses detected `monthly_cost`, not link price. USD "about EGP" line and the All / Needs a look filter not built (217). Sections and sub-watch still use the old layout. Loading uses old `stateLoading rows`. Link logo preview "Showing" line decides the level by data presence, not by whether the image loads.

### Fixes for 205 (executor)
Fixed all 3 majors and listed minors in subscriptions.js, sub-summary-calc.js, subscription-link.js: needsLook counts differs/unlinked (not orphans); detected cost x per_cycle; cycle required in dialog without a charge, cycle-less orphans left out of totals and named in left-out line; amt formats any 3-letter currency; chip precedence Failing > Stopped > Price differs > No charge > Not linked; pencil label "Rename {n}" and title "Rename merchant"; focus to list + toast on filter change; parallel queries; sub-group-calc.js, its check and test deleted. Tests added. Left: Arabic plurals, logo preview level. node --test web/tests/ green.
