# 107 — Review migration 012 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (grants/policies review: opus)
- **Status:** done (approved, no open critical)
- **Depends on:** 106
- **Can run in parallel with:** 109, 150, 097–103

## Goal
Review 012 and its tests. Read-only.

## Context (read only these)
- supabase/migrations/012_feature_flags.sql
- supabase/tests/*.sql (012 parts)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: validation function immutable and correct; no wider grant than `update(features)`; policies owner-only; no anon access.
- [ ] Findings graded; criticals go back to 105.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Reviewer 2026-11-29: **Approved. No critical, no major.**
Checked (text review; live run is the manager's 012_check.sql):
- `valid_features` is immutable and correct: only jsonb_typeof/jsonb_each (both immutable), `search_path = ''`, no data access. Object-only, 11 fixed keys, boolean values only. SQL NULL is blocked by `not null`.
- Grants: only `update (features)` added to authenticated. Table-level select from 006 covers the new column for the owner only (RLS owner_select). Execute revoked from public and anon, granted to authenticated (needed, the check runs as the updater). No anon access: 003 default privileges plus test checks anon read/update/execute = denied.
- Policies: no new policy needed. 006 owner_update (using + with check is_owner) covers the column. The settings_touch trigger keeps updated_at current. The existing row gets `'{}'`, which passes the check.
- Test 106: the embedded 012 copy is byte-identical to the migration (diff). It covers 4 good and 12 bad values (23514), SQL null (23502), anon denied x3, non-owner read 0, update 0 rows, and data left alone. All test data is made up.
- Web 111: `FLAGS` in web/data.js has the same 11 keys as the SQL list. `isOn` throws on unknown keys, and a missing key means off. These match.
Minor:
1. 012_feature_flags.sql:36-41: `jsonb_typeof(f) = 'object' and not exists (... jsonb_each(f) ...)` relies on AND evaluating left to right. jsonb_each on a non-object raises 22023, not 23514. Postgres evaluates this BoolExpr in order in practice, and the live test checks it ('[]', '5', 'true' expect 23514). Only if the live run shows 22023: rewrite as `case when jsonb_typeof(f) = 'object' then not exists (...) else false end` in a new migration.
