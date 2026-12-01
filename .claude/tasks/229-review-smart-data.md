# 229 — Review: smart-data picks

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review of a normal diff that includes migration 023)
- **Status:** done
- **Depends on:** 228
- **Can run in parallel with:** none

## Goal
Read-only review of 225–228.

## Context (read only these)
- Diffs of 225–228, docs/design/smart-data/PROPOSAL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings by severity with file:line.
- [ ] Privacy: no real data in tests/docs; no new data leaves the device/DB.
- [ ] Migration 023 only replaces `valid_features` (012 keys plus `unusual_spend`). It changes no grant, revoke, RLS, ingest() or token code, and it is not applied yet.
- [ ] One component per UI element: 225–227 reuse `combobox`, `listRow`, `disclosure`, `dataTable`, `moneyNode`; there are no screen-local copies.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (reviewer)
Verdict: no critical, no major. Migration 023 safe to apply.
- 023: only `create or replace function public.valid_features`; list = 012's 11 keys + unusual_spend; no later migration redefines it (only 012 and 017, which reads features); search_path '' kept; revoke/grant identical to 012; no RLS, ingest() or token change; not applied.
- minor web/screens/overview.js:~178 hist read `.limit(5000)` with no order: Supabase server caps at 1000 rows, 4 months could be cut silently (wrong unusual lines). Fix: select only needed columns grouped, or order by occurred_at desc / paginate.
- minor web/screens/review-suggest-calc.js:3-4 BLOCK lacks generic Arabic words (the test shows a store-word key); fix: add a few Arabic generics.
- minor web/screens/overview.js (fc toCome): installments "to come" = max(0, last month inst - this month inst) overestimates when a plan just ended; declined subs still counted, weekly per week left (known notes).
- minor web/screens/review.js:~163 stray double parens `(userCategories())`.
- minor unusual rows: if v_spending read hits max_rows the lines may be wrong; failure path ok (returns []).
- Checked OK: components reused (combobox, listRow, disclosure, dataTable, moneyNode); EN/AR strings present; USD pending handled; failure paths guarded (opt(), safe()); tap link `category=` matches transactions; tests use made-up data.
