# 458 — Report: single-day list shows the real amount of non-spend rows

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 457 (done, committed a597b9c)
- **Can run in parallel with:** none

## Goal
In the one-day Report list ("Transactions on {day}"), non-spend rows (salary, transfers, declined…) show "EGP 0.00" because `toItem` in `web/src/services/reportView.ts` (~line 121) uses `-Number(r.spend_amount)`, which is 0 for them. Show each non-spend row's real signed amount (muted, as today). Found by verifier 456.

## Context (read only these)
- `web/src/services/reportView.ts` — `buildReport`, day list (~lines 92-97), `toItem` (~110-123).
- `web/src/services/checkinCard.ts` — existing `signedAmountEgp(r)` (kind + `amount_egp ?? amount`): reuse it, don't write a new one.
- `web/src/services/reportCalc.ts` — `toUsd`.

## Acceptance criteria
- [ ] Spend rows keep `amount = -spend_amount` (unchanged).
- [ ] Non-spend rows show their signed EGP amount (`signedAmountEgp`): e.g. a salary of 900 shows +900, a transfer out shows a negative amount.
- [ ] A declined row shows its attempted amount muted, without counting it as money moved (follow what the Transactions list does for declined; if it shows the amount, do the same).
- [ ] USD mode: non-spend rows with a non-zero amount are converted with the month rate; with no rate the row stays listed and its amount shows in EGP is NOT acceptable — show it converted when a rate exists, otherwise keep the row and show "—" or the existing no-rate treatment (pick the smallest that matches the Transactions page).
- [ ] Unit tests (one `expect` each): salary amount, transfer-out sign, USD conversion of a non-spend row. e2e `web/e2e/report-overview-drill.spec.ts`: the salary row shows its amount (made-up data only).
- [ ] Tests pass: `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run test && npm --prefix web run e2e`

## Out of scope
- KPIs, charts, ranks (spending only, unchanged). Any DB change.

## Result
Files: web/src/services/reportView.ts (toItem: non-spend row amount = real EGP amount, + for salary/xfer_in/refund, - otherwise; USD converts with month rate, null when no rate), web/src/services/transactionRow.ts (export MONEY_IN), web/src/components/TxRow.tsx (amount may be null, shows a dash), web/src/features/report/ReportBiggest.tsx (dash in accessible label), reportView.test.ts (+4 tests), e2e report-overview-drill.spec.ts (+1).
Declined row: shows attempted amount as negative, muted (not struck, unlike Transactions); no KPI effect. USD no rate: row stays listed, amount shows a dash.
Did not reuse signedAmountEgp: it makes refund negative and transfer out positive, which fails the criteria; used MONEY_IN from transactionRow instead.
Checks: typecheck, lint clean; vitest 1610 passed; e2e 261 passed.
