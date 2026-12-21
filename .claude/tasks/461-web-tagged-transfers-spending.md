# 461 — Web: tagged outgoing transfers count in report and overview tag/category charts

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none (032 already makes spend_amount non-zero for spending xfer_out; 037 only widens which rows that is)
- **Can run in parallel with:** 459, 460, 462

## Goal
`isSpending()` in `web/src/services/breakdownCalc.ts` mirrors v_spending exactly: non-zero EGP spend_amount and
(an expense/installment category **or** `kind = 'xfer_out'`). spend_amount is only non-zero on an xfer_out when
v_transactions says is_spend, so no extra flag is needed. Today the report and the overview tag chart drop tagged
transfers because their category is `transfer_out`.

## Context (read only these)
- web/src/services/breakdownCalc.ts (isSpending), web/src/services/reportCalc.ts (CalcRow, select)
- web/src/services/overviewCategoryView.ts (tagItems), web/src/services/overviewChartsData.ts (TagRow and its select at line ~21)
- web/src/services/reportData.ts (COLS already has `kind`)
- supabase/migrations/032_xfer_out_spending.sql, v_spending filter (the rule to mirror)
- Existing tests next to these files (`*.test.ts`)

## Plan
1. isSpending takes `Pick<Transaction, 'spend_amount' | 'category_id' | 'kind'>`; returns true for `kind === 'xfer_out'`
   with a non-zero amount, else the current category-type check. Update its comment (mirrors v_spending, 032).
2. Add `kind` to `CalcRow` (reportCalc) and `TagRow` (overviewChartsData) and to the overview tag-rows select
   (`spend_amount,category_id,tag_ids,kind`).
3. Unit tests: a tagged xfer_out (category `transfer_out`, spend_amount > 0) counts in `select()` and `tagItems()`;
   an xfer_out with spend_amount 0 does not; a charge with an income-type category still does not.

## Decision per place that filters by kind (owner: "everywhere expenses are counted")
Changed (expense totals): report (reportCalc.select), overview tag chart (tagItems). Already right via the DB:
overview category chart and KPIs (v_spending, v_monthly_totals), transaction list and report day list (is_spend).
Left on SPEND_KINDS, with why (they are rating flows, not totals):
- checkinService/checkinCalc.cardOrder and overviewInsightsBData.fetchPromptRows: the weekly check-in rates card
  purchases (worth it or not). The prompt count must equal the check-in card count. A transfer is not a purchase to rate.
- TransactionDetail worth-it control (SPEND_KINDS) and v_monthly_regret: same rating flow.
- TransactionDetail NOT_SPEND: picks which category list the edit form offers; not a total.
Write this list in Result so the reviewer can check it.

## Acceptance criteria
- [ ] isSpending returns true for an xfer_out with non-zero spend_amount and category `transfer_out`; false when spend_amount is 0 or null.
- [ ] Report totals and tag ranking include a tagged transfer (unit test on `select` + `breakdown`).
- [ ] Overview tag chart includes it (unit test on `tagItems`); the tag rows query selects `kind`.
- [ ] SPEND_KINDS users listed above are unchanged; Result states why.
- [ ] `npm --prefix web run typecheck`, `lint` and `test` pass.

## Out of scope
- Any migration or SQL. Check-in, worth-it, regret. mac-sync/analyze.py (local report).

## Result
Files: web/src/services/{breakdownCalc,reportCalc,overviewChartsData}.ts and tests breakdownCalc/reportCalc/overviewCategoryView `.test.ts`.
- isSpending now true for kind xfer_out with non-zero spend_amount; null/0 still false. CalcRow and TagRow carry `kind`; tag-rows select adds `kind`.
- Changed (expense totals): reportCalc.select, overview tagItems. Already right via DB: overview category chart, KPIs, transaction list, report day list.
- Left on SPEND_KINDS (rating flows, not totals): checkinCalc.cardOrder, overviewInsightsBData.fetchPromptRows (prompt count must equal check-in card count; a transfer is not a purchase to rate), TransactionDetail worth-it control and v_monthly_regret (same), TransactionDetail NOT_SPEND (picks the edit form's category list).
- Checked: typecheck, lint, test (1616) pass.


### Verifier verdict (2026-12-21): PASS
Evidence: typecheck clean, lint clean, vitest 139 files / 1635 tests pass, full e2e 331 passed 0 failed. Screenshots (EN/AR, one inherited + one removed tag): /private/tmp/claude-503/s/074321502032/scratchpad/shot/tx-en.png, tx-ar.png. Not verified: SQL beyond the main session's live runs (17/17 RLS, 38/38 views); both SQL files not run end to end; real category_id of live transfer rows for the Transfers-out link.
