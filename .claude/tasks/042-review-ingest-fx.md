# 042 — Security review: ingest rate change (conditional)

- **Role:** reviewer
- **Complexity:** complex   → model: opus
- **Status:** superseded by 020 (rate fetch review) and 046 (token fix review) (2026-11-28: the CIB USD SMS on this Mac carry no rate or converted amount; counts checked by the coordinator)
- **Depends on:** 041
- **Can run in parallel with:** web tasks

## Goal
Read-only review of `007_ingest_fx.sql`, the `parse.py` change and their tests before they are applied.

## Context (read only these)
- `supabase/migrations/001_schema.sql`, `003_owner_rls.sql`, `004_cash_usd.sql`, `007_ingest_fx.sql`
- `mac-sync/parse.py`, `mac-sync/tests/test_parse.py`, `supabase/tests/rls_check.sql`, Result of 041

## Acceptance criteria
- [ ] Findings in Result as critical / major / minor with file:line.
- [ ] Checked: `ingest` keeps its signature, definer rights, `search_path` and grants (anon only); the token check fails closed; `fx_rate` from the payload is cast and range-checked, so a bad value cannot break other rows; no real SMS in tests.
- [ ] Verdict: approve to apply, or back to 041.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->
