# 230 — Verify: smart-data picks

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 229 (no open critical/major)
- **Can run in parallel with:** none
- **Owner approval:** The owner approves applying migration 023 (manager applies it via Supabase MCP `apply_migration` after 229) and checks the picks on the live site.

## Goal
Pass/fail of 225–228; owner live check.

## Context (read only these)
- .claude/tasks/225-*.md … 228-*.md

## Acceptance criteria
- [ ] Every criterion marked pass/fail with evidence.
- [ ] Migration 023 applied (the manager, with the owner's go-ahead). Its self-check result is recorded.
- [ ] Owner live check recorded as an owner step. Review: suggested rows are prefilled. Overview: the "How is this worked out?" forecast. Settings > Features: "Unusual spending" switches on, and lines show when they apply.
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
