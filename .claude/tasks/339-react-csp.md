# 339 — CSP for the React app (MUI style injection) — owner decision gate

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 338
- **Can run in parallel with:** 340

## Goal
Keep the strict CSP for the new app. MUI/Emotion inject `<style>` elements, which `style-src 'self'` blocks. Prove what works, get the owner to pick an option, then ship it as a `vercel.json` header.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/index.html line 6 (current CSP meta)
- web/vercel.json
- docs/ARCHITECTURE.md → Security, Conventions (rendering rule, CSP)
- .claude/skills/code-quality/SKILL.md §5 Security, §7

## Acceptance criteria
- [ ] A spike in `vite preview` shows, with browser console evidence, whether MUI renders styled under `style-src 'self'` alone.
- [ ] Result lists the options with trade-offs: (a) `style-src 'self' 'unsafe-inline'` for styles only, scripts stay strict; (b) per-request nonce via Vercel middleware and an Emotion cache nonce; (c) build-time CSS extraction (e.g. Pigment CSS). Recommendation stated.
- [ ] **Owner approval recorded in Result before shipping** (task stays `blocked` until then).
- [ ] The chosen CSP is sent as a `Content-Security-Policy` header for the new entry in `web/vercel.json`: `default-src 'self'`, `script-src 'self'` (no inline, no eval), `connect-src 'self' https://samakrgrdarewmzlondm.supabase.co https://api.brandfetch.io`, `img-src 'self' data:`, `font-src 'self'`, `frame-ancestors 'none'`, plus the approved `style-src`.
- [ ] The old `index.html` keeps its own meta CSP unchanged until cutover (418).
- [ ] The Vite dev server still works (dev-only relaxations, if any, never reach `dist/`).
- [ ] A Playwright spec on `vite preview` fails if the page logs a CSP violation.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Any change to `connect-src` hosts.
- Screens and components.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
