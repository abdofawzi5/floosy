# 102 — Security review: MCP server auth and tools

- **Role:** reviewer
- **Complexity:** complex   → model: opus (auth, secrets, data writes: opus)
- **Status:** done (review) — 1 major open, back to executor (099 owner)
- **Depends on:** 100, 101
- **Can run in parallel with:** 104–108, 150 (read-only)

## Goal
Review `mcp-server/` for security and correctness. Read-only; findings to the task Result.

## Context (read only these)
- mcp-server/**
- .gitignore
- .mcp.json
- docs/ARCHITECTURE.md Security section
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked and reported: no service-role key anywhere; sync token not read or used; session file perms and atomic write; refresh rotation cannot lose the session; tokens never logged; HTTPS only.
- [ ] Checked: every tool validates input; no PostgREST filter injection; no raw SQL; write tools match migration 011 grants; redaction of `example_sms` is adequate.
- [ ] Checked: stdout carries JSON-RPC only; a malformed line does not crash the server.
- [ ] Findings graded critical / major / minor; any critical goes back to an executor (097–099 owner).
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

**Reviewer 2026-11-29 (opus).** No open critical. 1 major, 4 minor. Mocked tests: `test_write_tools.py` 10 OK, `tests/` 13 OK, `server.py --check` OK. No network, login.py not run, session/config not read.

Checked OK: no service-role key or sync token anywhere in mcp-server/; publishable key plus owner bearer only; base URL must be https. Session: mkstemp (600) + fsync + chmod 600 + os.replace, saved before the new token is used, failed refresh leaves the old file. 401 retries once, no loop. Tokens never printed (stderr carries only exception type names; SupaError text is Supabase's error body, path without query). Writes: every column sent is inside the 004/011 insert/update grants. `add_manual_transaction` forces `source: 'manual'`. No id/source/bank inputs (`_no_extra` + `additionalProperties: false`). fx_rate always sets `fx_source: 'manual'`. `edit_manual_transaction` filters `source=eq.manual`, and the 004 trigger guards SMS rows too. set_merchant_category relies on the 001 trigger to set category_source manual (correct). set_rate uses the 006 grants (egp_per_unit, source). No raw SQL. PostgREST `or`/`and` text is built only from values validated against UNSAFE/regex/date parse. Every write tool description carries ASK ("ask the user before calling"). stdout carries JSON-RPC only, and a bad JSON line gives -32700 without a crash. Stdlib only. .gitignore covers session.json, config.json and .session-*.tmp. .mcp.json has `python3 -I mcp-server/server.py` with no env secrets.

Findings:
- MAJOR, ruling on edit_rule = option (b). 099's first acceptance criterion names `edit_rule(id, …)` explicitly, so dropping it (a) breaks a criterion. `rules` has an insert grant only (003:41) and no update policy, so the tool always fails live (server.py:199-211). Fix: add a new `supabase/migrations/017_rules_update.sql` with `grant update (priority, pattern, category_id, note) on public.rules to authenticated;` and `create policy owner_update on public.rules for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));`. The `rules_changed` trigger (001:125) already fires after update, so rules re-apply and no function change is needed. Then rewrite the docs/ARCHITECTURE.md:93 "Pending decision" sentence, and turn tests/test_server.py:142 into a success-path test. The manager applies the migration.
- minor, server.py:186 and :231: `merchant_id` goes through `_text`, which rejects commas and brackets. An `eq.` filter needs no such restriction, so a real merchant id with a comma (for example a made-up `ATM · CITY, AREA`) cannot be categorised or linked. Fix: use `_str(a, n, None, 120)` for merchant_id. Keep UNSAFE for the `or=` search only.
- minor, server.py:380: `for line in sys.stdin` decodes strictly, so non-UTF-8 bytes raise UnicodeDecodeError outside the try and the server exits. Fix: `sys.stdin.reconfigure(errors='replace')` at the start of main().
- minor, supa.py:47-49: urllib follows redirects and forwards `Authorization`, so an https to http redirect would be followed. Supabase does not redirect, so the risk is low. Fix only if it is cheap: an opener with a redirect handler that refuses non-https targets.
- minor, server.py:73-78 redaction: card fragments and digit runs of 3 or more are masked, but short amounts survive (a made-up example: `EGP 45.99` stays and `1,250.00` becomes `1,#.00`). Adequate, because list_transactions already returns the owner's amounts to the same client. The goal is to hide card/OTP/reference numbers, and it does that. No change needed. Note it in the docstring if wanted.

Ponytail: nothing over-built. supa.py `__main__` check and `_table` helper are small and used.

### Re-review (reviewer, 2026-11-29)
Verdict: Approved. No open critical or major.
- 019_rules_update.sql: correct against 001/003. Column grant update(priority, pattern, category_id, note) to authenticated only, matching the 003 insert grant; `id` not updatable. owner_update uses is_owner() in using and with check, same as merchants/transactions in 003. Nothing to anon. rules_changed is a statement trigger on insert/update/delete and is security definer (003), so updates re-run reapply_rules(); manual merchants stay untouched. No weakening: the owner could already insert any pattern (including re:), so update adds no new power; a bad regex errors and rolls back the statement; category_id stays FK-checked. Header accurate. Number gap 018 is reserved by task 153, fine.
- server.py: merchant_id now `_str(..., None, 120)` in set_merchant_category and _manual_fields (sent as a PostgREST eq. value via urlencode, so no filter injection). stdin.reconfigure(errors='replace') OK.
- supa.py: _NoRedirect raises SupaError, which handle() catches; checked the opener carries the handler. OK.
- Tests: tests/test_server.py (14) and test_write_tools.py (10) pass, mocked, no network. edit_rule success and 403 paths covered.
- minor: tests are split between mcp-server/test_write_tools.py and mcp-server/tests/. Move to tests/ when next touched.
- minor: edit_rule (and edit_manual_transaction) cannot clear a note: an empty string fails `_str`. Fine until someone asks for it.
- minor: ARCHITECTURE.md decision "edit_rule fails live until then" has no clear "then". Reword to "until 019 is applied".
