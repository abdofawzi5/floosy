# 095 — Review: merchant groups in Review

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 094
- **Can run in parallel with:** 085, 086, 087, 088

## Goal
Read-only review of 093 and 094 against the 092 design.

## Context (read only these)
- web/screens/review-groups.js, web/screens/review.js (diff), docs/design/review-groups/DESIGN.md, tasks 093, 094

## Acceptance criteria
- [ ] Grouping never merges different brands in the selfCheck cases; rule pattern test matches `rule_category` semantics.
- [ ] Group assign reuses the bulk path; no duplicate code; rule only saved when it matches all members.
- [ ] textContent only, no innerHTML/inline style; one component per UI element.
- [ ] Findings critical / major / minor with file:line; verdict.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->
