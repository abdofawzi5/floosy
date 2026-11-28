# 115 — Migration 014: stored monthly letters

- **Role:** executor
- **Complexity:** complex   → model: opus (new table, grants, policies: opus)
- **Status:** todo
- **Depends on:** 105 (numbering)
- **Can run in parallel with:** 114, 116, 120–125

## Goal
Write `supabase/migrations/014_monthly_letters.sql`: a `monthly_letters` table the MCP server writes (as owner) and the app reads.

## Context (read only these)
- supabase/migrations/006_settings_fx_rates.sql (owner-policy style)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] `monthly_letters(month date check (month = date_trunc('month', month)::date), lang text check (lang in ('en','ar')), body text not null check (char_length(body) between 1 and 4000), created_at timestamptz default now(), primary key (month, lang))`.
- [ ] Owner select/insert/update/delete; plain text only (the web renders with textContent).
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web, MCP tools.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
