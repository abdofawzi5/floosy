# 373 — Login page and auth gate

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 341, 361, 362, 371, 372
- **Can run in parallel with:** none

## Goal
Port the magic-link login and the signed-in gate to React with the same behaviour and privacy rule.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/login.js, web/app.js (session handling)
- docs/ARCHITECTURE.md → Security; Decision 2026-11-28
- .claude/skills/ui-ux-standards/SKILL.md §2 (accessible authentication)

## Acceptance criteria
- [ ] `src/pages/login/`: email field (visible label, autofill and paste allowed), send, "check your email" state, failure state with retry; EN/AR.
- [ ] Uses `authService` only; "sent" is shown for success, 422 and `otp_disabled` alike.
- [ ] `src/features/auth/useSession.ts` exposes the session via TanStack Query or `onAuthChange` (not stored in Zustand); signed-out users see only the login page; sign-out clears the query cache.
- [ ] The PKCE `?code=` return is exchanged once and removed from the URL without touching the hash route.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Shell layout (374).
- Any Supabase auth setting.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
