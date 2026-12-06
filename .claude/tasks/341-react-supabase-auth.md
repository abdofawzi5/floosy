# 341 — Typed Supabase client boundary and auth service

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 338, 340
- **Can run in parallel with:** 346, 347, 348, 349

## Goal
One typed client in `src/services/supabase.ts` and an `authService` that ports the magic-link PKCE login exactly, so RLS stays the only gate.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/api.js, web/config.js, web/login.js (lines 20-30: the 422/otp_disabled rule)
- docs/ARCHITECTURE.md → Security; Decision 2026-11-28 (PKCE magic link)
- .claude/skills/code-quality/SKILL.md §7

## Acceptance criteria
- [ ] `src/config.ts` holds only the project URL, the publishable key and the Brandfetch client ID (same values as `web/config.js`); no service-role key, no sync or Shortcut token anywhere.
- [ ] `src/services/supabase.ts` creates `createClient<Database>(…, { auth: { flowType: 'pkce' } })` and is the only file importing `@supabase/supabase-js`.
- [ ] `src/services/authService.ts` exports `signIn(email)` (`shouldCreateUser: false`, `emailRedirectTo` = origin of the current entry), `signOut()`, `onAuthChange(cb)`, `getSession()`; a 422 / `otp_disabled` answer is reported as "sent", so signed-out users never learn which emails exist.
- [ ] The new app reuses the same Supabase storage key as the old app, so one sign-in covers both entries.
- [ ] Auth errors reach the UI as typed results, never raw Supabase messages.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- The login page UI (373).
- RLS, grants, `ingest()` or any migration.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
