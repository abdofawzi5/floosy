# 376 — Review stores, i18n, login and shell

- **Role:** reviewer
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done (changes requested: 1 major → 374 back to executor)
- **Depends on:** 375
- **Can run in parallel with:** none

## Goal
Security and UX review of tasks 372–375 (login is security-sensitive).

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/372-*.md to 375-*.md
- docs/ARCHITECTURE.md → Security

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 372–375 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: no email enumeration, `?code=` handled once, no session or token logged or stored in Zustand, test helpers never ship in `dist/`.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
Reviewer (opus), 2026-12-06. Diff: da16387 (372), 163091a (373), dc61f53 (374), bfbe9c2 (375).
Checks run: typecheck, lint, Vitest 1092/1092, build, e2e shell+login 22/22. Ad-hoc Playwright in scratchpad (Pixel 7): TabBar Review link accessible name = "Review, 2 to review", 80x64 target.

**Major**
1. `web/src/services/authService.ts:23-30` + `web/src/features/shell/useShell.ts:35`: supabase-js `signOut()` defaults to global scope; offline or 5xx it returns an error and keeps the local session. The mutation has no onError, so Sign out silently does nothing and the device stays signed in. Fix: on error fall back to `db.auth.signOut({ scope: 'local' })` (clears storage, fires SIGNED_OUT, so useSession clears the cache); add a Vitest for the fallback. Owner: 374 → executor.

**Minor**
2. `web/src/features/auth/useSession.ts:15`: sign-out clears the Query cache but not Zustand: `useToastStore.current` (with an action closure) and `useUiStore.dialog` survive into the next session. Fix: also call `hide()` and `closeDialog()` there.
3. `web/src/services/authService.ts:52-57`: a failed PKCE return (`?error=&error_code=&error_description=`) is left in the URL, and the login page shows no "link expired" notice. Fix: strip those params too (notice optional, old app has none).
4. `web/src/features/shell/useShell.ts:22`: comment says the badge is aria-hidden; it is not (the name comes from the aria-label override). Fix the comment.
5. `web/e2e/shell.spec.ts:38`: only the sidebar badge name is e2e-tested. Add one mobile-viewport case for the TabBar link.

**Explicit checks (pass)**: no email enumeration (422/otp_disabled -> "sent", `shouldCreateUser:false`); `?code=` exchanged once by supabase-js, leftovers stripped with hash kept; no session/token logged (no console in src) or in Zustand (session only in the Query cache, not persisted); test helpers and ThemePreview absent from `dist/`; CSP unchanged, no `dangerouslySetInnerHTML`.
Verdict: changes requested (1 major), else approved.
Fixed after 376 (executor, 2026-12-06): all 5 findings. (1) `authService.signOut` falls back to `signOut({ scope: 'local' })` when global errors or throws (local clears storage before its revoke, so only a throw is 'failed'); `useShell` shows an error toast on 'failed'; `<Toast />` now mounted in Shell (it was mounted nowhere). (2) `useSession` hides the toast and closes the dialog on sign-out. (3) `withoutAuthCode` also strips `error`/`error_code`/`error_description`; `takeFailedAuthReturn()` (read at load, taken once) drives a warn Notice "link expired or invalid, send a new one" (EN/AR) via `useLoginForm`. (4) useShell comment fixed. (5) Phone-viewport e2e for the TabBar Review name. New/updated Vitest: authService.client (4 sign-out), authService (4), useSession.test.tsx (2), Shell (toast), LoginPage (notice). typecheck, lint, Vitest, build, Playwright 34/34 green.
