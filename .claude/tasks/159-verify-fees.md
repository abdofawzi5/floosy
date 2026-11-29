# 159 — Verify: fees end to end

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (live part blocked: owner step)
- **Depends on:** 158 (no open critical)
- **Can run in parallel with:** none

## Goal
Check 150–157 criteria.

## Context (read only these)
- .claude/tasks/150–158
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
Verdict (re-verify, 2026-11-29): PASS for every offline criterion. Live part (156 fee rows, 157 live numbers, browser checks) is NOT proven: blocked on the owner step.

Re-verify checks (2026-11-29, verifier, offline):
- 158 Result present: critical none; MAJOR (hard-coded instalment row) and 2 MINORs (empty state, loading/retry) graded and marked FIXED. PASS.
- web/screens/fees.js: grep for instalment, by_type: no matches. stateLoading (L26) and stateError (L28) used and imported from ui.js (exported). Empty state (L30) tests the 6-month window: `!r.count && !r.total`. node --check OK. PASS.
- node --test web/tests/: 32 of 32 pass, 0 fail.
- Earlier checks (still valid, not re-run here): fees-calc selfCheck, mac-sync 25 tests incl. parse_fees 5, sync.py --dry-run exit 0, check_embed 018 IDENTICAL, 018 live 81 of 81 (per 154, rolled back).
- Earlier FAIL (158 record missing) is superseded by the recorded 158 Result.

Checks run 2026-11-29 (verifier, offline only, no sync without --dry-run, no SQL):
- node --check web/screens/fees.js, fees-calc.js: OK.
- fees-calc selfCheck (node import, no throw): OK.
- node --test web/tests/: 32 of 32 pass.
- python3 -I -m unittest discover -s mac-sync/tests: 25 tests OK (includes test_parse_fees.py, 5 tests OK).
- python3 -I mac-sync/sync.py --dry-run: "8 new bank SMS, 8 transactions, 4 accounts", exit 0.
- check_embed.py 018_check.sql 018_fee_kind.sql: IDENTICAL.
- Live 018 checks: 81 of 81 PASS per 154 (rolled back). Not re-run here (no SQL tool in this session).

Criteria by task:
- 150: Result lists shapes with digits masked, counts, FX verdict and proposal. PASS (document).
- 151: docs/design/fees/DESIGN.md and prototype.html exist, status approved by delegation. Data decision recorded. PASS for files. Prototype at 375/1280, RTL and light/dark NOT browser-checked (human step). Prototype has data-theme and prefers-color-scheme markers only.
- 152: parse.py FEE pattern, tests with made-up samples, 25 mac-sync tests pass, no new kind. PASS.
- 153: 018 file header (what, why, ingest changed with diff vs 011), no new table, no grant to anon, fee_egp has no insert or update grant, views per decision. PASS on text. Migration NOT applied by this agent.
- 154: 81 of 81 live PASS (per 154 Result, rolled back). PASS (recorded). Re-run not done here.
- 155: Review read: no critical; major (no backfill) closed by on-conflict fill; re-review no critical. PASS.
- 156: applied per Result (md5 recorded; the md5 is of the schema_migrations statements, so it cannot be compared with the file hash here). Advisors WARN only, no ERROR. Fee rows appear: NOT proven, blocked: owner step (sync.py --full). Live part blocked.
- 157: node checks and selfCheck pass. Registry line in overview-insights.js before worth_it, no other overview edit. Gated by flag 'fees' (module imported only when on, one read-only query on v_monthly_totals). No innerHTML. One CSSOM width set on a bar (not a style attribute). Numbers match views: NOT re-checked here (needs live data). Browser criteria (375/1280, RTL, dark, focus, Network tab): human steps.
- 158: FAIL on the record. Status todo and Result empty. Findings (critical/major/minor) are only summarised in 157's follow-up note, so "findings graded" is not recorded. Fix: the reviewer writes 158 Result, then re-verify.
- Made-up data: scan of the new files found only ZZTEST placeholders and made-up ids. PASS.

Human steps (browser, not run here):
1. Card at 375 px and 1280 px, RTL (Arabic), dark theme, keyboard focus visible.
2. Empty state with 0 fee rows (live now).
3. Flag fees off: Network tab shows no fees query.
4. Prototype 375/1280, RTL, light/dark.

Owner step (blocked): python3 -I mac-sync/sync.py --full once, then check that fee rows appear.

Minor: .fees .fees-type CSS (style.css, 157 section) is unused; not removed (out of scope).
Next (owner): run python3 -I mac-sync/sync.py --full once, then confirm fee rows appear. Browser checks listed above remain human steps.

