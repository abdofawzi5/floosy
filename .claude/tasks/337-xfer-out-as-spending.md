# 337 — Outgoing transfer counts as spending when the owner categorised or tagged it

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing). DB views every total depends on, plus web.
- **Status:** done (032 applied 2026-12-06; dry run on live and live/032_check.sql pass, 8 assertions; full views_check.sql not run)
- **Depends on:** none (031 is the last migration)
- **Can run in parallel with:** none (touches `v_transactions`, `v_spending`, `v_monthly_totals`, `web/tx-row.js`, `web/screens/transactions.js`)

## Goal
Owner-approved rule: an `xfer_out` row is spending when the owner set **either**
(a) `transactions.category_override is not null and category_override <> 'transfer_out'`, **or**
(b) at least one row in `public.transaction_tags` for it (hand-added tag; inherited category, range or account tags do NOT count).
Then its `amount_egp` counts in `spend_amount` like a charge, and the row counts under its category in every spending view and web total. Otherwise `xfer_out` stays non-spending, as today.

## Decided by the planner (do not re-decide)
1. **One place for the rule:** new migration `supabase/migrations/032_xfer_out_spending.sql`. It redefines `v_transactions` (030's body), the only place the rule lives. The web and MCP read the result. They never repeat the rule.
2. `v_transactions`:
   - Compute `is_spend` once in a lateral: `kind in ('charge','refund','cash_expense') or (kind = 'xfer_out' and ((category_override is not null and category_override <> 'transfer_out') or exists (select 1 from public.transaction_tags where transaction_id = t.id)))`.
   - `spend_amount`: `amount_egp` for `charge`, `cash_expense` and spending `xfer_out`. `-amount_egp` for `refund`. Otherwise 0. A pending foreign spending `xfer_out` gives null, like a charge.
   - Append **one** column at the end: `is_spend boolean`. `create or replace` only allows appending. Same columns, same order as 030 before it.
   - Category precedence does not change. With (a) the override wins already. With (b) only, the category stays `transfer_out`.
3. `v_spending` (004: `v.*`, frozen column list; filter `spend_amount <> 0 and c.type in ('expense','installment')`):
   - `transfer_out` and other non-expense categories have type `transfer` (or `cash`/`income`), so they are filtered out today. Change the filter to `v.spend_amount <> 0 and (c.type in ('expense','installment') or v.kind = 'xfer_out')`. Then a tagged-only transfer counts under `transfer_out`. A transfer overridden to any category counts under that category.
   - Recreate it with an **explicit column list** that equals the current frozen one (check `information_schema.columns` for `v_spending` on the live DB first). `v.*` would now pull `is_spend` in before `category_name` and `create or replace` fails. Appending `is_spend` at the very end is allowed if useful.
   - Dependents (`v_monthly_summary`, `v_monthly_totals`, `v_month_rates`) then follow with no change of their own, except item 4.
4. `v_monthly_totals` (latest body: 020): keep every column and its order.
   - `spent_egp` gains spending transfers automatically via `v_spending`.
   - Append `transfers_spent_egp` = `sum(spend_amount) filter (where kind='xfer_out')` from `s`. The identity becomes `spent_egp = card_egp + foreign_egp + cash_spent_egp + transfers_spent_egp - refunds_egp`. Update the comment that states it.
   - `transfers_out_egp` (CTE `f`) counts only `xfer_out` rows with `not is_spend`. A transfer is then never counted twice in the overview money-flow numbers. See open question Q1.
5. Views that need **no** SQL change. Each reads `spend_amount` or `v_spending`, so the change reaches it on its own:
   - `v_monthly_summary`, `v_month_rates`, `v_merchants` (024), `v_accounts` (027).
   - `v_monthly_regret` (013) stays `kind in ('charge','cash_expense')`. See open question Q2.
   - `v_review` (025) counts `kind='charge'` per merchant for review. It is not a spending total. Leave it.
6. Web: read the flag. Never re-derive the rule.
   - `web/tx-row.js:38` → `const spend = x.is_spend ?? EXPENSE.includes(x.kind);`. The fallback covers callers whose rows do not come from `v_transactions`. Keep `EXPENSE` exported for that fallback.
   - `web/screens/transactions.js:50` "Expenses" filter `q.in('kind', EXPENSE)` → `q.eq('is_spend', true)`. Drop the `EXPENSE` import if it becomes unused. `MOVING` (line 30, filter `mov`) stays as is. A spending transfer then shows under both "Moving" and "Expenses", and that is accepted.
   - Already correct via `spend_amount` / `v_spending`, so no change: `web/screens/overview.js` (179, 208, 210), `report.js` (59, `.neq('spend_amount',0)`), `transactions.js` sums (78, 125), `breakdown-calc.js`, `overview-calc.js`, `unusual-calc.js`, `left-today.js`, `report-calc.js`.
   - Not spending totals, so leave them: `rating.js` `SPEND_KINDS`, `checkin.js:56`, `checkin-prompt.js:23`, `checkin-calc.js` (check-in cards, see Q2), `cash-check.js`, `sub-watch.js`, `data.js:94`, `subscription-charges.js`, `review-missing.js`, `sub-amount-suggest-calc.js`, `sub-links-calc.js` (subscription charge logic), `dialogs/manual-transaction.js` `SPENDING`/`KINDS` (which kinds require a category on add).
7. MCP (`mcp-server/server.py`): `month_totals` (127-128) and `letter_inputs` (346-354) read `v_monthly_totals` / `v_monthly_summary` / `v_monthly_regret`. They follow automatically. No code change. Update the tool description only if it says that transfers are not spending.
8. `mac-sync/analyze.py` (local HTML report from chat.db, no overrides or tags): out of scope.
9. Grants: restate `grant select ... to authenticated` for every recreated view (as 030 and 027 do). `security_invoker = true` stays. No RLS or `ingest()` change.

## Context (read only these)
- `supabase/migrations/030_v_transactions_sub_category.sql` (current `v_transactions`)
- `supabase/migrations/004_cash_usd.sql` lines 119-135 (`v_spending`, `v_monthly_summary`)
- `supabase/migrations/020_sms_edits_hidden.sql` lines 225-265 (current `v_monthly_totals`)
- `supabase/migrations/006_settings_fx_rates.sql` line 51 (`v_month_rates` depends on `v_monthly_totals`)
- `supabase/tests/views_check.sql`, `supabase/tests/live/030_check.sql` (pattern for a live check)
- `web/tx-row.js`, `web/screens/transactions.js`
- `docs/ARCHITECTURE.md` lines 61, 88, 102 (spending rules, `v_spending`)
- Run `graphify query "<question>"` before grepping or reading other source. Read raw files only for lines the graph located.

## Acceptance criteria
- [ ] New file `supabase/migrations/032_xfer_out_spending.sql`. No applied migration is edited. Header comment says what changed and why, as 030 does.
- [ ] `v_transactions` keeps 030's columns in the same order and appends exactly `is_spend` at the end.
- [ ] `supabase/tests/views_check.sql` gains cases with made-up data (no real SMS, amounts or card numbers). All pass:
  - [ ] `xfer_out` with no override and no tags: `is_spend = false`, `spend_amount = 0`. Not in `v_spending`. Counted in `transfers_out_egp`.
  - [ ] `xfer_out` with `category_override = 'transfer_out'`: same as above (non-spending).
  - [ ] `xfer_out` with `category_override = 'food'`: `is_spend = true`, `spend_amount = amount_egp`. In `v_spending` and `v_monthly_summary` under `food`. Inside `spent_egp` and `transfers_spent_egp`. Not in `transfers_out_egp`.
  - [ ] `xfer_out` with no override and one row in `transaction_tags`: `is_spend = true`. Counted under `transfer_out` in `v_spending` / `v_monthly_summary`.
  - [ ] `xfer_out` with only an inherited tag (a `category_tags` row for `transfer_out`, a `tag_ranges` row covering its date, or an `account_tags` row for its account): `is_spend = false`, `spend_amount = 0`.
  - [ ] Foreign-currency spending `xfer_out` with no rate: `spend_amount` is null and `rate_pending` is true, like a charge.
  - [ ] `charge`, `refund`, `cash_expense`, `atm`, `xfer_in` keep today's `spend_amount`. `is_spend` is true for the first three and false for the rest.
  - [ ] `spent_egp = coalesce(card_egp,0) + coalesce(foreign_egp,0) + coalesce(cash_spent_egp,0) + coalesce(transfers_spent_egp,0) - coalesce(refunds_egp,0)` for the test month.
  - [ ] `v_merchants.spent_egp` and `v_accounts.spent_egp` include the spending transfer.
- [ ] `supabase/tests/rls_check.sql` still passes. Every recreated view keeps `security_invoker` and `select` to `authenticated` only, with no `anon`.
- [ ] Live check `supabase/tests/live/032_check.sql` (read-only selects) for after applying: column order of `v_transactions`, `v_spending` and `v_monthly_totals` unchanged except the appended columns. No `xfer_out` with `is_spend = false` has `spend_amount <> 0`.
- [ ] Web: `txRow` uses `x.is_spend` when present, with a fallback to the kind list. The Transactions "Expenses" filter uses `is_spend`. No web file repeats the override/tag rule.
- [ ] `web/tests/`: a test that `txRow` shows an `xfer_out` row with `is_spend: true` as spending (category chip, spend styling) and one with `is_spend: false` as a transfer. The smoke test covers the "Expenses" filter sending `is_spend=eq.true`.
- [ ] `docs/ARCHITECTURE.md`: the lines that list spending kinds (61, 88, 102 area) state the new rule and `is_spend`. Add one Decisions line dated today.
- [ ] Migration is **not applied** by this task. The main session applies it with `apply_migration` after review, with the owner's go-ahead (as for 030).
- [ ] Tests pass: `node --test web/tests/` · `python3 -I -m unittest discover mac-sync/tests` · `supabase/tests/views_check.sql` and `supabase/tests/rls_check.sql`.

## Open questions for the owner (defaults above apply if not answered)
- **Q1:** Should a spending transfer leave `transfers_out_egp` (default: yes, it moves to `transfers_spent_egp`, so nothing is counted twice)? Or should `transfers_out_egp` keep every outgoing transfer?
- **Q2:** Should spending transfers also get check-in rating cards and count in `v_monthly_regret`? Default: no, so this task does not change check-in. That would be a follow-up task: change `SPEND_KINDS` users to `is_spend`, and `v_monthly_regret` to `is_spend and kind <> 'refund'`.
- **Q3:** Does removing the last hand tag (or the override) make the transfer non-spending again? Default: yes, the view computes it live and nothing is stored.

## Out of scope
- `ingest()`, RLS policies, grants beyond restating them, the sync token, `transactions_guard()`.
- `mac-sync/analyze.py`, `mac-sync/parse.py`, check-in and rating (Q2), subscription detection.
- Any new UI or control. The transaction detail dialog already sets the category and tags.

## Result
Executor (opus), defaults Q1–Q3 used.

Files:
- `supabase/migrations/032_xfer_out_spending.sql` (new, not applied): `v_transactions` = 030's body + lateral `sp.is_spend` (rule lives only here; `coalesce(category_override,'transfer_out') <> 'transfer_out'` keeps it non-null) + `is_spend` appended; `spend_amount` = `-amount_egp` for refund, `amount_egp` when `is_spend`, else 0. `v_spending` recreated with its explicit frozen column list and filter `... or v.kind = 'xfer_out'` (is_spend not appended, not needed). `v_monthly_totals` = 020's body + `transfers_spent_egp` appended; `transfers_out_egp` filters `not is_spend`. Grants restated, `security_invoker` kept.
- `supabase/tests/views_check.sql`: embeds 032 verbatim (section 1c, skipped when live; `check_embed.py ../views_check.sql 032_xfer_out_spending.sql` → IDENTICAL). New month 2000-08 made-up fixtures and 18 checks covering every acceptance case (plain, override transfer_out, override expense, hand tag, inherited category/range/account tags, pending USD, other kinds, v_spending/v_monthly_summary, spent/transfers_spent/transfers_out, identity, v_merchants, v_accounts, Q3 tag removal). Existing fixtures `zztest-v-xout` and `zztest-v-fl-xout` lost their `zz_test_xfer` override (with it they would now be spending); existing expectations unchanged.
- `supabase/tests/live/032_check.sql` (new) + README line: read-only, after apply: column order of the three views, security_invoker, grants (authenticated yes, anon no), no non-spending xfer_out with spend_amount <> 0, is_spend never null, spent_egp identity in every month.
- `web/tx-row.js`: `spend = x.is_spend ?? EXPENSE.includes(x.kind)`. `web/screens/transactions.js`: Expenses filter `q.eq('is_spend', true)`, `EXPENSE` import dropped.
- Tests: `web/tests/shared-components.test.mjs` (txRow with is_spend true/false/absent), `web/tests/screens-smoke.test.mjs` (Expenses filter sends `eq is_spend true`, no kind list).
- `docs/ARCHITECTURE.md`: 032 line, v_spending line, Decisions line 2026-12-06.
- MCP `server.py`: no text says transfers are not spending → no change.

Checked: `node --test web/tests/` 409 pass 0 fail; `python3 -I -m unittest discover mac-sync/tests` 41 OK; embed byte-identical. NOT run: `views_check.sql`, `rls_check.sql`, `live/032_check.sql` (no DB access from this agent; Supabase MCP not available to it). The live `information_schema.columns` check of `v_spending` could not be run for the same reason; the column list was derived from migrations (004 `t.*` = 001 columns + 004 additions, as 013 lists them; no later migration recreates `v_spending`). `create or replace` fails loudly if it differs, and `032_check.sql` asserts it.

Left / notes:
- Main session: run `views_check.sql` (embeds 032 inside a rolled-back transaction) and `rls_check.sql` before `apply_migration`, then `live/032_check.sql` after.
- Risk: any live `xfer_out` already overridden to a non-`transfer_out` category (e.g. a transfer-type category) becomes spending on apply. Worth a count before applying: `select category_override, count(*) from transactions where kind='xfer_out' and category_override is not null and category_override <> 'transfer_out' group by 1`.

- Copy: `h_xfer_out` hint (EN + AR) in `web/dialogs/manual-transaction.js` reworded to the spending-once-categorised/tagged wording; `node --test web/tests/` 409 pass, 0 fail.
- Follow-up (executor, 2026-12-06): `web/screens/report.js` COLS now ends `,is_spend` so txRow no longer falls back to kind for xfer_out in the report; new test `report: the read selects is_spend...` in `web/tests/screens-smoke.test.mjs`; `node --test web/tests/` 410 pass, 0 fail. Not committed.

## Review (reviewer, 2026-12-06)
Verdict: Approved. No critical or major findings.
Checked: v_transactions vs 030 (identical but spend_amount via is_spend + appended column; refund branch kept first), v_spending vs 004 (column list equal, filter widened only for xfer_out), v_monthly_totals vs 020 (only transfers_out_egp filter, transfers_spent_egp appended), web diff, ARCHITECTURE, tests (node 409 pass, embed IDENTICAL).
Minor:
1. A transfer overridden to a non-expense category (cash, salary, transfer_in, income type) now counts as spending, since v_spending lets any xfer_out in. Matches the plan ("overridden to any category"); say so to the owner.
2. web/dialogs/manual-transaction.js h_xfer_out hint ("Money moving out. Not an expense.") is now not always true. Copy only.
3. Spending transfers get no check-in cards and are not in v_monthly_regret (Q2 default). Inconsistency vs spent_egp is intended; follow-up task if wanted.
4. 032 header says "NOT APPLIED" - stale once applied (as 030's pattern, ignore).
