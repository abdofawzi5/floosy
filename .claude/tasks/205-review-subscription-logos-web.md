# 205 — Review: Subscriptions logos and links web build

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review of a normal diff)
- **Status:** done (3 major, back to executor)
- **Depends on:** 204
- **Can run in parallel with:** none

## Goal
Read-only review of 203 (+204) against the design, the component rule and the Rendering rule.

## Context (read only these)
- Diff of 203/204, docs/design/subscription-logos/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings by severity with file:line.
- [ ] Confirms no forked component, no innerHTML for data, no third-party image URL.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (reviewer, covers 203, 204 and 217; read-only)
Tests: `node --test web/tests/` 74/74 pass. No critical findings. Verdict: 3 major, sent back to executor.
Confirmed OK: no forked component (avatar, listRow, chipOf, moneyNode, segmented, notice, dataTable, openDialog all shared; one link dialog); no innerHTML/insertAdjacent in the reviewed files; logos only via `LOGO_OK` (ui.js:211) data: raster check, no third-party URL, no SVG; avatar order link, merchant (skipped when shared), letter, no `icon` passed (subscriptions.js:58, 93, dialog :62); cycle factors correct (Weekly 52/12, yearly = amount x factor x 12, sub-summary-calc.js:4,16); per-currency totals never mixed; link amount/currency/cycle/date win over the row (:6); merge rule safe (sub-links-calc.js:22-27); works before 022 (select('*')).
**Major**
1. sub-summary-calc.js:31-32 `needsLook`: counts only stopped, failing, price-up. Design (203 DESIGN.md "Needs a look counts") says price differs, probably stopped, not linked. Merged `differs` rows, unlinked rows (no `link`) and orphans ("No charge seen yet") get a chip but never reach the filter or the warn notice. Fix: `needsLook = r => STOPPED/FAILING || priceUp(r) || r.differs || !r.link` (decide orphans; design omits them). Add a test.
2. Cost math ignores `per_cycle` of detected rows (sub-summary-calc.js:16). Detected `monthly_cost` = amount x per_cycle x 30.4/step (analyze.py:109); the new code uses amount x factor only, so a row charged twice per cycle is understated. Fix: multiply by `r.per_cycle || 1` when there is no link amount (link price is per plan, so no multiplier), and test it.
3. Orphan links with no cycle count as Monthly silently (sub-summary-calc.js:9; the dialog default "Use the detected cycle" saves cycle null, and an added subscription has no charge to detect from). A yearly app added that way is shown at 12x its monthly cost, and no note says so. Fix: require a cycle in the dialog when there is no charge (subscription-link.js:56, 97), or leave cycle-less rows out of the totals and list them in the left-out line.
Also major-small: subscriptions.js:39 `amt` formats every non-USD currency as EGP, while the dialog offers EUR (subscription-link.js:55). A EUR plan shows "EGP" in the yearly-billed note, the price-up chip and sub-watch. Fix: `money(n, /^[A-Z]{3}$/.test(cur) ? cur : 'EGP', ...)` (money() already accepts any 3-letter code).
**Minor**
- subscriptions.js:54-56 chip precedence: own chip (price differs / no charge) beats "Failing" and "Probably stopped". Failing hidden by a price chip is the worst case; give stopped/failing priority over `differs`.
- subscriptions.js:66-67 pencil label is "Edit {merchant}" and its dialog title is "Edit subscription", same words as the row action; screen-reader users cannot tell them apart. Use a distinct label ("Rename {merchant} and website") and title.
- subscriptions.js:112 "Show them" button is removed on click, so focus drops to the body; move focus to the list or segmented control. The filter change has no live-region announcement.
- subscriptions.js:43-44 module-level `meta`/`usdRate` set per render and read by `line` (also called from sub-watch); pass them in instead if the screen grows.
- subscriptions.js:133-140 three sequential queries (subscriptions, links, merchants); the first two could run in `Promise.all`.
- subscription-link.js:59 "Showing" level is by data presence, not by whether the image loads or passes `LOGO_OK` (known from 203).
- sub-summary-calc.js:27 `renewing` drops FAILING rows silently; fine if intended, say so in the comment or design.
- Arabic plural in `look_n`/`in_days` ("بعد 2 يومًا") is approximate.
- web/screens/sub-group-calc.js is unused by the app (only misc-calc.test.mjs imports it): delete both together (ponytail).

### Fixes for 205 (executor)
Fixed all 3 majors and listed minors in subscriptions.js, sub-summary-calc.js, subscription-link.js: needsLook counts differs/unlinked (not orphans); detected cost x per_cycle; cycle required in dialog without a charge, cycle-less orphans left out of totals and named in left-out line; amt formats any 3-letter currency; chip precedence Failing > Stopped > Price differs > No charge > Not linked; pencil label "Rename {n}" and title "Rename merchant"; focus to list + toast on filter change; parallel queries; sub-group-calc.js, its check and test deleted. Tests added. Left: Arabic plurals, logo preview level. node --test web/tests/ green.
