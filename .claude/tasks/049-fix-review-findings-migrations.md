# 049 — Fix 020 review findings in migrations 004–007 (before first apply)

- **Role:** executor
- **Complexity:** complex   → model: opus (RLS policies, grants, view maths)
- **Status:** done
- **Depends on:** 020 (review), 046 (review)
- **Can run in parallel with:** 050 (`mac-sync/` only)

## Why
Review 020 approved applying, and the user chose to fix the findings first (2026-11-28). None of 004–007 is applied, so **edit those files in place**. Do not add new migration files and do not touch 008. The test scripts embed the migrations, so they are re-synced in 051, not here.

Live facts, counts only: 176 foreign rows in 3 currencies. 33 of them predate 2024-03-02, when the rate API starts. 20 foreign rows are `xfer_out` and 15 are `declined`.

## Do (finding numbers are from 020's Result)
1. **#4 name_ar:** allow a null `name_ar` in the category update/insert with-check (blank stays invalid: null or non-blank). The UI falls back to the EN name. Note this in 036.
2. **#8 set_category_tag remove+future:** delete first, then update, so a row with `since > today` cannot break `since <= until`.
3. **#9 category_tags insert policy:** add the same "tag not disabled" check as `transaction_tags`.
4. **#10 manual cash category:** `owner_insert_manual` (and the update with-check) must require a category of type expense or installment.
5. **#11 length caps:** `char_length(description) <= 200`. Leave 003's `note` alone (003 is applied), and note it as a later follow-up.
6. **#13 foreign flows:**
   - Foreign `xfer_out`, `atm` and `salary` rows need an EGP value. They count in their flow totals (`transfers_out_egp`, `cash_withdrawn_egp`, `salary_egp`, `card_repayments_egp`) using `amount_egp`, and they are listed as pending in `pending_fx_dates` until they have a rate.
   - Pending flow rows count in `foreign_pending_count`/`foreign_pending`. Spending totals are unchanged.
   - Keep the rule that amounts in different currencies are never summed.
7. **#15:** `pending_fx_dates` excludes `declined` rows.
8. **#1 (DB side):** `pending_fx_dates` excludes days before `2024-03-02`, the rate API's first day. Those rows stay pending for a hand-entered rate. Put the date in one clearly named place in 007 with a comment.
9. **#14:** rename so that one name never means two things. Either rename `v_monthly_summary.foreign_egp` to `foreign_net_egp`, or document it. Prefer the rename, and update DESIGN.md and tasks 028/030 to match.
10. **#16:** add one line to `docs/ARCHITECTURE.md` (Security/Privacy): the rate fetch reveals to the CDN, with the Mac's IP, which days had foreign activity.

## Acceptance criteria
- [ ] Each item above is done in 004–007, or is explained in Result if it was deliberately left.
- [ ] 001–003 and 008 are untouched, there are no new migration files and no live DB call.
- [ ] By reading: no sum across currencies; the spending identity still holds; and the flow totals now include rated foreign rows.
- [ ] Result lists every behaviour change that the 051 tests must cover.

## Result (executor, 2026-11-28)
All 10 items are done. 004, 005 and 007 were edited in place. 006 needed no change. There are no new migration files, 001-003 and 008 are untouched (`git diff` is empty for them), and no DB was called. No local Postgres exists, so the SQL was checked by reading only. 051 runs it for the first time.

Files: `supabase/migrations/004_cash_usd.sql`, `005_categories_tags.sql`, `007_fx_sync_rpcs.sql`, `docs/ARCHITECTURE.md` (Security), `docs/design/dashboard/DESIGN.md` (item 6), `.claude/tasks/028-web-overview.md`, `030-web-overview-category-charts.md`, `036-web-settings-categories-tags.md`.

