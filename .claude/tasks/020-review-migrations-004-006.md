# 020 — Security review: migrations 004–007, the rate fetch and their tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus
- **Status:** done (review: approve to apply, follow-ups listed)
- **Depends on:** 018, 019, 044
- **Can run in parallel with:** 023, 024

## Goal
Read-only security and correctness review of 004–007 and the `sync.py` rate fetch before they are applied to the live DB.

## Context (read only these)
- `supabase/migrations/001_schema.sql` … `007_fx_sync_rpcs.sql`
- `mac-sync/sync.py` (the rate fetch part), `mac-sync/tests/test_fx.py`
- `supabase/tests/rls_check.sql`, `supabase/tests/views_check.sql`, and the Results of 018 and 019
- Tasks 015–017, 043, 044 (design)

## Acceptance criteria
- [ ] Findings in Result as critical / major / minor, each with file:line.
- [ ] Checked explicitly: SMS rows cannot have amount, date, kind, currency, merchant, account or source changed by the owner; manual rows cannot pose as SMS rows; no delete on categories, tags, settings or fx_rates; anon reads and writes nothing new; every new view is `security_invoker`; `set_category_tag` and `transactions_guard` have fixed `search_path` and no definer rights; no new security-definer function is callable by authenticated; `ingest()` and `merchant_categories()` are untouched and the sync path still works (generated `sms_id` FK, `source` default); no default privilege reopened; grants re-applied on recreated views.
- [ ] Rate fetch: only the date and currency pair leave the Mac (URL only, generic User-Agent, no cookies, no user data); HTTPS only; the response is parsed as JSON and range-checked before it is sent on; a failure leaves rows pending and does not stop the SMS sync; the new RPCs are token-gated, fail closed, have `search_path = ''`, are anon only, and cannot overwrite `manual` rates.
- [ ] Verdict: approve to apply, or back to 015/016/017/043/044 with the critical findings.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->

## Notes from 016 (2026-11-28), check these
- The category update policy requires `name_ar`. A live category that is not in the seed list has no `name_ar`, so the owner cannot edit it in the app. Decide: relax the policy (allow null, UI falls back to the EN name) or backfill every live row.
- Categories that ingest() seeds after 005 get no `name_ar`, icon or colour. Check whether the `sync.py` seed list needs these fields.
- The migration fails if any live category has a budget <= 0. Check before 021.

## Result (reviewer, 2026-11-28)
**Verdict: approve to apply (021 may proceed).** No critical or high finding. Before 021, run 018's pre-check: `budgets_le_zero` must be 0 (or 005 fails) and `token_row_ok` must be true. The findings below are follow-ups and do not block the apply.

Checked and OK: SMS rows cannot change amount, date, kind, currency, merchant, account or source. Column grants and `transactions_guard` both block it, and the guard allows only fx_rate/fx_source changes, so set_fx_rates passes. Manual rows cannot pose as SMS rows: `id` and `source` are not updatable, the insert policy forces source='manual', `cash_expense_manual` and `manual_shape` apply, and the `sms_id` FK is generated. Nothing can be deleted on categories, tags, settings or fx_rates. Anon has nothing new except the two token RPCs. Every new view is security_invoker, and the grants are re-applied (004:161, 006:62; 005 uses create or replace). `set_category_tag`, `transactions_guard` and `touch_updated_at` have `search_path = ''` and no definer rights. The new definer RPCs are anon only, fail closed, use `search_path = ''` with qualified names, and keep manual rates. ingest() and merchant_categories() are untouched by 004-007. The rate fetch sends only date and currency in the URL path: no query, body or cookies, HTTPS URLs, JSON parsed and range-checked. A failure prints one line and leaves the rows pending. The 13 tests in test_fx.py pass.

