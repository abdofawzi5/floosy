# 202 — Apply migration 022 (owner approves) and run one sync

- **Role:** executor
- **Complexity:** normal   → model: sonnet (apply + live check)
- **Status:** done
- **Depends on:** 201 (no open critical/major), owner approval
- **Can run in parallel with:** 203
- **Owner approval:** Owner approves applying 022 and runs `python3 -I mac-sync/sync.py`.

## Goal
Apply 022 with Supabase MCP after the owner agrees; owner runs one sync; confirm linked rows with a domain got a logo.

## Context (read only these)
- supabase/migrations/022_link_logos.sql, supabase/tests/live/022_check.sql

## Acceptance criteria
- [ ] Owner approval recorded before applying.
- [ ] Applied; security advisors clean; live check passes.
- [ ] After the owner's sync: count of links with logo vs with domain in Result (counts only).
- [ ] ARCHITECTURE says 001–022 applied.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Code changes.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Applied by main session 2026-12-01 after owner approval in chat (apply_migration success; check_embed IDENTICAL). Pre-apply 022_check live PASS 49/0 (rolled back). Post-apply: 2 logo columns, 2 RPCs security definer with search_path="", authenticated cannot execute, anon can (token-gated), 0 insert/update grants on logo columns, 11 links waiting for a logo. Owner step: run one sync.

Owner sync run: link logos 7 saved, 4 none (tried, nothing usable; retried after 30 days or when the domain changes), 0 skipped. Merchant logos unchanged (0/0/0).
