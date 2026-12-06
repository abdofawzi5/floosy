# Rules for the React migration (tasks 338–422)

Every migration task lists this file in its Context. Its acceptance criteria assume these rules hold.
Sources: `.claude/skills/code-quality/SKILL.md` §5 (Frontend) and §8 (Tests), `.claude/skills/ui-ux-standards/SKILL.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md` (Web, Security, Decisions 2026-12-06 and 2026-11-28).

## Stack (decided by the owner, do not re-decide)
React + TypeScript (`strict: true`) + Vite · MUI (Material 3 theme built from `web/tokens.css`) + Tailwind CSS (layout, spacing, breakpoints only) · TanStack Query (server state) · Zustand (UI-only state) · Vitest + Testing Library · Playwright.

## Layout inside `web/`
- `web/src/pages/<route>/`: one folder per route. A page composes components. It holds no logic.
- `web/src/components/`: shared UI. Exactly one component per kind of control (CLAUDE.md first code rule). A component holds no screen-specific logic, data fetching or hard-coded text.
- `web/src/features/<feature>/`: feature components and the hooks (`useQuery`/`useMutation`) of that feature. No file reaches into another feature's internals.
- `web/src/services/`: data access and business logic. One responsibility per file. Pure where possible.
- `web/src/stores/` (Zustand, UI state only) · `web/src/types/` (`database.ts` generated, `domain.ts` named domain types) · `web/src/i18n/`.
- Shared files are split so parallel tasks do not collide: strings live in one file per feature (`src/i18n/<feature>.ts`), query keys are all defined up front in task 342, routes are all registered up front in task 374.
- Tests: Vitest files sit next to the code (`*.test.ts` / `*.test.tsx`). Playwright flows go in `web/e2e/*.spec.ts`.

## Rollout: in place, two entries until cutover
- Until task 418 the old dashboard stays at `web/index.html`, unchanged, and keeps working. The new app is built from `web/next.html`.
- A migrated screen keeps the old screen's content, data and flows at the same route. **Owner, 2026-12-06: the look may change** where Material 3 components do it better (layout, spacing, component style), as long as it stays within the design tokens and `ui-ux-standards` (contrast, RTL, 44px targets, every state). Never drop a feature or a piece of data. List visual changes in the task's Result.
- Old files (`web/*.js`, `web/screens/`, `web/dialogs/`, `web/tests/`) are deleted only in task 419. Before that, do not edit them.
- Hash routes stay as they are (`#overview`, `#transactions?…`). The magic-link return uses `?code=` and must not collide with them.

## Code rules (checked by reviewer and verifier)
1. **Material via MUI:** every control is an MUI component themed from the tokens. No hand-rolled control that MUI has.
2. **Tailwind for responsiveness:** layout, spacing and breakpoints only, mobile first, logical utilities (`ms-`, `pe-`, `start-`). No raw hex/px that has a token.
3. **Components first:** use `src/components/` before building UI. Missing behaviour → add a prop to the shared component. Never fork it.
4. **No logic in components:** fetching, calculation, formatting and validation live in `src/services/`. Components call a hook; the hook calls a service.
5. **Server state:** only TanStack Query. One query key per data card, built by `src/services/queryKeys.ts`. Server data never goes into `useState` or Zustand.
6. **Update flow:** a change is `useMutation` → backend call → `invalidateQueries` (or `setQueryData`) for **only the keys it affects**. Only the cards that read those keys re-render. Never reload the page or refetch everything. Each mutation hook names its affected keys in one list that a test checks.
7. **Typed data:** no `any`, no `as` casts to silence errors. DB rows use the generated types in `src/types/database.ts`. Services return named domain types. External input (forms, URL params, Brandfetch answers) is validated at the boundary.
8. **Supabase boundary:** only `src/services/supabase.ts` imports `@supabase/supabase-js`. ESLint enforces it.
9. **Security:** never `dangerouslySetInnerHTML`. Text from the bank, the DB or the user is rendered as React text. Only the publishable key is in the client. Keep the CSP from task 339.
10. **i18n:** every visible string exists in EN and AR tables under `src/i18n/`. Amounts and IDs render through the shared `Money` component (`dir="ltr"`).
11. **Privacy:** made-up samples only. No real SMS text, amounts, merchants or card numbers in code, tests, fixtures, docs or commits.

## Test rules (every test)
- Three marked parts: `// Arrange`, `// Act`, `// Assert`.
- One scenario per test and exactly **one** `expect` per test.
- No time-based waits: no `sleep`, `setTimeout`, `waitForTimeout` or fixed delays. Wait for elements or state (`findBy…`, `waitFor`, Playwright auto-waiting `expect(locator)…`).
- No real network or database. Vitest fakes the service boundary. Playwright mocks Supabase with `page.route` and made-up fixtures from `web/e2e/fixtures/`.

## Commands (created by task 338)
`npm --prefix web ci` · `npm --prefix web run dev` · `run build` · `run preview` · `run typecheck` · `run lint` · `run test` (Vitest) · `run e2e` (Playwright) · `run gen:types`.
A task is done only when `typecheck`, `lint`, `test` and `build` pass (plus `e2e` where the task touches flows).
