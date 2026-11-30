# 175 — MCP login accepts the pasted magic link

- **Role:** executor
- **Complexity:** complex   → model: opus (auth: security-sensitive)
- **Status:** done
- **Depends on:** 097–103 (MCP login)
- **Can run in parallel with:** none (owner is waiting)

## Goal
Supabase no longer lets the owner edit email templates without custom SMTP, so the email cannot carry `{{ .Token }}`. Owner decision (2026-11-29, in chat: "Accept pasted link"): `mcp-server/login.py` also accepts the sign-in link from the default email, copied with "Copy link address" and NOT clicked. The script reads the single-use token from the link and verifies it through Supabase's `/auth/v1/verify` endpoint with `token_hash` + `type` (no browser and no redirect followed). A 6-digit code still works.

## Context (read only these)
- `mcp-server/login.py`, `mcp-server/supa.py` (`http`, `save_session`, `SUPABASE_URL` or equivalent, the no-redirect opener)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- The Supabase Auth (GoTrue) API for POST `/auth/v1/verify` with `token_hash`. Check the real request shape in GoTrue's docs or source and don't guess. Check whether the link's `token` query param is the token hash, and which `type` (`magiclink` vs `email`) the verify call needs.

## Acceptance criteria
- [x] The prompt accepts either a 6-digit code or a pasted link. Empty input prints short instructions: copy the link address, don't click it, run again.
- [x] Link validation at the trust boundary:
  - scheme https;
  - host exactly equals the configured Supabase project host;
  - path `/auth/v1/verify`;
  - `type` is in an allow-list;
  - the token is present and matches a strict charset and length.
  Anything else is refused with a plain message, and nothing is sent.
- [x] Nothing in the link is fetched or followed. Only the extracted token goes to POST `/auth/v1/verify` on the configured project. `redirect_to` is ignored.
- [x] The link, the token and the session tokens are never printed or logged, including in error messages. The session is still saved with mode 600 by `save_session`.
- [x] The docstring and the help text describe both ways in. The `TEMPLATE_STEP` text is replaced (the template can't be edited without SMTP).
- [x] Unit tests in `mcp-server/tests/` cover a valid link, a wrong host, http, a wrong path, a missing token, a bad type, a 6-digit code, and junk. They use made-up tokens and mock `http` (no network). `python3 -I -m unittest discover -s mcp-server/tests` passes.
- [x] docs/ARCHITECTURE.md: its MCP login line is updated in one line, if it mentions the template step.
- [x] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- SMTP, the web app login, any change to Supabase settings.

## Result
- Files: `mcp-server/login.py` (new `verify_body()`, `HOW_TO` replaces `TEMPLATE_STEP`, docstring/prompt), `mcp-server/tests/test_login.py` (new), `docs/ARCHITECTURE.md` (decision line 133, one sentence).
- Link check: https, hostname == configured project host, no explicit port, path `/auth/v1/verify`, exactly one `type` in {magiclink, signup}, exactly one `token` matching `[0-9a-f]{56}`. Refusals print a fixed message (no link/token text); verify is never sent. `redirect_to` ignored; nothing fetched.
- Request shape source: GoTrue repository (supabase/auth) `internal/api/verify.go` `VerifyParams` (`type`, `token`, `token_hash`, `email`, `redirect_to`); for GET, `token` is copied into `TokenHash` (the emailed link carries the hash); POST with `token_hash` needs no email. Hash is hex sha224 (`crypto.GenerateTokenHash`, 56 chars). From knowledge of the source, NOT fetched live (no web tool in this session).
- Checks: `python3 -I -m unittest discover -s mcp-server/tests` -> 41 OK (valid link, code, wrong host, http, port, bad port, wrong path, missing/short/duplicate token, bad type, junk, 5 digits, empty).
- Owner step: one real sign-in with a pasted link. If Supabase refuses, check the token format (a `pkce_` prefix would need the regex widened) or the type.
- Follow-up fix 2026-11-29 (review): code regex `[0-9]{6}` (no Unicode digits); links with userinfo (`@` in netloc) or a fragment are refused; tests added for uppercase host (accepted), userinfo, trailing-dot host, backslash, fragment, Arabic digits; ARCHITECTURE.md lines 34, 132, 133 now say code OR copied link, "no pasting browser tokens" removed. 42 tests OK.
- Source confirmed: the manager fetched the GoTrue source on 2026-11-29. POST /verify takes `{type, token_hash}`; email is rejected when token_hash is set (verify.go `VerifyParams.Validate`). The response is the session JSON. The magic-link URL is `token=<user.RecoveryToken>&type=magiclink` (templatemailer `getPath`). `GenerateTokenHash` is lowercase hex sha224, 56 chars (crypto.go). `pkce_` belongs only to the PKCE flow. Still unconfirmed: where RecoveryToken is written.
- Live sign-in 2026-11-30: passed with a pasted link (session.json mode 600; one authenticated read OK). The first two links failed because the ClipBook clipboard manager fetched them for a link preview (edge log user agent `ClipBook/1.0`, GET /verify 303) before login.py sent them. Owner turned ClipBook previews off. The MCP live runs (146, 172, 168 statement import, letter) are now unblocked.

## Review 2026-11-29
Reviewer (security). Verdict: **Approved, no critical, no major.** `python3 -I -m unittest discover -s mcp-server/tests` -> 41 OK. login.py not run live; session.json not read.
- Host check: `urlsplit().hostname` is compared to the configured project hostname. Probed: uppercase host accepted (it lowercases, correct). Refused: trailing dot, `host\@evil`, look-alike suffix, explicit or bad port, fragment-only query, `%0a` in the token, `/verify/`, a duplicate `type`, http. A bad port or `[` raises ValueError, which is caught. The token regex uses fullmatch and is strict hex 56. Input is a single line from `input()`, so length is bounded and the regex rejects anything odd.
- Nothing is fetched. The only verify request is `http('POST', '/auth/v1/verify', body)` on `config()` url. `redirect_to` is dropped. `_NoRedirect` is still in place.
- No secret is printed. ValueError texts are fixed strings. SupaError holds method, path, status and the server's msg (max 300 chars), never the request body. The top level prints only `str(e)`. Tracebacks would not show locals anyway.
- save_session is unchanged (mkstemp, chmod 600, atomic replace).
- minor, mcp-server/login.py:23: `\d{6}` also matches Unicode digits (for example Arabic-Indic). Those are sent to Supabase and refused there. This existed before the change. Fix: `[0-9]{6}`.
- minor, mcp-server/login.py:30: userinfo is accepted (`https://x@<project-host>/...`). It is harmless because nothing is fetched. Optional fix: refuse when `u.username or u.password`.
- minor, mcp-server/tests/test_login.py:43: no cases for uppercase host, userinfo, trailing dot, backslash or fragment. Add them to `bad` (or to a valid case for uppercase).
- minor, docs/ARCHITECTURE.md:34 says "one-time-code sign-in" and :132 says "(emailed 6-digit code)". Both should say "6-digit code or pasted link". :133 still says "no pasting browser tokens" just before the update sentence. Reword it to "no browser session tokens" to remove the contradiction.
- Unverified: the GoTrue request shape (POST token_hash plus type magiclink/signup, sha224 hex) comes from the executor's recall, not a live check. If the project uses PKCE, the token has a `pkce_` prefix and the regex refuses it, which fails safe. This needs the owner's one real sign-in.
