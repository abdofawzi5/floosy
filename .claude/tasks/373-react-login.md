# 373 — Login page and auth gate

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done (executor)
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
Files (web/): `src/pages/login/LoginPage.tsx` (+ `.test.tsx`), `src/features/auth/useSession.ts`, `src/features/auth/useLoginForm.ts`, `src/features/prefs/usePrefToggles.ts`, `src/features/prefs/PrefToggles.tsx`, `src/components/PrefButtons.tsx` (new shared language + theme switch pair, for 374 to reuse), `src/i18n/login.ts`, `src/i18n/prefs.ts`, `src/services/authService.ts` (+ `isEmail`, `withoutAuthCode`, tests), `src/services/queryKeys.ts` (+ `auth.session`), `src/App.tsx` (gate: loading -> login -> signed-in placeholder) and `App.test.tsx`, `e2e/smoke.spec.ts` (now expects the sign-in page), new `e2e/login.spec.ts`.
- Session: TanStack Query key `['auth','session']`, fed by `getSession` and kept current by `onAuthChange`; never in Zustand. On a null session every query except `auth` is removed (covers sign-out here or in another tab).
- PKCE: supabase-js (2.120 auth-js `_initialize`) exchanges `?code=` once at client start and strips it with `replaceState` on success. A failed or stale code is left behind by the library, so after the first auth callback `withoutAuthCode` strips `code`/`sb_flow_id` and keeps the hash.
- Email field: MUI TextField in the shared `Field`, visible label, `autocomplete=email`, `inputmode=email`, `dir=ltr`, no paste blocking. 422 / `otp_disabled` show "sent" via the existing `signInOutcome`.
- Visual changes vs old login: MUI Card/TextField/Buttons; logo is `favicon.svg` (follows OS scheme, not app theme); language button no longer has an aria-label that differs from its visible text (label-in-name).
- Checked: `npm run typecheck`, `lint`, `test` (59 files, 1074 tests), `build`, `npx playwright test` (13 passed) all green.
- Left for 374: `<html data-theme>` is not set by AppProviders, so the login theme toggle updates the store but the page colours may not follow until the shell wires it; sign-out button lives in the shell (cache clearing already happens on the auth event).
