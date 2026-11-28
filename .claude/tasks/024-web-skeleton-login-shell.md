# 024 — Web app skeleton: login, shell, router, language and theme

- **Role:** executor
- **Complexity:** normal   → model: sonnet (auth client code; never below sonnet)
- **Status:** done (live sign-in needs user check)
- **Depends on:** 023 (tokens), design 013/014 approved
- **Can run in parallel with:** 015–021 (different files). Not with 022 (both edit `docs/ARCHITECTURE.md`).
- **Supersedes:** 005

## Goal
A static, no-build web app in `web/` that signs the owner in with a Supabase magic link and shows the approved shell (sidebar on desktop; top bar, bottom tabs and add button on mobile) with EN/AR and light/dark. Every later task only touches its own files.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Design system, Information architecture and navigation, Language and theme, Login, Accessibility
- `docs/design/dashboard/prototype.html` (shell markup, nav, login, toggles; skip the PROTOTYPE state bar) and `prototype.css`
- `assets/design-tokens.css` (after 023)
- `docs/ARCHITECTURE.md` → Components, Security

## Design (decided by planner)
- **Stack:** plain HTML, CSS and native ES modules. No build step and no npm. One dependency: the `@supabase/supabase-js` v2 ESM bundle, pinned and vendored as `web/vendor/supabase.js`, with its version and source URL in a comment on the first line.
- **Fonts:** vendor the IBM Plex Sans, Plex Sans Arabic and Plex Mono woff2 files (weights 400 and 600; OFL licence file included) in `web/fonts/`. No Google Fonts at runtime, so the CSP stays `'self'` and no third party sees visits.
- **Files:**
  - `web/index.html`: shell, `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://samakrgrdarewmzlondm.supabase.co; img-src 'self' data:; style-src 'self'; font-src 'self'">`. No inline scripts, no `on*=` attributes.
  - `web/tokens.css`: a copy of `assets/design-tokens.css`, with a first-line comment saying it is a copy and to re-copy when tokens change (shortcut: no build step; upgrade if the tokens change often).
  - `web/style.css`: `prototype.css` without the prototype state bar and without the colour derivations now in tokens.
  - `web/config.js`: project URL and publishable key only (public by design). Never the service-role key.
  - `web/api.js`: the single client; exports `db`, `signIn(email)`, `signOut()`, `onAuth(cb)`.
  - `web/i18n.js`: `lang()`, `setLang()`, `t(table, key, vars)`. Each screen keeps its own `{en, ar}` string table in its own file, so screen tasks never share a strings file. Sets `lang`/`dir` on `<html>`.
  - `web/prefs.js`: language and theme saved in `localStorage`; theme follows `prefers-color-scheme` until set by hand.
  - `web/app.js`: auth gate and hash router for `#overview` (default), `#transactions`, `#review`, `#subscriptions`, `#settings`, `#login`. Query params after `?` (for example `#transactions?category=groceries&show=pending&tag=x&month=2026-11`) are parsed and passed as `render(container, params)`. An expired session goes to Login. The app listens for the `floosy:data-changed` window event and re-renders the current screen. Review badge = `v_review` row count (`head: true` count).
  - Stubs that export `render(container, params)` and show "coming soon": `web/screens/{overview,transactions,review,subscriptions,settings}.js`. Stub `web/dialogs/cash-expense.js` exports `open({id} = {})`. The add buttons call it through a dynamic `import()`.
- **Login** as designed: inline invalid email, sent state ("Check your email", Send again, Use a different email), failure alert. `signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin } })`. An unknown email shows the same "sent" state (never reveal which emails exist). Language and theme toggles are on Login too.
- **Rendering rule (all tasks):** data from the bank, the DB or the user goes in only through `textContent`, `value` or DOM nodes. Never `innerHTML` with data. Static icon markup that is a constant may use a template.

## Acceptance criteria
- [ ] `python3 -m http.server -d web 8000`, then `http://localhost:8000`: Login shows; the owner link signs in and lands on Overview; reload keeps the session; sign out returns to Login.
- [ ] Signed out: no request to `/rest/v1/` (DevTools network).
- [ ] EN/AR switch mirrors the shell (sidebar side, tab order, sign-out icon); light/dark switch works on a light and on a dark OS; both survive reload.
- [ ] At 375px: top bar, 4 tabs with the Review badge, add button above the tabs. At 1280px: sidebar with the add button and 5 nav items. `aria-current="page"` on the active item.
- [ ] No inline script or `on*=`; the CSP meta is present and the page works under it with no console CSP errors.
- [ ] `grep -rn "service_role\|innerHTML" web/ --include=*.js --include=*.html` finds no service-role key and no `innerHTML` with data.
- [ ] `docs/ARCHITECTURE.md` gets a `web/` component, its dependency arrow, the rendering rule and a Decision line.

## Out of scope
- Screen content (025–036). Password login, OAuth, sign-up UI.

## Result
Files (all new, in `web/`): `index.html`, `app.js`, `api.js`, `login.js`, `i18n.js`, `prefs.js`, `dom.js` (tiny `h()`/`ico()` builder, added so no `innerHTML` is needed), `config.js`, `tokens.css` (copy), `style.css`, `vendor/supabase.js` (supabase-js 2.119.2 esm.sh self-contained bundle, version/source on line 1), `fonts/` (6 Plex woff2 from @fontsource + `OFL.txt`), `screens/{overview,transactions,review,subscriptions,settings}.js` and `dialogs/cash-expense.js` (stubs). Edited `docs/ARCHITECTURE.md` (component row, diagram, rendering rule, decision).

Checked with headless Chrome (playwright-core, Supabase calls mocked, a fake local session, no real email or sign-in):
- Signed out: lands on `#login`, zero `/rest/v1/` requests, no CSP console errors. Invalid email shows inline error (`aria-invalid`); a valid one shows "Check your email" (OTP call mocked).
- Signed in, 375 and 1280, EN and AR, light and dark OS (8 combos): no overflow; 375 = top bar, 4 tabs with badge, FAB at the inline-end; 1280 = sidebar (inline-start, flips to the right in AR) with add button and 5 nav items; `aria-current="page"` set; fonts load from `self`; only external request is Supabase.
- On a dark OS: manual Light then reload keeps light; AR then reload keeps RTL; sign out returns to Login.

Decisions: PKCE flow (link returns `?code=`, so no clash with the hash router). Unknown email (422 `otp_disabled`) shows the "sent" state. Inline `style=` is blocked by the CSP, so the sprite uses a class; screens must use `el.style.setProperty`.

Needs user check: `web/config.js` holds `PASTE_PUBLISHABLE_KEY_HERE` (I did not read `mac-sync/config.json`; no Supabase tool was available). Paste the publishable key, add `http://localhost:8000` and the production URL to Supabase Auth Redirect URLs, then test the real magic link and session reload. Note: the key placeholder means the live login criterion is not verified.
Not verified: grep `service_role|innerHTML` over `web/` (excluding the vendored bundle) found nothing; the bundle itself contains neither string.
Risk: `style.css` keeps all of the prototype's later-screen CSS (charts, settings), about 28 KB, so later tasks do not re-copy it.
