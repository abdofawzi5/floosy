# 340 — Generated Supabase types and domain types

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 338
- **Can run in parallel with:** 339

## Goal
Generate the database types into `web/src/types/database.ts` and define the named domain types the services return.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- supabase/migrations/ (read only; latest is 032)
- web/data.js (shapes the old app loads)
- Supabase MCP `generate_typescript_types` or `supabase gen types typescript --project-id samakrgrdarewmzlondm`

## Acceptance criteria
- [ ] `npm --prefix web run gen:types` regenerates `src/types/database.ts` for schema `public` (no `private` schema, no secrets in the output).
- [ ] `src/types/domain.ts` exports named types derived from the generated rows (`Transaction` from `v_transactions`, `Category`, `Merchant`, `Tag`, `Account`, `Settings`, `Rate`, `SubscriptionLink`, `Subscription`, `ReviewItem`, `MonthlyTotals`, `Flags`), using `Database['public']['Views'|'Tables']…['Row']`, not hand-copied fields.
- [ ] Nullable view columns stay nullable in the types; no `!` or `as` to hide them.
- [ ] Result says how to regenerate after a new migration.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Any migration.
- The Supabase client (341).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
