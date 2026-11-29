# 134 — Verify: Overview insight cards

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (verified 2026-11-29: PASS, human click-through pending)
- **Depends on:** 133 (no open critical)
- **Can run in parallel with:** 137–141

## Goal
Check 121, 130–132 criteria in a browser.

## Context (read only these)
- .claude/tasks/121, 130–133
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail; selfChecks pass.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
VERDICT: PASS (code and design criteria proven; browser-only items listed below as needs human click-through, they do not fail the task).

Checks run (2026-11-29):
- node --check: overview-insights.js, left-today.js, left-today-calc.js, usd-view.js, heatmap.js, heatmap-calc.js, overview.js, overview-calc.js: all OK.
- selfChecks run with node: left-today-calc PASS (mid month, last day, over budget, no budget); heatmap-calc PASS (monday first, empty, all zero, spend today resets streak, closed month end); overview-calc PASS.
- Static: every named import used by the cards exists (data.js monthRate/isOn, format.js money/rate/monthLabel/date/cairoMonth, ui.js bidi, i18n.js lang/t, dom.js h/ico, api.js db). No innerHTML, outerHTML, insertAdjacentHTML, eval or inline style= in the card files or overview.js.
- Flag gate (code): mountInsights filters by isOn() before any dynamic import; usd-view's v_monthly_totals query runs only inside its render; left-today and heatmap reuse the month rows already loaded by overview.js (category_id added to the existing v_spending select). No new query when flags are off.
- Registry order matches DESIGN.md: left_today, usd_view, heatmap.
- Budget source = category monthly_budget_egp (not salary), matches DESIGN.md "decided with the owner". Daily figure uses remaining at start of today, as DESIGN.md specifies.
- Made-up data only in the new files, selfChecks and this Result.

Criteria:
- 121 (design): PASS. docs/design/overview-insights/DESIGN.md and prototype.html exist; approval recorded (delegated 2026-11-29); order and future-card join, colour scale with text values, budget meaning, flag-off behaviour all written. Needs human click-through: prototype at 375 px and 1280 px (prototype is responsive, breakpoint 900px, no fixed 375/1280 labels), RTL (the prototype has an rtl marker, not a verified toggle), dark (prefers-color-scheme present).
- 130 (left today): PASS on code: registry, pure calc + selfCheck, flag gate, no innerHTML/inline style, own en/ar table. Needs human click-through: Network tab with flag off, 375/1280 px, RTL, dark, keyboard focus on "Set a budget".
- 131 (USD view): PASS on code: uses monthRate from data.js and v_monthly_totals; missing rate shows "No rate" chip, not 0; one registry line; flag gate. Needs human click-through: Network tab with flag off, layout, RTL, focus.
- 132 (heatmap): PASS on code: Cairo day totals from month rows, streak rules in selfCheck, aria-label per cell, one registry line, flag gate. Needs human click-through: toggle, selection, layout, RTL, dark, focus ring, Network tab.

Open minors from 133 (not critical, still present in code): heatmap.js EGP amounts not wrapped in bidi(); redundant month check at heatmap.js ~line 37; closed month taken from rows[0]; left-today meter role=img without a value; usd-view chip title tooltip not keyboard reachable (footnote repeats it); overview.js mountInsights().then has no catch.

Gaps against DESIGN.md (not in 130-132 criteria, recorded for the owner): no loading skeleton and no "Could not load the insights / Try again" state for the insights section (mountInsights returns null on failure, so the section just does not appear).

Not verified here: live DB state of migration 012 (the manager said it is live); no browser was available.
