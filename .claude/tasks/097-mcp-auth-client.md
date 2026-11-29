# 097 — MCP server: owner login, session store and REST client

- **Role:** executor
- **Complexity:** complex   → model: opus (auth, tokens and secrets: security-sensitive, opus)
- **Status:** done (2026-11-29), awaiting test/review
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
Files:
- `mcp-server/supa.py` (new): `config()` reads `mcp-server/config.json` or else `web/config.js` (https only); `http()` urllib call with `apikey` + optional Bearer, raises `SupaError(msg, status)` with Supabase's `msg/message/error_description` (300 chars max, no tokens); `load_session/save_session` (mkstemp in `mcp-server/`, fsync, chmod 600, `os.replace`; temp file removed on failure); `refresh()` posts `/auth/v1/token?grant_type=refresh_token` and saves the rotated refresh token at once; `request()` refreshes 60 s before expiry, and on a 401 refreshes and retries once; `get/post/patch/delete(path, params|json_body)` with `path` under `/rest/v1/` (e.g. `transactions`, `rpc/fn`); writes send `Prefer: return=representation`. `python3 -I mcp-server/supa.py [table]` prints only a visible-row count.
- `mcp-server/login.py` (new): email from argv or prompt, POST `/auth/v1/otp` (`create_user: false`), prompt for the 6-digit code, POST `/auth/v1/verify` (`type: email`), save session. The script cannot read the email template, so an empty answer ("the email has only a link") prints the one-time dashboard step (add `{{ .Token }}` to the Magic Link template) and stops. Non-6-digit code is rejected. Adds its own folder to `sys.path` because `-I` drops it (same as `mac-sync/sync.py`).
- `.gitignore`: `mcp-server/session.json`, `mcp-server/config.json`, `mcp-server/.session-*.tmp` (checked with `git check-ignore -v`).
- `docs/ARCHITECTURE.md`: component row, Security bullet, Decision 2026-11-29.

Checks:
- `python3 -I -m py_compile mcp-server/login.py mcp-server/supa.py`: OK.
- Offline self-check with a mocked `urlopen` (scratchpad, not committed; fake tokens only): no session gives a "run login.py" error; expired token refreshes first and the rotated refresh token is on disk; session file mode is 600 and no temp file is left; a 401 triggers exactly one refresh + one retry; a persistent 401 raises with status 401 and Supabase's message and no token text; a 404 raises without retry. All passed.
- `config()` against the real `web/config.js` finds URL and key (key not printed). `login.py` with a bad email exits before any network call.
- Not run: the real login against Supabase (owner runs `python3 -I mcp-server/login.py` after adding `{{ .Token }}` to the template), so the live otp/verify/refresh calls and the RLS "non-owner sees nothing" case are unchecked.

Notes for later (not fixed):
- No repo test file was added (task lists none); the tester can port the mocked self-check to a test.
- Two processes refreshing at the same moment rely on Supabase's refresh-token reuse window (marked `shortcut:` in `refresh()`).
- `docs/ARCHITECTURE.md` Security still says "RLS on with no policies" and "add Supabase Auth when the mobile app is built", which looks stale now that the web app signs in; left as is.

## Decided with the user (2026-11-29)
- MCP login uses the emailed 6-digit code. The owner adds {{ .Token }} to the Supabase magic-link email template (one manual dashboard step; 103 lists it). No pasting refresh tokens from the browser.
