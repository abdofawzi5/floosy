# 221 — Test: redesign (contrast, smoke render, RTL)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (tests)
- **Status:** done
- **Depends on:** 215–220
- **Can run in parallel with:** none

## Goal
Add and run tests for the redesign wave.

## Context (read only these)
- web/tests/, web/tokens.css, docs/design/calm-redesign/DESIGN.md

## Acceptance criteria
- [x] Node test computes contrast for every text/background token pair (light and dark) and fails below AA.
- [x] Smoke test (188) passes for every screen; a check that no screen file sets inline style attributes or uses innerHTML with data.
- [x] Tests pass: `node --test web/tests/`
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code changes.

## Result
Added (test files only):
- web/tests/contrast.test.mjs: parses web/tokens.css, WCAG ratio for 29 pairs x light/dark (text/muted/primary/status/accent-text on background, surface, sunken: 4.5; on-primary on primary, tint pairs: 4.5; border-strong: 3). All pass.
- web/tests/screens-smoke.test.mjs extended (+ richer made-up ROWS: v_review, rates, fees, regret): Settings host + 5 tabs (view currency combobox, categories list, rates dataTable, tags, features), 7 insight cards (cash-check, fees, heatmap, left-today incl. past-month null, letter, regret, usd-view; heatmap empty month), Review rows/Assign-without-category warning/bulk bar/empty state, and a source scan: no innerHTML/insertAdjacentHTML/outerHTML and no inline style attributes in screens/, dialogs/, ui.js, app.js, login.js, combobox.js, tabs.js.
- Results: node --test web/tests/ all pass; python unittest all pass. No production bugs found.
- Not covered: RTL layout (no layout engine in node), real-browser flow.
