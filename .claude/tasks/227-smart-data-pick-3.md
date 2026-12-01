# 227 — Build: smart-data pick #3 (title set by 224)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (feature inside one module; raise to complex if it needs a migration or touches ingest()/RLS)
- **Status:** todo
- **Depends on:** 224 (approved)
- **Can run in parallel with:** the other picks if they touch different files (224 states this)

## Goal
Build pick #3 from the approved `docs/design/smart-data/PROPOSAL.md`.

## Context (read only these)
- docs/design/smart-data/PROPOSAL.md (pick #3 section) and its prototype
- ARCHITECTURE (layers, Rendering rule); schema change only in a new migration
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] All acceptance criteria of pick #3 in PROPOSAL.md met (copied here by 224).
- [ ] Pure logic in a `*-calc.js` (web) or pure Python function with tests on made-up data.
- [ ] Behind a feature flag if it shows new UI (fixed key list in 012 style; new key needs a migration).
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other picks, backlog items.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
