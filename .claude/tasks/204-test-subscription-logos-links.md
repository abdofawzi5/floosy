# 204 — Test: logo fallback and link matching

- **Role:** tester
- **Complexity:** normal   → model: sonnet (unit tests)
- **Status:** done
- **Depends on:** 200, 203
- **Can run in parallel with:** none

## Goal
Extend tests for the 203 matching helper and logo fallback order and for the 200 sync path.

## Context (read only these)
- web/tests/, mac-sync/tests/, .claude/tasks/200-*.md, 203-*.md

## Acceptance criteria
- [x] Cases: no links, link with null merchant, price changed, two subs same amount different merchants, every fallback step.
- [x] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code changes.

## Result

Added 8 tests, no production changes.
- web/tests/sub-links-calc.test.mjs (+7): no links, no subs (orphan fields), same amount different merchants (pairing and no cross-merge), price change beside an exact match, null-merchant link, numeric-string amount.
- web/tests/shared-components.test.mjs (+1): avatar fallback order link logo, merchant logo, icon, letter, '?' with no name; broken image falls through each step.
- Sync path (200) already covered by mac-sync/tests/test_link_logos.py (9 tests); reviewed, no gap.
- Runs: node --test web/tests/ 67 pass; mac-sync unittest OK; mcp-server unittest OK. No failures.
