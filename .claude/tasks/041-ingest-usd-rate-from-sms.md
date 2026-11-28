# 041 — Store the USD rate from the bank SMS (conditional)

- **Role:** executor
- **Complexity:** complex   → model: opus (changes `ingest()` and the sync path)
- **Status:** superseded by 043 and 044 (rates from an online API) and 045 (token fix) (2026-11-28: the CIB USD SMS on this Mac carry no rate or converted amount; counts checked by the coordinator)
- **Depends on:** 021, and the user's choice of rate source
- **Can run in parallel with:** web tasks 024–037 (different files)

## Goal
Only if the user picks "SMS rate when present": parse the rate (or the EGP equivalent) from USD SMS and store `fx_rate` with `fx_source = 'sms'` at ingest. If the user picks CBE or hand entry only, mark this task superseded instead (CBE would need its own job task).

## Context (read only these)
- `mac-sync/parse.py`, `mac-sync/sync.py` (the tx row builder only)
- `supabase/migrations/001_schema.sql` → `ingest()`; `004_cash_usd.sql` → fx columns
- Made-up SMS samples that the user describes (format only). Never copy real SMS text into the repo or this file.

## Design (decided by planner, if the task goes ahead)
- `parse.py` adds an optional `fx_rate` to the parsed dict when the SMS carries a rate or an EGP amount (rate = EGP / USD, 4 decimals). Parsing stays pure.
- New migration `007_ingest_fx.sql`: `create or replace function ingest` with the same body, plus `fx_rate` and `fx_source` (`'sms'` when present) in the transactions insert. Same signature, `security definer`, `search_path`, grants. In the same file, fix the review finding from task 003: the token check must fail closed when `ingest_token` is missing (`coalesce(p->>'token','') = '' or …`), for `ingest` and `merchant_categories`.
- Existing pending rows are not back-filled by this task (rows already stored keep `on conflict do nothing`).

## Acceptance criteria
- [ ] `mac-sync/tests/test_parse.py` (stdlib `unittest`, made-up SMS only) covers a USD SMS with a rate, without a rate, and an EGP SMS. `python3 -I -m unittest discover mac-sync/tests` passes.
- [ ] `rls_check.sql` updated: ingest stores the SMS rate; a missing `ingest_token` row makes `ingest` and `merchant_categories` raise.
- [ ] `python3 -I mac-sync/sync.py --dry-run` runs; after the user approves and 042 passes, `apply_migration` and a real sync run without error.

## Out of scope
- A CBE fetch job. Back-filling old rows.

## Result
<!-- Filled by the agent when done. -->
