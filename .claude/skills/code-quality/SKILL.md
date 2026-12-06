---
name: code-quality
description: Rules for writing and reviewing code in this project — clean code, SOLID, DRY/KISS/YAGNI, when to use design patterns, architecture/layer rules, error handling and a security checklist. Use whenever writing, refactoring or reviewing code.
---

# Code quality

Apply while writing, not only when reviewing. **Simple beats clever.** When a rule here conflicts
with keeping the change small (Ponytail), prefer the smaller change unless it breaks a rule marked ⛔.

## 1. Clean code
- Names say what, not how: `unpaidInvoices`, not `list2` / `data` / `tmp`.
- Functions do one thing; ~30 lines is a smell, not a law. Few parameters (≤3; else pass an object).
- Early returns over deep nesting. No flag arguments that switch behaviour — split the function.
- Comments explain **why**, never what. Delete dead code; git remembers.
- Match the surrounding code's style. Formatter and linter decide formatting.

## 2. Principles
| Principle | Do | Smell |
|---|---|---|
| **S**ingle responsibility | One reason to change per class/module | "Manager", "Utils", "Helper" doing 5 things |
| **O**pen/closed | Add behaviour by adding code (new strategy/handler) | Growing `switch`/`if-else` on type in many places |
| **L**iskov substitution | Subtypes honour the parent's contract | Override that throws "not supported" |
| **I**nterface segregation | Small, focused interfaces | Implementers leaving methods empty |
| **D**ependency inversion | Depend on interfaces; inject dependencies | `new Database()` inside business logic |
| **DRY** | One source of truth for knowledge/rules | Same business rule in 2+ places |
| **KISS** | The simplest thing that works | Generic framework for one use |
| **YAGNI** | Build for today's requirement | "We might need this later" |

DRY ≠ "merge anything that looks similar". Two pieces of code that change for different reasons
should stay separate. Rule of three: extract on the third duplicate, not the second.

**UI components are the exception (project rule, overrides the rule of three):** every kind of
UI control has exactly one shared component, from its first use. Screens pass everything in
(data, labels, value, callbacks, options), and the component fetches nothing and hard-codes no
screen text. Need a variation? Add an option to the component, never a second copy.
Smell: a screen building its own `<select>`, dialog, chip or picker markup.

## 3. Design patterns — only when they pay
Use a pattern when the problem in the left column **exists now**:

| Problem you actually have | Pattern |
|---|---|
| Several interchangeable algorithms/behaviours chosen at runtime | Strategy |
| Object creation is complex or varies by type/config | Factory |
| Business logic must not know about the DB / need fake data in tests | Repository |
| Wrapping a third-party API so it can be swapped | Adapter |
| Many parts react to one event | Observer / events |
| Add behaviour (logging, caching, retry) without changing the class | Decorator / middleware |
| Complex object with many optional parts | Builder |
| Simple front for a messy subsystem | Facade |

⛔ No pattern "for the future". No interface with a single implementation unless it's a boundary
(DB, external API, clock, file system) that tests need to fake. Record patterns you add in
`docs/ARCHITECTURE.md` → Patterns in use.

## 4. Architecture
- ⛔ Respect the layer rules in `docs/ARCHITECTURE.md`. Dependencies point inward.
- No business logic in UI components, controllers or DB code.
- Domain code is pure: no HTTP, DB, file or framework imports.
- New module or new dependency (library) → note it in ARCHITECTURE.md → Decisions.

