# 171 — Project skill: Claude categorises merchants on request

- **Role:** executor
- **Complexity:** normal   → model: sonnet (prompt that writes data; approval rule)
- **Status:** done
- **Depends on:** 099, 102 (no open critical)
- **Can run in parallel with:** 104–170

## Goal
Write `.claude/skills/categorise/SKILL.md`: categorising is not automatic in the sync; the user asks Claude in a session.

## Context (read only these)
- mcp-server tool list (098, 099)
- docs/ARCHITECTURE.md (category on the merchant, rules)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Steps: `review_inbox` (redacted example SMS) and `list_categories`/`list_rules`; propose per merchant a category and, where a pattern covers several, a rule (substring or `re:`), in one table; wait for approval; write only approved items with `set_merchant_category` / `add_rule`; report what changed.
- [x] Approval rule: no write without the user's explicit yes in this session; a partial yes writes only those rows.
- [x] Rules proposed must not over-match (show which existing merchants a pattern would hit before asking).
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code.

## Result
Added `.claude/skills/categorise/SKILL.md` (steps, approval rule, overlap check, edit_rule/019 fallback). Frontmatter checked with python3 -I. Made-up data only. No code, no live calls.

**Follow-up fix 2026-11-29:** SKILL.md step 4 now tests `re:` rules locally (Python case-insensitive search, same as Postgres `~*` in rule_category) on merchant names from `list_transactions`; `search_transactions` is used only for plain substrings. Text-only change.
