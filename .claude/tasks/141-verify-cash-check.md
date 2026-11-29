# 141 — Verify: cash check

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (re-verify PASS 2026-11-29; browser items need human click-through)
- **Depends on:** 140 (no open critical)
- **Can run in parallel with:** 142–149

## Goal
Check 123, 139 criteria.

## Context (read only these)
- .claude/tasks/123, 139, 140
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
Verdict: **FAIL** (one criterion, minor, one-line fix). Evidence: `node --check` OK on cash-check-calc.js, cash-check.js, overview-insights.js, manual-transaction.js; `selfCheck()` runs without throw; `git diff` checks; greps for innerHTML and style=.

### 123 (design)
- PASS: `docs/design/cash-check/DESIGN.md` + `prototype.html` exist; prototype has dark, RTL and states (Loaded, All accounted, No withdrawals, Rate pending, Loading, Error, Flag off). 375/1280 rules are in DESIGN.md; visual check needs human click-through.
- PASS: allocation rule in words and look-back (DESIGN.md "How this works", 90 days match, 30 days shown).
- PASS: "Log it" and no-ignore decision, no new table (DESIGN.md "Log it", "Ignore").
- PASS: flag off named (`cash_check`), nothing shown, no query (DESIGN.md "Flag off").
- PASS: approval by delegation recorded (Status, Result, DESIGN.md last line). Note: DESIGN.md line 3 still says "awaiting user approval"; stale, fix in a doc edit.
- PASS: made-up data only in the design and task files checked.

### 139 (web)
- PASS: allocation oldest-first, on or before expense day (cash-check-calc.js); prompt "EGP N from <weekday>'s ATM not logged yet" (en m_none); selfCheck worked example [0,650,1000] passes.
- PASS (code), click-through needed: "Log it" calls `openAdd({prefill})`; dialog add mode defaults to cash_expense and account cash; save calls `dataChanged()`, and app.js re-routes on `floosy:data-changed`.
- FAIL (minor): selfCheck must cover "no ATM, expenses > withdrawals, foreign cash ignored or handled". It covers the first two. Foreign cash is only filtered in the card (`has(x)`), so selfCheck does not prove it. Fix: add one selfCheck case, or pass only EGP rows and assert it.
- PASS: one line in overview-insights.js (`git diff` shows +1 line); overview.js unchanged.
- PASS: gating. `mountInsights` filters by `isOn('cash_check')` before the lazy import; no import and no query when off. Network-tab check needs click-through.
- PASS: own en/ar table; DOM built with `h()`/`text`; no innerHTML; no style= attribute (bar width via CSSOM setProperty); CSS uses logical properties.
- NEEDS HUMAN CLICK-THROUGH: 375 and 1280 layout, RTL visual, keyboard and focus ring, Log it prefill and refresh, Network tab with flag off, light and dark.
- PASS: made-up data only in code and results checked.
- PASS: 139 Status and Result set; WORKLOG entry present.

### 141
- PASS: each criterion judged here; made-up data only; task Status and Result updated; one WORKLOG entry appended.

Next: executor adds the foreign-cash selfCheck case to 139 (minor), then re-verify. Human click-through list above.

### Re-verify (verifier, 2026-11-29)
Verdict: **PASS**. The earlier FAIL (selfCheck lacked the foreign-cash case) is fixed.
- PASS: `node --check` OK on `web/screens/cash-check-calc.js` and `web/screens/cash-check.js`.
- PASS: `selfCheck()` runs and passes, including the new `splitCash` foreign/rate-pending case (`pending === 1`, pending cash left out of totals).
- PASS: card uses `splitCash` from `cash-check-calc.js`; no innerHTML or `style=` in the two new files; `overview-insights.js` is +1 line; 139 CSS header present once.
- PASS: 123 design. DESIGN.md line 3 now records approval by delegation; prototype and rules unchanged.
- PASS: 140 review has no open critical or major.
- PASS: made-up data only in the checked code and task files.
- NEEDS HUMAN CLICK-THROUGH (not a fail): 375/1280 layout, RTL, keyboard and focus, Log it prefill and refresh, Network tab with flag off, light and dark.
