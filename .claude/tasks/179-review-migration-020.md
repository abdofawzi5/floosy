# 179 — Security review: migration 020

- **Role:** reviewer
- **Complexity:** complex   → model: opus (guard trigger, grants, RLS: security-sensitive)
- **Status:** done
- **Depends on:** 178
- **Can run in parallel with:** none

## Goal
Read-only review of 020 and its live test before it is applied.

## Context (read only these)
- supabase/migrations/020_sms_edits_hidden.sql, supabase/tests/live/020_check.sql
- supabase/migrations/016 (guard), 018 (ingest, v_monthly_totals), 015 (v_transactions)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings listed as critical / major / minor with file:line.
- [ ] Checked: no path lets a client forge `bank_values`, change amount/date/currency/merchant_id, hide a non-SMS row, or reach anything as `anon`.
- [ ] Checked: every reader of `public.transactions` (views, `set_fx_rates`, `ingest`, `delete_statement_batch`, functions in 007/011/013/017) is right with hidden rows; nothing still counts them.
- [ ] Checked: `ingest()` is unchanged and a `--full` resync cannot undo edits, un-hide, overwrite a merchant's `display_name` or create a duplicate merchant (merchants keyed by bank descriptor; `mac-sync/sync.py` sends `merchant_id` from the SMS, never the display name).
- [ ] Checked: `v_transactions` column order kept; dependent views still valid.
- [ ] Checked: MCP server reads (`list_transactions`, `search_transactions`, `edit_manual_transaction`, `set_rate` in mcp-server/server.py) stay correct: hidden rows excluded through `v_transactions`, `edit_manual_transaction` still manual-only, `set_rate` (monthly `fx_rates`) not affected by per-row rate edits.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing any file other than this task file.

## Result
Reviewer (2026-12-01): **Approved.** No critical or major findings. Read-only; no code changed.
Checked against 003/004/007/011/013/015/016/017/018 and mcp-server/server.py; live check 178 (180 assertions, 0 fail) taken as given.
- Forgery: bank_values reset from OLD (or '{}' on insert) before any branch, no insert/update grant (020:100-105, 182). SMS frozen tuple keeps amount/date/currency/merchant/source/statement cols (020:108-114); bank has no grant and is always derived (020:129/135/138). Hide limited to SMS by check (020:91); no hidden insert grant. Nothing granted to anon (003 revoke-all + default privileges; 020 grants authenticated only). Delete stays manual-only (004 owner_delete_manual).
- Readers: v_transactions filters hidden (020:224); v_spending/v_monthly_summary/v_monthly_totals s,f,p/v_month_rates/v_monthly_regret inherit it; v_monthly_totals e CTE (020:260) and v_review join (020:279) filter directly. pending_fx_dates/set_fx_rates still see hidden rows: harmless (only fetch/fill rates, set_fx_rates only touches fx_rate is null, first rate is not an edit 020:142). 014/017/019 read no transactions table. delete_statement_batch statement-only.
- ingest() not redefined; its tx upsert only sets fee_egp when null (018:154-156); guard keeps OLD bank_values; merchants on conflict do nothing (018:129-145), so no undo, un-hide, rename overwrite or duplicate merchant.
- v_transactions: 015 column order kept, edited + bank_values appended after worth_it; v_spending's v.* is frozen from 004 so dependants stay valid.
- MCP: list/search read v_transactions (hidden out); edit_manual_transaction patches with source=eq.manual (server.py:259); set_rate writes fx_rates only.
Findings:
- minor: mcp-server/server.py:428 match_statement_rows reads v_transactions, so a hidden SMS row no longer matches its statement line. Scenario: owner hides a real charge (e.g. reimbursed), later imports that month's statement via MCP; the line shows as new, import_statement_rows adds a statement row, and the charge is back in totals. Already noted in 020:82-83 as open. Fix (follow-up task, not 020): read 'transactions' (owner select granted in 003) instead of 'v_transactions' there; columns id, occurred_at, amount, currency, account_id all exist on the table.
- minor: 020:79-81 subscriptions still built on the Mac from local SMS, so hidden/edited rows still feed detection. Documented shortcut; fine for now.
- minor: 020:293 self-check `like '%sms%'` is weak (any def mentioning sms passes); compare to the full def if it matters. Cosmetic.
