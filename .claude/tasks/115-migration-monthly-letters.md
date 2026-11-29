# 115 — Migration 014: stored monthly letters

- **Role:** executor
- **Complexity:** complex   → model: opus (new table, grants, policies: opus)
- **Status:** done (written, not applied)
- **Depends on:** 105 (numbering)
- **Can run in parallel with:** 114, 116, 120–125

## Goal
Write `supabase/migrations/014_monthly_letters.sql`: a `monthly_letters` table the MCP server writes (as owner) and the app reads.

## Context (read only these)
- supabase/migrations/006_settings_fx_rates.sql (owner-policy style)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [x] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [x] Only the new migration file is written. It is NOT applied (the apply task does that).
- [x] `monthly_letters(month date check (month = date_trunc('month', month)::date), lang text check (lang in ('en','ar')), body text not null check (char_length(body) between 1 and 4000), created_at timestamptz default now(), primary key (month, lang))`.
- [x] Owner select/insert/update/delete; plain text only (the web renders with textContent).
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web, MCP tools.

## Result
- Files: `supabase/migrations/014_monthly_letters.sql` (new). Nothing else touched. Not applied.
- Table `monthly_letters` exactly as specified (month first-of-month check, lang en/ar, body 1..4000, created_at default now(), PK (month, lang)).
- RLS on; owner_select/insert/update/delete with `(select public.is_owner())`. Grants: revoke all from anon, authenticated; then select, delete; insert (month, lang, body); update (body) only. Nothing to anon. ingest() not changed.
- MCP upsert pattern `insert ... on conflict (month, lang) do update set body = excluded.body` works with these grants; created_at keeps the first write time.
- Checked: SQL text review against 006/012 style; no local Postgres, so not executed. Hand self-check queries (made-up text) are in the file footer for the apply task.