### Medium
1. `mac-sync/sync.py:111` with `007_fx_sync_rpcs.sql:25-37`: the currency API has no data before 2024-03-02 (checked: `@2024-03-01` gives 404, `@2024-03-02` gives 200). Foreign rows and USD months before that date stay pending forever. They are out of every total, and every sync asks for them again, with 2 HTTP requests per date. Fix: in the app, let the owner set a manual rate (the fx_rate grant exists). Have pending_fx_dates or fill_rates skip days before 2024-03-02 and show them as "needs manual rate".
2. `mac-sync/sync.py:131-133` and `:145-150`: `http.client.IncompleteRead` and other `HTTPException`s are not OSError, so they escape fetch_rate/fx_rpc. Result: a traceback and a non-zero exit after the SMS sync. The data is safe, because state is saved first (line 220). Fix: catch `Exception` in fetch_rate and fx_rpc, or wrap `fill_rates(cfg)` at lines 207 and 221 in `try/except Exception`.
3. `mac-sync/sync.py:163-170`: there is no time budget. A blackholed network costs 2 x 10 s per pending pair, so 300 pending dates can stall the run about 100 min, and a scheduled sync can overlap. Fix: stop fetching after the first pair where both URLs fail with a network error, or cap the total time.
4. `005_categories_tags.sql:112-114` (016 note): this is not a hard lock-out. An update that also sets `name_ar` passes, so the edit form must always require and send the AR name. On a fresh DB, ingest() seeds after 005, so every category gets null name_ar, icon 'card' and colour null (grey). Fix: allow `name_ar is null or (btrim(name_ar) <> '' and char_length(name_ar) <= 40)` in the with check, with the UI falling back to `name`, or make the AR field required in task 036. This is needed before 036, not before 021.

### Low
5. `sync.py:129-131`: urlopen follows redirects, including https to http. A redirect would expose the date and currency and let a MITM inject a plausible rate. Fix: check that `r.geturl()` starts with `https://`, or use an opener that refuses non-https redirects.
6. `sync.py:129`: the User-Agent `floosy-sync` is a unique, project-specific string that lets the CDN link requests across IPs. The criterion says generic. Fix: use a generic UA, e.g. `Mozilla/5.0`.
7. `sync.py:119`: `float()` accepts JSON `true` (1.0, which passes the inclusive USD lower bound 1) and numeric strings. Fix: require `isinstance(v, (int, float)) and not isinstance(v, bool)`.
8. `005_categories_tags.sql:158-161`: the future-remove branch runs the update before the delete. A row with `since > today` (possible through the direct insert grant at 005:102) gets `until = today < since`, which violates the check, so the call raises. Fix: run the `since >= v_today` delete first, then the update.
9. `005_categories_tags.sql:128`: a direct insert into category_tags skips the disabled-tag check that set_category_tag (143) and the transaction_tags policy (124) apply. Fix: add the same `exists (... not g.disabled)` to the category_tags insert policy.
10. `004_cash_usd.sql:84-87`: a cash expense can take any `category_override`, including salary/cash/transfer types. It then drops out of v_spending (114) without warning. Fix: add `exists (select 1 from public.categories c where c.id = category_override and c.type in ('expense','installment'))` to the policy.
11. `004_cash_usd.sql:20, 42`: `description` (and 003's `note`) has no length cap. It is owner-only, so the risk is small. Fix: `check (char_length(description) <= 200)`.
12. `004_cash_usd.sql:21` and `006:19`: a hand-set `fx_rate` or `egp_per_unit` has only the `> 0` check. A typo (5000 for 50) inflates the totals 100x. Fix: validate in the app with the same bounds as set_fx_rates, or add a table check.
13. `004_cash_usd.sql:140-144` and `007:27`: foreign-currency atm/xfer/salary rows are never listed as pending and are dropped from cash_withdrawn_egp etc. (`currency='EGP'` filter). Fix: sum `amount_egp` in the `f` CTE and add these kinds to pending_fx_dates, if foreign ATM use happens.
14. `004_cash_usd.sql:119` and `:130`: `foreign_egp` nets refunds in v_monthly_summary but counts charges only in v_monthly_totals. The same name has two meanings. Fix: rename one or document it in DATA-MODEL.
15. `007_fx_sync_rpcs.sql:27`: 'declined' rows are fetched but never used (rate_pending excludes them), which wastes calls. Fix: drop 'declined' from the list, or accept it.
16. `007_fx_sync_rpcs.sql:15-38`: this is new read access for the token holder: the currencies and dates of foreign spending, and the months with activity. It is acceptable, but note it in ARCHITECTURE. Fetching per date also tells jsDelivr/Cloudflare, together with the Mac's IP, on which days foreign spending happened. That is inherent in a per-day fetch.

Not checked: the live DB (no calls). The CDN was hit only for 4 fixed sample dates to confirm the API start date, with no user data. 008 was reviewed only where 007 copies its token check.
