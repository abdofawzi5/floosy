# 341 — Typed Supabase client boundary and auth service

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done (awaiting test/review)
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
- [x] `src/config.ts` holds only the project URL, the publishable key and the Brandfetch client ID (same values as `web/config.js`); no service-role key, no sync or Shortcut token anywhere.
- [x] `src/services/supabase.ts` creates `createClient<Database>(…, { auth: { flowType: 'pkce' } })` and is the only file importing `@supabase/supabase-js`.
- [x] `src/services/authService.ts` exports `signIn(email)` (`shouldCreateUser: false`, `emailRedirectTo` = origin of the current entry), `signOut()`, `onAuthChange(cb)`, `getSession()`; a 422 / `otp_disabled` answer is reported as "sent", so signed-out users never learn which emails exist.
- [x] The new app reuses the same Supabase storage key as the old app, so one sign-in covers both entries.
- [x] Auth errors reach the UI as typed results, never raw Supabase messages.
- [x] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [x] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- The login page UI (373).
- RLS, grants, `ingest()` or any migration.

## Result
Files:
- `web/src/config.ts` (new): URL, publishable key, Brandfetch client ID; same values as `web/config.js`. No secrets.
- `web/src/services/supabase.ts` (new): `createClient<Database>` with `flowType: 'pkce'` and `storageKey` pinned to `sb-samakrgrdarewmzlondm-auth-token` (the default supabase-js 2.119.2/2.120.0 derives from the URL, so the old app shares it). Re-exports the `Session` and `AuthError` types so no other file imports supabase-js (existing ESLint rule).
- `web/src/services/authService.ts` (new): `signIn(email)` returns `'sent' | 'failed'` (422 / `otp_disabled` count as sent; thrown errors become `'failed'`), `signOut()` returns `'ok' | 'failed'`, `getSession()` returns `Session | null`, `onAuthChange(cb)` returns an unsubscribe function. Raw Supabase messages never leave the service.
- `web/src/services/authService.test.ts` (new): the 422/otp_disabled/rate-limit rule and the shared storage key.

Checks: `npm --prefix web run typecheck`, `lint`, `test` (4 files, 11 tests), `build`: all pass.

Notes:
- `emailRedirectTo` is `location.origin + location.pathname`, so a sign-in from `/next` returns to `/next`, and from `/` returns to `/`. If the Supabase Auth redirect allow-list lacks the `/next` URL, Supabase falls back to the Site URL (old app). Sign-in still works there, because the code verifier sits under the shared storage key. Owner step: add `<site>/next` to the allow-list in the Supabase dashboard.
- The task loads no settings, so there is no `settings.features` validation here.
