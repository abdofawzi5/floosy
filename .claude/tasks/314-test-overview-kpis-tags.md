# 314 — Tests: Overview KPI row and tag card

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 308
- **Can run in parallel with:** 309, 310, 311, 312, 313 (not with 317: both edit screens-smoke.test.mjs)

## Goal
Cover the new Overview parts with screen-level tests and run the full suite.

## Context (read only these)
- .claude/tasks/301 to 308 (acceptance criteria)
- web/tests/screens-smoke.test.mjs (stubbed db; overview tests near line 210)

## Files touched
web/tests/screens-smoke.test.mjs

## Acceptance criteria
- [ ] Overview renders the KPI row with made-up `v_monthly_totals` rows (values present) and with no previous month (no vs-chip, no error).
- [ ] Tag card: rows with two tags count under both; failing `v_transactions` tag read hides the card and Overview still renders; no tags -> design empty state.
- [ ] Drill link `#transactions?tag=<id>&month=<m>` present.
- [ ] Only made-up data; no real SMS/amounts.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Report tests (317). Fixing production code (report failures in Result, back to executor).

## Result
Added 5 tests in web/tests/screens-smoke.test.mjs (made-up data, before the "review: suggestion line" test): KPI row with four cards, values and drill/subscription links; KPI row without a previous month (no vs-chip, no error); tag card with a two-tag row counted under both tags, overlap note, drill hash `#transactions?tag=t1&month=<m>`; empty state with Manage tags link; failing tag read hides the card while Overview and KPI row render.
Run: `node --test web/tests/` 341 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` 41 OK. No production bug found. Not checked in a browser (stub DOM only).


### Follow-up (gaps from 316)
Added in web/tests/screens-smoke.test.mjs: KPI money values (salary 12,345.00, avg/day 100.00, subs+inst 400.00); disabled tag lists with Disabled chip (enabled tag has none); tagRowsOf paging (1000 then 3 -> ranges [0,1000]; 3 -> [0]). `node --test web/tests/`: 345 pass, 0 fail. No production bug found.
