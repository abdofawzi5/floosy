# 146 — Verify: monthly letter end to end

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** blocked (owner step: run `python3 -I mcp-server/login.py` once; human click-through for 375/1280 px, RTL, focus, Network tab)
- **Depends on:** 145 (no open critical)
- **Can run in parallel with:** 147–149

## Goal
Check 124, 142–144 criteria; live: run the skill once for a past month, approve, see it in the app.

## Context (read only these)
- .claude/tasks/124, 142–145
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
Verdict: NOT PASSED, BLOCKED (no FAIL). Automated criteria pass; live and browser criteria wait on the owner and a human.

Checks run (2026-11-29, verifier):
- `python3 -I -m unittest discover -s mcp-server/tests`: 23 tests OK.
- `node --check web/screens/letter.js`: OK.
- Skill phrase "Write my monthly letter for November 2026" present in `.claude/skills/monthly-letter/SKILL.md` (line 3); same phrase in `docs/design/monthly-letter/DESIGN.md` line 34 (trigger matches empty state).
- Privacy scan of skill, letter.js, test_feature_tools.py, DESIGN.md: only a made-up UUID, no SMS text, amounts or card numbers.
- Migration 014 (`supabase/migrations/014_monthly_letters.sql`): file has table, lang check, grants (insert month,lang,body; update body only), owner RLS. Live status (v20261129002846, md5 match) taken from manager, not re-checked here.

Per criterion:
- 124 design: `DESIGN.md` and `prototype.html` exist; approval by delegation recorded; EN/AR language rule and flag-off behaviour (`letter`, nothing rendered) documented. PASS on documents. 375/1280 px, light/dark, states: DESIGN.md covers them; prototype has RTL, dark and `lang="ar"` but no 375/1280 literal. Visual proof: needs human click-through.
- 142 tools: unit tests pass (23 OK). Live check of tools against Supabase: BLOCKED (owner step: `login.py`).
- 143 skill: steps (flag check, letter_inputs, language, draft shown, store only after yes), no SMS/card/merchant-id quoting, trigger phrase: PASS by file read. Note: 143 task file still says Status todo and has an empty Result; not changed here.
- 144 card: `letter.js` uses textContent/`h()` only (no innerHTML, no inline style); registry line in `overview-insights.js` loads module only when `isOn('letter')`; empty state shows the phrase. PASS by code read. 375/1280 px, RTL, keyboard focus, copy button, Network tab with flag off: needs human click-through.
- Live (store one real letter via MCP, approve, see it in app): BLOCKED, owner step `python3 -I mcp-server/login.py`, then a human run.
- Review 145: no open critical or major. Open minor carried: `letter.js` `show()` has no stale-response guard (fast month switch can paint an older letter).

Left: owner runs login.py once and runs the skill for a past month; human click-through at 375/1280 px (RTL, focus, Network tab flag off); fix or accept the stale-response minor. Re-run 146 after these.
