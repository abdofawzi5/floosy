# 230 — Verify: smart-data picks

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (226 criterion amended to `category=`; owner confirmed the live check "All good" in chat on 2026-12-01)
- **Depends on:** 229 (no open critical/major)
- **Can run in parallel with:** none
- **Owner approval:** The owner approves applying migration 023 (manager applies it via Supabase MCP `apply_migration` after 229) and checks the picks on the live site.

## Goal
Pass/fail of 225–228; owner live check.

## Context (read only these)
- .claude/tasks/225-*.md … 228-*.md

## Acceptance criteria
- [ ] Every criterion marked pass/fail with evidence.
- [ ] Migration 023 applied (the manager, with the owner's go-ahead). Its self-check result is recorded.
- [ ] Owner live check recorded as an owner step. Review: suggested rows are prefilled. Overview: the "How is this worked out?" forecast. Settings > Features: "Unusual spending" switches on, and lines show when they apply.
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything.

## Result
Verdict: FAIL (one literal criterion, 226 tap target) + owner-pending (live check). Not done.

Criteria:
- Every criterion pass/fail with evidence: PASS (this table).
- Migration 023 applied, self-check recorded: PASS (manager facts: applied 2026-12-01, six valid_features checks true, anon no execute, authenticated execute, proconfig search_path=""). File: supabase/migrations/023_unusual_spend_flag.sql L15-25 (search_path = '', revoke anon, grant authenticated), self-check L28-31. ARCHITECTURE L46 and L60 say 001-023. Not re-queried live by verifier.
- Owner live check: OWNER-PENDING. Owner checks on https://floosy-tau.vercel.app:
  1. Review: suggested rows prefilled; the line "Suggested: like <name>" with sparkle shows; changing the picker removes it.
  2. Overview: "How is this worked out?" disclosure opens; four rows (Spent so far, Still to come, Day-to-day x days left, Forecast); hero "On pace for" equals the forecast row; early-pace line before day 7; RTL chevron flips in Arabic.
  3. Settings > Features: "Unusual spending" switch on; with history and a category over 1.5x usual and 1,000 EGP extra after day 7, the "is higher than usual" line shows in Overview "Needs a look" (max 3 rows).
- Tests: PASS. node --test web/tests/: 202 pass, 0 fail. python3 -I -m unittest discover mac-sync/tests: Ran 34 tests, OK.
- Task file and WORKLOG: PASS (this update + one WORKLOG line).

Per task (evidence):
- 225 PASS: web/screens/review-suggest-calc.js L5 (AGREE), L8 keyOf, L16 suggest; review.js L128-129 (sparkle line, bdi name), L163 suggest() call; data.js L17 merchants select has category_id. Tests: review-suggest-calc.test.mjs; screens-smoke.test.mjs L273 (Assign with suggestion writes). Browser check = owner-pending.
- 226 FAIL (literal): criterion says tap goes to #transactions?cat=<id>&month=<month>. Code, overview.js L120, uses ?category=<id>&month=<month>. transactions.js L133 reads params.category, so cat= would be ignored. Code is the working choice (226 Result note 1), spec text is wrong. Fix: amend criterion text to category= (manager decision; verifier does not edit code). Rest of 226 PASS: migration 023 file (no apply, now applied); data.js L65 FLAGS.unusual_spend with EN/AR; unusual-calc.js L5 UNUSUAL, L11 unusualLines; overview.js L181 flag-gated v_spending read, L115 slice(0, 3 - needs.length), L194 try/catch to [] on failure; tests in unusual-calc.test.mjs.
- 227 PASS (file evidence + tests): overview-calc.js L24 renewalsToCome, L42 steadyForecast; overview.js L95-96 forecast with toCome, L142 disclosure, L70 dataTable; no remaining forecast( callers (grep); chart-trend-calc.js L13 paceLine(cum, dim, end); overview-charts-trend.js L79 uses d.forecast. Tests: forecast-calc.test.mjs L13 (22426.67, rate 568.89), L18 (20160, earlyPace true). Keyboard and RTL chevron = owner-pending.
- 228 PASS: PROPOSAL examples asserted (forecast-calc.test.mjs L13, L18; review-suggest-calc tests for the four merchant examples); edge cases listed in 228 Result exist; 202 pass.

Left for manager: amend 226 tap-target criterion (cat= to category=) or change the code; then owner live check; then re-verify and set Status done. Migration 023 is applied, so no SQL step remains.
Not checked by verifier: no browser run, no live DB query, selfCheck() not executed directly (covered by tests).
