# 097 — MCP server: owner login, session store and REST client

- **Role:** executor
- **Complexity:** complex   → model: opus (auth, tokens and secrets: security-sensitive, opus)
- **Status:** todo
- **Depends on:** none
- **Can run in parallel with:** 104, 105, 150 (different files)

## Goal
Create `mcp-server/` (Python 3 standard library only) with an owner login and a small Supabase REST client, so the Floosy MCP server acts as the signed-in owner and RLS applies exactly as in the web app. Decision: option (i) owner login. Never the service-role key; the sync token is not used or widened.

## Context (read only these)
- docs/ARCHITECTURE.md (Security, Components)
- web/config.js (project URL + publishable key only)
- web/api.js (how the web app signs in)
- mac-sync/sync.py `rpc()` ~L140-170 (urllib style to copy)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `mcp-server/login.py`: email one-time-code sign-in. POST `/auth/v1/otp` with the owner email, the owner types the 6-digit code from the email, POST `/auth/v1/verify` (`type: email`). No password, no magic-link redirect. If the email template lacks `{{ .Token }}`, the script prints the one-time manual Supabase dashboard step and stops.
- [ ] `mcp-server/supa.py`: `get/post/patch/delete(path, params|json)` over urllib with `apikey` = publishable key and `Authorization: Bearer <access token>`; refreshes via `/auth/v1/token?grant_type=refresh_token` when the access token is expired or a call returns 401, then retries once.
- [ ] Session saved to `mcp-server/session.json` (refresh token, access token, expiry), written atomically (temp file + `os.replace`) with mode 600; the rotated refresh token is saved after every refresh so it is never lost.
- [ ] Project URL and publishable key read from `web/config.js` or a gitignored `mcp-server/config.json`; no secret in source. `mcp-server/session.json` and `mcp-server/config.json` added to `.gitignore`.
- [ ] Errors raise a clear exception with Supabase's message; tokens are never printed or logged (stderr included).
- [ ] A signed-in user who is not the owner gets nothing (RLS); the client does not try to work around it.
- [ ] docs/ARCHITECTURE.md updated in this task: new component row `mcp-server/`, the auth decision (owner one-time-code login, refresh token on disk, chmod 600, RLS applies) in Decisions and Security.
- [ ] `login.py` and `supa.py` are runnable with `python3 -I`.
- [ ] Tests pass: `python3 -I -m py_compile mcp-server/login.py mcp-server/supa.py`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- MCP protocol and tools (098, 099).
- .mcp.json (101).
- Any change to RLS, grants, ingest() or the sync token.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- MCP login uses the emailed 6-digit code. The owner adds {{ .Token }} to the Supabase magic-link email template (one manual dashboard step; 103 lists it). No pasting refresh tokens from the browser.