1. #4: the categories `owner_insert` and `owner_update` with-check now use `name_ar is null or (btrim(name_ar) <> '' and char_length(name_ar) <= 40)`. 036 has a note about the EN fallback.
2. #8: in `set_category_tag`, the remove/future branch deletes the `since >= today` rows first, then sets `until = today`.
3. #9: the `category_tags` `owner_insert` policy now requires `exists (tag ... not g.disabled)`.
4. #10: `owner_insert_manual` requires a `category_override` of type expense or installment. 003's `owner_update` is not edited. Instead, 004 adds a restrictive update policy `manual_spending_category` that is ANDed with it: `source <> 'manual' or <category is expense/installment>`.
5. #11: `description` has `check (char_length(description) <= 200)`. Follow-up: 003's `note` still has no cap, and that needs a new migration later.
6. #13: `rate_pending` is now `currency <> 'EGP' and amount_egp is null and kind <> 'declined'`, in both 004 and 005's `v_transactions`. The `f` CTE in `v_monthly_totals` sums `amount_egp` per flow kind with no currency filter. EGP rows have `amount_egp = amount`, and a pending row is null, so `sum` skips it. Pending flow rows are counted in `foreign_pending_count` and `foreign_pending`. Spending is unchanged: a flow row has `spend_amount = 0`, so it is never in `v_spending`. xfer_in is covered the same way as the others.
7. #15: `pending_fx_dates` uses `kind <> 'declined'`.
8. #1: `pending_fx_dates` has `api_first_day constant date := '2024-03-02'` with a comment. The whole union is filtered by `q.day >= api_first_day`, so a USD month target before that day is dropped too. The rows stay pending.
9. #14: `v_monthly_summary.foreign_egp` is renamed to `foreign_net_egp`. `v_monthly_totals.foreign_egp` keeps its name (charges only). The comment, DESIGN.md, 028 and 030 are updated.
10. #16: one line was added to ARCHITECTURE Security about the CDN seeing foreign-activity days with the Mac's IP.

By reading: every `sum(amount)` is still grouped by currency (the `p` CTE). Every other sum is over `spend_amount` or `amount_egp`, which are EGP. The identity `spent_egp = card_egp + foreign_egp + cash_spent_egp - refunds_egp` is unchanged, because the `s` CTE was not touched. The flow totals now include rated foreign rows.

### Behaviour changes the 051 tests must cover
- categories insert/update: `name_ar` null is OK, `'  '` is rejected, and 41 characters are rejected.
- `set_category_tag(cat, tag, false, false)` with an open row where `since > today` deletes it and does not raise. A row with `since < today` gets `until = today`.
- A direct insert into `category_tags` with a disabled tag is rejected by RLS. An enabled tag is OK.
- A manual cash insert with a category of type salary, cash or transfer, or with a nonexistent category, is rejected. Expense and installment are OK.
- A manual row update that sets `category_override` to a non-spending category is rejected. The same update on an SMS row is still allowed.
- A description of 201 characters is rejected, and 200 is OK.
- A foreign atm/xfer_out/xfer_in/salary/card_payment row with no rate: `rate_pending` is true, it is in `foreign_pending_count` and `foreign_pending` under its currency, and it is not in the flow total. Once rated, it is in the flow total as `amount*rate`, and it is not pending. Spending totals do not change either way.
- A declined foreign row: `rate_pending` is false, and it is not listed by `pending_fx_dates`.
- `pending_fx_dates` does not list a foreign row on 2024-03-01, and does list one on 2024-03-02. It does not list a USD month target before 2024-03-02 (Feb 2024).
- `pending_fx_dates` lists foreign flow rows (for example a USD atm) that have no rate.
- `v_monthly_summary` has a `foreign_net_egp` column and no `foreign_egp` column. It equals foreign charges minus refunds per category.
- The test scripts that embed the old view definitions or the old `rate_pending` must be re-synced.

Risk: the SQL has not been run (no local Postgres). The restrictive policy is new in this repo. It uses `using (true)` and limits only the with-check, so the visibility of 003's `owner_update` is unchanged.
