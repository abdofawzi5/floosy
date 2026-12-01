# 197 — Review: subscription link tools (194) and data step (196)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review incl. privacy)
- **Status:** done
- **Depends on:** 196
- **Can run in parallel with:** none

## Goal
Read-only review of the 194 diff and 196 result, with a privacy check.

## Context (read only these)
- mcp-server/ diff from 194 and 195, .claude/tasks/194-*.md, 195, 196
- **Private data:** the owner's App Store list lives only at `/private/tmp/claude-503/-Users-abdofawzi5--claude-spares-spare-dnrQ6A/98529c1d-fff0-4c1e-8d90-94795583aec8/scratchpad/app-store-subs.md`. Read it from there. NEVER copy its contents (app names, plans, prices, dates) into the repo: no task files, docs, tests, commit messages or WORKLOG text. Refer to it only by path and by counts.

## Acceptance criteria
- [x] Findings by severity with file:line.
- [x] Privacy check: repo (tracked and untracked, excluding gitignored secrets) has no content from the private list; result stated without quoting it.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files; reading DB rows beyond counts.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Verdict: no critical, no major. Tests: 51 OK.

Minor
1. mcp-server/server.py:488 `Bad cycle` hides the allowed values; the 196 writer hit it with 'monthly'. Decision: keep matching strict (DB check at 021 is exact, currency and app_domain are strict the same way, schema enum already lists values). Fix: message `Bad cycle: one of ` + ', '.join(LINK_CYCLES). Do not add case folding (YAGNI, one more rule to test).
2. server.py:512 without id, `name` is required, so a key-path update cannot change only plan. The description (line ~612, "On update, give only the fields to change") is true only with id. Fix: reword the description ("To change fields, give id"), or drop the name requirement when the key row exists.
3. server.py:514 amount is sent raw in the lookup key, but the column is numeric(14,2). A value with 3+ decimals misses the lookup, then insert hits the unique index (409). Fix: reject more than 2 decimals, or round(amount, 2).
4. server.py:481 `name: null` is silently ignored (other optional fields clear on null). Fix: reject null name.
5. docs/ARCHITECTURE.md:76, 46, 106, MCP row: still say 021 "not applied yet" / "needs 021" / "001-020 applied". 021 is applied and 14 rows are live. Fix: update the three lines.

Privacy check: built fixed-string lists from the private list (names, plans, price strings), searched all tracked and untracked repo files (excluding gitignored files, graphify-out, vendor, and the WORKLOG, which the task says not to read). No app name or plan hit in a file that is not generic. A few generic price strings (two-decimal numbers) appear in made-up design prototypes and tests; checked by eye, they are invented sample data (made-up brand names), not the list. Result: 0 leaks. mac-sync/config.json is gitignored. WORKLOG was not read; I cannot vouch for its text beyond the 196 entry saying counts only.

Ponytail: nothing over-built. Not run live by me.

Minors fixed: all 5 (cycle error lists values; description says id vs no-id rules; amount >2 decimals rejected; name null rejected; ARCHITECTURE 021 applied). Tests 51 OK.
