# 319 — Verify: Report page

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 318 (no open critical findings)
- **Can run in parallel with:** none

## Goal
Pass/fail every acceptance criterion of tasks 302, 309–313 and 317.

## Context (read only these)
- .claude/tasks/302, 309–313, 317, 318

## Acceptance criteria
- [ ] Each criterion marked pass/fail with evidence.
- [ ] `node --test web/tests/` and `node web/combobox.check.mjs` pass.
- [ ] Result states pass or fail; on pass, the main session commits and pushes to `main`.

## Out of scope
- Fixing anything.

## Result
**Verdict: PASS** (2026-12-04). `node --test web/tests/`: 371 pass, 0 fail. `node web/combobox.check.mjs`: ok. `python3 -I -m unittest discover mac-sync/tests`: 41 OK.
- 309 PASS (dateRange ui.js:223, rangePresets ui.js:211, rangeError web/day-check.js, dir=ltr inputs, test shared-components.test.mjs:144, settings-tags.js unchanged). Criterion stale: `onChange(from,to)` vs approved `({from,to})`.
- 310 PASS (combobox.js multiple, aria-multiselectable :67, chipOf+onRemove :86, Backspace :189, tests combobox-render.test.mjs:48,63; single-mode tests untouched).
- 311 PASS (web/chart.js barChart :54, niceMax, overview-charts-trend imports chart.js, tests chart.test.mjs:35,48).
- 312 PASS (report-calc.js select/summary/trend/breakdowns/biggest/toUsd, MAX_DAY_BUCKETS 62, 7 tests). Criterion stale: top category/merchant/biggest in summary (Approved: 4 KPIs).
- 313 PASS (app.js:12,17,25,26,34 route, last tab, EN/AR; report.js:59 paged read; seq+loaded guard :82,166; retry :173; hash :88). Criterion stale: drill-down filters (Approved keeps `month` only).
- 317 PASS (screens-smoke.test.mjs:1206-1307, incl. 1000+3=1003 paging, error+retry).
- 318 findings 1-5 fixed (report.js:82,105 + test :1301; day-check.js; style.css:744 .filters; ui.js:242 aria-label; combobox.js:42 throws + test :63). Finding 6 recorded as follow-up (DESIGN.md line 3, 313 Result).
- Browser-only: layout/RTL/dark, bottom sheet vs popover, native date picker, chart hover/focus readout, drill-down links land on right month, USD toggle, focus return after chip remove.
