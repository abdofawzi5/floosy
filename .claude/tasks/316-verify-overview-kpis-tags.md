# 316 — Verify: Overview KPI row and tag card

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 315 (no open critical findings)
- **Can run in parallel with:** 309–313

## Goal
Pass/fail every acceptance criterion of tasks 301 and 303–308 and 314.

## Context (read only these)
- .claude/tasks/301, 303–308, 314, 315

## Acceptance criteria
- [ ] Each criterion marked pass/fail with evidence (file:line or test name).
- [ ] `node --test web/tests/` passes.
- [ ] Result states pass or fail; on pass, the main session commits and pushes to `main`.

## Out of scope
- Fixing anything.

## Result
**Verdict: FAIL** (2 criteria not met as written; both small, both need a decision or a test change). Status stays `todo`. Not committed.

Checks run: `node --test web/tests/` → 341 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` → Ran 41, OK.

Per criterion (file:line / test name):
- 303 kpiCard: PASS. `web/ui.js:265` (div, or one `<a>` with href; label+value+chip+hint). `.kpi-row` at `web/style.css:731`, `.kpi*` at 732-737. Tokens: `--space-*`, `--color-*` in `web/tokens.css`; `--r-lg`, `--muted-bg` are aliases defined in `web/style.css:10,13` over tokens (note). Logical props, no left/right. Dark tokens exist (`tokens.css:83,116`). Test: `shared-components.test.mjs` "kpiCard: plain div without link/chip/hint; link card is one <a>..." (line 133).
- 304 rankList: PASS. `web/rank-list.js:12` rankList, `:6` topWithOther. Title/action live on the `card()` wrapper and top-N is `topWithOther` (caller cut); DESIGN.md lines 62 and 70 say exactly that, so the "title, action, top-N" wording in the criterion is read as the design. `whereCard` (`overview-charts-category.js:44-61`) vs HEAD: same top-5+Other, shared scale, budget tick, captions, aria-labels, drill; HEAD's curried drill replaced by `onDrill(id)`, same hash. Other row not a button (`rank-list.js:22`). No change to style.css/ui.js in 304. Tests: `rank-list.test.mjs` "7 rows give top 5 plus Other..." (l.32), "0 rows give the empty state" (l.43).
- 305 kpis: PASS. `overview-calc.js:52-62`. Inputs `{row, prev, month, today}` (no summary/categories: Result of 305 explains the design dropped Top category). Formulas match DESIGN.md section 1. Divides by `days` guarded (`days > 0`). Uses `totals()` and `delta()`. Tests: `overview-calc.test.mjs` l.47 current month, l.53 closed month, l.60 empty month/no prev, l.65 no fixed prev and future month. selfCheck mentions kpis.
- 306 breakdown/isSpending: PASS. `breakdown-calc.js:5,22`. Tests: `breakdown-calc.test.mjs` multi-key + refund (l.14), empty keys (l.22), duplicate keys (l.28), isSpending non-spending types income/transfer (l.33). Null amount is in the fixture (l.9) and skipped (`breakdown-calc.js:9`).
- 307 KPI row: FAIL (literal). Criterion says "first content after notices". Code (`overview.js:163-164`) puts the hero and "Needs a look" first, then `safe(kpiRow)`. That matches the approved DESIGN.md section 3 (lines 3, 74: "below the hero"), so the criterion text is stale, not the code. Other 307 points PASS: values via `M` (`overview.js:91`, kpiRow l.136-146); em dash for null salary (l.140); no chip at 0 (`fixedPct ?`); `safe(kpiRow)` l.163; EN+AR keys (`overview.js:32`, `:51`, all 6 k_* present both langs); no new read in draw(); hero lost the salary sentence and `of_sal` is gone (grep: 0 hits). Needs: main session either amends 307's criterion to the design or moves the row.
- 308 tag card: PASS on code, with a gap. Read: `overview.js:175-186` (`tagRowsOf`, `neq('spend_amount',0)`, paged, null on error, `v_transactions` has `id` and `tag_ids` per migration 030). Optional: `safe(tagCard)` l.164 and `tagCard` returns null on null rows (`overview-charts-category.js:109`). Filter + breakdown: l.112. Drill `#transactions?tag=<id>&month=` l.123 (Transactions reads `params.tag`, transactions.js:102). Overlap note l.124. Empty state with `#settings?tab=tags` (valid tab id, settings.js:17). EN+AR keys l.17, l.22. USD via `prep` `M`. Gap: disabled-tag chip path (`tg?.disabled`, l.115-117) has no test.
- 314 tests: PASS on the 5 listed tests (smoke test names at screens-smoke.test.mjs l.261, 271, 279, 293, 301). Made-up data only (`TAGS`, `tx()`, `mtFull()`, l.204-258). Gap: test l.261 asserts labels and tx count "7" and links but no money value, so "KPI row ... (values present)" is only partly proven. Counted as NOT FULLY PROVEN.

Review 315 findings (note in 308 Result): the 315 Result is empty, and the WORKLOG has only "1 major, 5 minor". The fix note lists 5 fixes. Fixes checked in code:
1. Salary card no href: `overview.js:140` PASS.
2. Tag read paged: `overview.js:175-186` PASS.
3. "All tags" to `#settings?tab=tags`: `overview-charts-category.js:125` PASS.
4. `k_fix_h` control-char split: `overview.js:138` PASS.
5. `tag_alt` removed: grep 0 hits PASS.
The review counted 6 findings (1 major + 5 minor), but the fix list has 5 items, so one finding is unaccounted for in the repo. Cannot verify the sixth without the reviewer's list.

Could only be checked in a browser (not done): desktop 4-col and mobile 2x2 layout; the 3+3 "Where it went"/tag grid and pace chart full width; dark and RTL rendering of KPI cards and tag card; focus rings and 44px targets; the loading skeleton; real click drill from a KPI or tag row; comparison against `docs/design/overview-kpis/prototype.html`.

## Re-verification (after coordinator fixes)
**Verdict: PASS** (all criteria proven; browser-only items below remain open; not committed).
- 307 "KPI row below the hero" criterion: amended at `.claude/tasks/307-web-overview-kpi-row.md:21` to the approved design (below hero and "Needs a look", above charts). Code `overview.js:163-164` matches. PASS.
- 315 Result: lists all six findings. 1-5 fixed (see earlier evidence). 6 (no-data KPI state never renders) accepted with no code change. The "sixth unaccounted" gap is closed. PASS.
- 314 follow-up tests: money values asserted at `screens-smoke.test.mjs:278` (`12,345.00`); disabled tag and Disabled chip test at l.284; paged tag read tests at l.295-311 (ranges `[0,1000]` and `[0]`). The "values present" gap is closed. PASS.
- `node --test web/tests/`: 345 pass, 0 fail.

Browser-only items still open: desktop 4-col and mobile 2x2 KPI layout; 3+3 card grid and full-width pace chart; dark and RTL rendering; focus rings and 44px targets; loading skeleton; real drill clicks from KPI and tag rows; visual comparison with `docs/design/overview-kpis/prototype.html`.
