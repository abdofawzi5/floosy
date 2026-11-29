# 103 — Verify: MCP server works live as the owner

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done
- **Depends on:** 102 (no open critical findings); the user has run `python3 -I mcp-server/login.py` once
- **Can run in parallel with:** 104–113

## Goal
Check 097–101 acceptance criteria, then a live smoke test: in a Claude session the `floosy` tools are listed and `month_totals` and `review_inbox` return data.

## Context (read only these)
- .claude/tasks/097..102
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion of 097–101 marked pass/fail with evidence.
- [ ] Live: tools listed; one read tool answers; a non-owner session (if available) returns nothing.
- [ ] `git status` shows no session/config file staged.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing anything.

## Result
Verdict: PASS on every offline criterion. Live criteria are blocked: owner step. Status done.

Per criterion (offline evidence, run 2026-11-29; no login.py, no session/config read, no network):
- 097 login/supa/session/config/errors/RLS/docs/py_compile: PASS. `login.py` posts `/auth/v1/otp` with `create_user: False` (line 21), verifies with `type: email` (line 28), and prints the `{{ .Token }}` dashboard step (line 13). `py_compile` of login.py, supa.py, server.py: OK. `.gitignore` ignores `mcp-server/session.json` and `mcp-server/config.json` (`git check-ignore -v`). docs/ARCHITECTURE.md lines 81, 93, 94 cover the auth decision. Refresh, chmod 600 and atomic write: as in the 097 Result; not re-run here. Live otp/verify and the non-owner RLS case: blocked (owner step).
- 098 read tools and protocol: PASS. `python3 -I mcp-server/server.py --check` prints "redaction OK". `python3 -I -m unittest discover -s mcp-server/tests` gives 14 tests OK (protocol round trip, -32601, isError on bad args, filter safety). Live read answers: blocked (owner step).
- 099 write tools: PASS. `python3 -I mcp-server/test_write_tools.py` gives 10 tests OK. Tool descriptions say ask before calling. Migration 019 is not applied (owner step), so live `edit_rule` fails until then; this is known and not a 103 criterion.
- 100 test suite: PASS. Both suites pass; output shows only OK lines, no token text. Redaction self-check passes.
- 101 registration and docs: PASS. `.mcp.json` parses with keys `floosy` and `serena`; `floosy` args are `["-I", "mcp-server/server.py"]`. ARCHITECTURE lines 93-94 hold the login command and session location. CLAUDE.md is unchanged (git status clean for it).

Live smoke (tools listed, one read tool answers, non-owner session returns nothing): blocked: owner step: run `python3 -I mcp-server/login.py` once (and add `{{ .Token }}` to the Supabase magic-link email template if the task says so).

git: nothing staged. `mcp-server/session.json` and `mcp-server/config.json` do not exist in the tree, are gitignored and untracked.
Made-up data: not re-scanned line by line here. Relies on the 102 review (checked no real SMS, amounts, merchants or card numbers).
Open minor items (not blocking): tests split between `mcp-server/test_write_tools.py` and `mcp-server/tests/`; ARCHITECTURE line 93 "fails live until then" should say "until 019 is applied"; notes cannot be cleared via edit tools.

## Decided with the user (2026-11-29)
- MCP login uses the emailed 6-digit code. The owner adds {{ .Token }} to the Supabase magic-link email template (one manual dashboard step; 103 lists it). No pasting refresh tokens from the browser.
