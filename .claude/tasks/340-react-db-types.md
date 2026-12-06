# 340 — Generated Supabase types and domain types

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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
- Added `web/src/types/database.ts` (generated via Supabase MCP, schema public, copied unchanged; no `private` schema), `web/src/types/domain.ts` (named types derived from `Database['public']['Tables'|'Views']`; `Flags` = `Settings['features']`, which is `Json`), and set `gen:types` in `web/package.json`.
- Nullable view columns stay nullable; no `!`/`as`. Lint needed no ignore change.
- Checked: `npm run typecheck`, `lint`, `test`, `build` in `web/` all pass.
- Regenerate after a new migration: `npm --prefix web run gen:types` needs `supabase login` (or SUPABASE_ACCESS_TOKEN); or ask Claude to regenerate via Supabase MCP `generate_typescript_types`. Script not run here (no CLI/token).
