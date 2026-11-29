# 116 — Migration 015: date-range tags

- **Role:** executor
- **Complexity:** complex   → model: opus (view change on v_transactions + policies: opus)
- **Status:** done (written, not applied)
- **Depends on:** 114 (013 recreates v_transactions first)
- **Can run in parallel with:** 115, 120–125

## Goal
Write `supabase/migrations/015_date_range_tags.sql`: a tag can cover a date range ("Dubai trip 5–10 Mar"), modelled like `category_tags` since/until, and every transaction in the range shows that tag.

## Context (read only these)
- supabase/migrations/005_categories_tags.sql (category_tags, v_transactions tag logic)
- supabase/migrations/013 file (114)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [x] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [x] Only the new migration file is written. It is NOT applied (the apply task does that).
- [x] `tag_ranges(id uuid default gen_random_uuid() primary key, tag_id references tags on delete cascade, since date not null, until date not null, check (since <= until))`; owner select/insert/update/delete.
- [x] `v_transactions` recreated: tags = direct transaction_tags ∪ category_tags (as today) ∪ tag_ranges where the Cairo date of occurred_at is in [since, until]; no duplicates; same columns as 013.
- [x] Header gives an `explain`-level note on cost (index on tag_ranges(since, until)).
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web, MCP tools.

## Result
- Wrote `supabase/migrations/015_date_range_tags.sql` (only file). NOT applied.
- `tag_ranges` (uuid id, tag_id text FK tags on delete cascade, since/until date not null, check since <= until; until is inclusive, unlike category_tags.until). Indexes on (since, until) and (tag_id). RLS on; owner select/insert/update/delete via `(select public.is_owner())`; insert needs an enabled tag (as 005). Grants to authenticated only: select, delete, insert (tag_id, since, until), update (since, until). Nothing to anon.
- Multiple and overlapping ranges per tag allowed; the view dedups with array_agg(distinct).
- `v_transactions` = 013 body plus a third union branch from tag_ranges (Cairo date between since and until, skipped if hand-added). Range tags count as inherited. Columns identical to 013 (checked by diff: only two comments and the new branch differ), so dependent views are not recreated.
- Checks: diff of the view body vs 013; self-check queries in the file footer for after apply. No live DB run (apply task does that).
- For 147/125: rows are edited with update (since, until); tag_id is not updatable (delete and re-add).
