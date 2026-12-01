# 215 — Redesign build: Overview screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 214
- **Can run in parallel with:** 216–220 only if styles stay in separate files/sections (else run in order)

## Goal
Apply the approved design to Overview and its insight/chart cards.
Scope from 212: hero card (no green fill), Needs a look, Where it went (top 5 + Other, drill-down), pace chart with table twin, More detail disclosures (donut moves here), insights capped at 2, Latest bank SMS cue.

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/screens/overview*.js and the insight card screens it hosts

## Acceptance criteria
- [ ] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [ ] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [ ] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
**Files:** web/screens/overview.js, overview-charts-category.js, overview-charts-trend.js, overview-insights.js, web/ui.js (meter: `tick`, `color`, `decorative` options), web/style.css.
**Done:** pageHeader with "Latest bank SMS" (newest non-manual `v_transactions` row; hidden if the query fails). Hero is a plain card (no green): total links to Transactions, comparison chip, "Left after spending" with meter against salary, pace line, "See these transactions". "Needs a look" card (review, rate-waiting) built from listRow, hidden when empty. "Where it went": top 5 + Other (Other lists what it holds, not clickable), shared meter with budget tick, each row drills to Transactions. Pace chart kept with a plain-button table twin (no aria-pressed), now on shared card and dataTable. "More detail" disclosures (shared `disclosure`): What counts, Money moving, Last 6 months (table, bar chart removed as in the prototype), Share by category (donut + legend), Ideas (insights capped at 2). All amounts use moneyNode; notices use shared notice. EN/AR strings added.
**Checked:** `node --test web/tests/` 54/54; web/*.check.mjs and chart-category selfCheck pass; `node --check` on changed files. Not checked in a browser (no visual run, so light/dark/EN/AR match is unverified).
**Left:** comparison chip still compares whole months (design wants same-day-last-month; needs new data). Stale-data error mode and shaped loading (`stateLoading` shape) not wired. Old kpi/pace CSS partly dead (`.kpi`, `.kpis`, `.catrow` hover) and `.trk` still used by regret.js. The `link` anchor helper is local to overview.js (no shared link-button exists). "Ideas" disclosure has no count badge. Other insight cards still use their own local money/notice helpers (task 220).