## 5. Frontend ⛔ (web/)
Stack: React + TypeScript (strict) + Vite · MUI (Material 3 theme built from `tokens.css`) + Tailwind CSS for layout and responsiveness · TanStack Query for server state · Zustand for UI-only state · Vitest + Testing Library + Playwright.
- **Structure:** `src/pages/` (one folder per route; composes components, no logic) · `src/components/` (shared, reusable UI) · `src/features/<feature>/` (feature components + hooks) · `src/services/` (data and business logic) · `src/stores/` (Zustand) · `src/types/` (shared types) · `src/i18n/`. No file reaches into another feature's internals.
- **Material + Tailwind:** every control is an MUI component themed from the tokens; Tailwind only for layout, spacing and breakpoints (mobile first). No hand-rolled control that MUI already has, no raw hex/px that has a token.
- **One component, one job (SOLID):** each component renders one piece of UI and owns its rules (props, states, a11y). Props are typed and minimal (ISP); variations come through props or composition, never a copy (OCP); a component depends on hooks/services passed or imported through one boundary, never on `supabase` directly (DIP).
- **No logic in components:** fetching, calculation, formatting rules and validation live in `src/services/`, one responsibility per service (e.g. `transactionsService`, `ratesService`, `overviewCalc`). Components call a hook; the hook calls the service.
- **State management:** all server data goes through TanStack Query with one query key per data card (e.g. `['overview','kpis',month]`). Never keep server data in `useState` or Zustand. Zustand holds UI state only (language, theme, selected month, open dialog).
- **Update flow:** a change is a `useMutation` → backend call → `invalidateQueries` (or `setQueryData`) for **only the keys it affects** → only the cards that read those keys re-render. Never reload the page or refetch everything. Use selectors and `React.memo` where a list re-renders too much.
- **Typed data:** `strict: true`, no `any`, no `as` casts to silence errors. DB types are generated from Supabase (`supabase gen types`) into `src/types/database.ts`; service functions return named domain types. Validate external input (forms, URL params, third-party APIs) at the boundary.
- **Security:** never `dangerouslySetInnerHTML` with bank/DB/user text; keep the strict CSP (no inline scripts); only the publishable key in the client.

## 6. Errors and data
- Validate input at the boundary (API, form, CLI, file). Trust it inside.
- Never swallow errors (`catch {}`). Handle, or add context and rethrow.
- User-facing errors are friendly; logs have the detail. No stack traces to users.
- Handle empty, null, very large, and concurrent cases the task could hit.

## 7. Security checklist ⛔
- [ ] No secrets, keys or passwords in code, logs, or git — environment variables / secret store.
- [ ] All input validated (type, length, format, allowed values).
- [ ] SQL/NoSQL via parameters or the ORM — never string-built queries.
- [ ] Output encoded for its context (HTML, URL, shell) — no XSS, no command injection.
- [ ] Auth checked on the server for every protected action — **authorization, not just login**.
- [ ] Passwords hashed with bcrypt/argon2; tokens expire; cookies `HttpOnly`, `Secure`, `SameSite`.
- [ ] File uploads: type and size checked, stored outside the web root, names not trusted.
- [ ] No sensitive data (PII, tokens) in logs or error messages.
- [ ] New dependency: maintained, widely used, no known vulnerabilities (`npm audit` / `pip-audit` / equivalent).
- [ ] Rate limits on login and expensive endpoints.

## 8. Tests
- New behaviour → a test. Bug fix → a test that failed before the fix.
- Test behaviour, not implementation details. No real network/DB in unit tests — fake the boundary (that's what the Repository/Adapter is for).
- **Frontend tools:** Vitest (+ Testing Library) for services and components; Playwright for user flows in a real browser.
- **Shape ⛔:** every test has three marked parts — `// Arrange` (set up), `// Act` (one action), `// Assert` (check).
- **One scenario per test, one `expect` per test.** A second thing to check is a second test.
- **No time-based waits ⛔:** never `sleep`, `setTimeout`, `waitForTimeout` or fixed delays. Wait for the UI: `await screen.findBy…`, `waitFor(() => …)`, Playwright locators with `await expect(locator).toBeVisible()` / `toHaveText()` (auto-waiting).

## 9. Before you say "done"
- [ ] Meets every acceptance criterion in the task file
- [ ] Lint + tests pass
- [ ] Security checklist above
- [ ] Nothing added "just in case"; no dead code or debug prints left
- [ ] ARCHITECTURE.md updated if structure, patterns or dependencies changed
