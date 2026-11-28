# 161 — Migration 017: token-gated cash-expense RPC for the iPhone Shortcut

- **Role:** executor
- **Complexity:** complex   → model: opus (new token-checked security-definer RPC: opus)
- **Status:** todo
- **Depends on:** 105 (flags column), 083 (manual-row shape)
- **Can run in parallel with:** 160, 120–159

## Goal
Write `supabase/migrations/017_cash_shortcut.sql`: `add_cash_shortcut(p jsonb)` so an iPhone Shortcut ("Hey Siri, cash 50 taxi") saves a cash expense. Decision: a separate single-purpose shortcut token (not the sync token, never the service-role key, no owner session on the phone).

## Context (read only these)
- supabase/migrations/008_token_fail_closed.sql (fail-closed token check pattern, private.config)
- supabase/migrations/011 (manual-row shape, category rule)
- supabase/migrations/012 (features)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] `security definer`, `set search_path = ''`, schema-qualified names; `revoke all from public, authenticated`; `grant execute to anon` only.
- [ ] Token: compared against a new `private.config` key `shortcut_token_sha256` (store the hash, not the token); fail closed when missing; constant-time-ish compare of hashes; the sync token cannot call it and the shortcut token cannot call ingest().
- [ ] Refuses unless `settings.features->>'cash_shortcut' = 'true'`.
- [ ] Only inserts one `cash_expense`, EGP, source 'manual', bank 'cash', today's Cairo date: amount numeric > 0 and ≤ a cap stated in the header (e.g. 20000), description 1–80 chars from the spoken text; category picked by the existing rules on the text, else the fallback the user chose; returns only the new id and amount.
- [ ] Header gives the manual step: owner sets the hash with one SQL statement in the dashboard (never in git), and how to rotate it.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Shortcut docs (169).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Shortcut category: from the existing rules on the description; no match = uncategorised, so it shows in the weekly check-in. Amount cap EGP 20,000.
