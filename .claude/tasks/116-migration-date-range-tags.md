# 116 — Migration 015: date-range tags

- **Role:** executor
- **Complexity:** complex   → model: opus (view change on v_transactions + policies: opus)
- **Status:** todo
- **Depends on:** 114 (013 recreates v_transactions first)
- **Can run in parallel with:** 115, 120–125

## Goal
Write `supabase/migrations/015_date_range_tags.sql`: a tag can cover a date range ("Dubai trip 5–10 Mar"), modelled like `category_tags` since/until, and every transaction in the range shows that tag.

## Context (read only these)
- supabase/migrations/005_categories_tags.sql (category_tags, v_transactions tag logic)
- supabase/migrations/013 file (114)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] `tag_ranges(id uuid default gen_random_uuid() primary key, tag_id references tags on delete cascade, since date not null, until date not null, check (since <= until))`; owner select/insert/update/delete.
- [ ] `v_transactions` recreated: tags = direct transaction_tags ∪ category_tags (as today) ∪ tag_ranges where the Cairo date of occurred_at is in [since, until]; no duplicates; same columns as 013.
- [ ] Header gives an `explain`-level note on cost (index on tag_ranges(since, until)).
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web, MCP tools.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
