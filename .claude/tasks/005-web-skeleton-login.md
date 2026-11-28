# 005 — Web app skeleton + login

- **Role:** executor
- **Complexity:** normal   → model: sonnet (auth client code; never below sonnet)
- **Status:** superseded by 024 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 003 (approved), 004 (approved by user)
- **Can run in parallel with:** none

## Goal
A static, no-build web app in `web/` that signs the owner in with Supabase Auth and shows an empty shell with navigation to the 4 screens. Every later screen task only touches its own `web/screens/<name>.js`.

## Stack (decided by planner)
Plain HTML + CSS + native ES modules, no build step, no npm. One dependency: `@supabase/supabase-js` v2 ESM bundle, pinned and vendored as `web/vendor/supabase.js` (handles session refresh; no CDN at runtime). Reason: smallest thing that works on any static host; the reusable part for a future mobile app is the DB contract (views, RLS, column grants), which supabase-js on mobile uses the same way.

## Files
- `web/index.html` (shell, login form, nav, `<meta http-equiv="Content-Security-Policy">` with `default-src 'self'; connect-src 'self' https://samakrgrdarewmzlondm.supabase.co`; no inline scripts)
- `web/config.js` (project URL + publishable key only; this key is public by design. Never the service-role key)
- `web/api.js` (creates the single client, exports `db`, `signIn`, `signOut`, `onAuth`; small `text(el, value)` helper that sets `textContent`)
- `web/app.js` (auth gate + hash router `#review`, `#overview`, `#transactions`, `#subscriptions`; each screen module exports `render(container)`)
- `web/screens/{review,overview,transactions,subscriptions}.js` stubs ("coming soon")
- `web/style.css` copied from the approved prototype CSS (all screens' styles, so screen tasks need not edit it)
- `web/vendor/supabase.js`
- `docs/ARCHITECTURE.md`: add `web/` component, dependency arrow, the "rendering rule" below, and a Decision line

## Rendering rule (all screens)
Merchant names and SMS text come from bank SMS and are untrusted. Insert data only via `textContent` / `value` / DOM nodes. Never `innerHTML` with data.

## Acceptance criteria
- [ ] `python3 -m http.server -d web 8000` then open `http://localhost:8000`: login form shows; requesting a link sends a Supabase magic link (`signInWithOtp` with `shouldCreateUser: false`, `emailRedirectTo` = current origin); an unknown email shows a neutral message; following the owner link shows the nav; reload keeps the session; sign out returns to login.
- [ ] Signed out, no request to `/rest/v1/` is made (check DevTools network).
- [ ] No inline `<script>` or `on*=` attributes; CSP meta present; page works under it.
- [ ] `grep -rn "service_role\|innerHTML" web/ --include=*.js --include=*.html` finds no service-role key and no `innerHTML` used with data.
- [ ] `vendor/supabase.js` version and source URL noted in a one-line comment at its top.
- [ ] ARCHITECTURE.md updated.

## Out of scope
- Screen content (tasks 006–009). Password login, OAuth, sign-up UI.

## Result
<!-- Filled by the agent when done. -->
