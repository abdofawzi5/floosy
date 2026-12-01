# 229 — Review: smart-data picks

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review of a normal diff (sonnet min if a migration is involved))
- **Status:** todo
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
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
