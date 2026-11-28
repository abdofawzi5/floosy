# 096 — Verify: Review groups similar merchants

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria only)
- **Status:** todo
- **Depends on:** 095 (no open critical findings)
- **Can run in parallel with:** 090, 091

## Goal
Pass/fail every criterion of 093 and 094.

## Context (read only these)
- .claude/tasks/092–095, docs/design/review-groups/DESIGN.md

## Acceptance criteria
- [ ] `selfCheck()` run (node or browser console) with no failed asserts.
- [ ] Each 093/094 criterion marked pass/fail with evidence; no real merchant names or amounts in the Result.
- [ ] Verdict in Result.

## Out of scope
- Fixing anything.

## Result
<!-- Filled by the agent when done. -->
