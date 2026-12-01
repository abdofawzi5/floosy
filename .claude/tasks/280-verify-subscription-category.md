# 280 — Verify: stored subscription links and subscription category

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** pending (all checkable criteria pass; owner items listed in Result)
- **Depends on:** 274, 279 (no open critical or major findings)
- **Can run in parallel with:** none

## Goal
Mark every acceptance criterion of tasks 271-279 and 281-285 pass or fail, and run the tests.

## Acceptance criteria
- [ ] Each criterion is marked pass or fail with evidence (file and line, or command output).
- [ ] `node --test web/tests/`, `python3 -I -m unittest discover mcp-server/tests` and `python3 -I -m unittest discover mac-sync/tests` pass.
- [ ] Quoted in Results: the owner's design approval and D7-D12 answers (271), and the apply go-ahead (274).
- [ ] 274's Result shows the 028-030, rls and views checks passing, unchanged monthly spend totals, and auto-linking after a sync (or that item listed as pending).
- [ ] Verdict: pass or fail, with the failing task ids.

## Out of scope
- Fixing anything.

## Result
Verifier, 2026-12-02. Verdict: **PASS on everything checkable; 3 PENDING owner items; no FAIL.**

Tests (run by verifier): `node --test web/tests/` 284 pass, 0 fail; `python3 -I -m unittest discover mcp-server/tests` 58 OK; `python3 -I -m unittest discover mac-sync/tests` OK.

Per task:
- 271 PASS: DESIGN.md records D1-D12 (D7 = R1); `**Approved:**` line present. Owner quotes: "Approve design" (2026-12-02); D7-D12 "approved exactly as proposed (D7 = R1)" (2026-12-01).
- 272 PASS: 028 live; `028 PASS: 74 assertions, 0 FAIL` (274 Result).
- 273 PASS: reviewer approved, 0 critical/major; minors fixed (272 follow-up).
- 274 PASS with PENDING: 028/029/030 checks passed live (74/53/10 assertions); counts 5110/5110, md5 of v_transactions category+amount and v_monthly_totals unchanged; 38 rows auto-linked. Go-ahead quote: "Yes, apply". Security advisors: nothing new. PENDING: rls_check.sql, views_check.sql (owner runs in SQL editor); post-sync auto-link check (next Mac sync).
- 275 PASS: 58 MCP tests incl. category_id and set_transaction_subscription. Note: 275 reports a stale pre-existing `mcp-server/test_write_tools.py` (outside the discover path) failing; not part of the required run.
- 276 PASS: matchLinks(subs, links, linkedTx) uses stored links; all 3 callers pass the 3rd arg (overview-calc.js:25, review-missing-calc.js:12, subscriptions.js:160).
- 277 PASS: link dialog category, D7/D8 hints; smoke tests. Browser check PENDING.
- 278 PASS: tests present and green (284 / 58).
- 279 PENDING (record gap): review ran per WORKLOG (0 critical, 1 major D8 notice, 3 minor), executor fixed (284 pass), but the task file still says Status todo with empty Result, and no re-review is logged. Reviewer must write 279's Result and confirm the major is closed.
- 281 PASS: 029 live, 53 assertions.
- 282 PASS: 030 live, 10 assertions, views unchanged.
- 283 PASS: linkedCharges, subCategory chip, linkId passed (subscriptions.js:77, review-missing.js:102). Browser PENDING.
- 284 PASS: subscription-charges linkId filter; subscription-charges tests 4/4.
- 285 PASS: transaction dialog Subscription field; smoke tests. Browser PENDING.

Failing task ids: none. PENDING: 279 record/re-review, rls_check/views_check, browser checks, post-sync auto-link.
