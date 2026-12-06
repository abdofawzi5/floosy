# Floosy

Personal finance from bank SMS: a Mac script reads CIB/HSBC messages from macOS Messages, parses them, and syncs them to Supabase, where spending is categorised and subscriptions are tracked. A mobile app comes later. It is **not** being built yet.

**Stack:** Python 3 (standard library only) · Supabase Postgres (project `samakrgrdarewmzlondm`, Frankfurt) · future mobile app (TBD)

## Commands
- Install: Python side none (standard library only); web `npm --prefix web ci`. The sync program running it needs **Full Disk Access** to read `~/Library/Messages/chat.db`.
- Sync new SMS: `python3 -I mac-sync/sync.py`
- Resync everything: `python3 -I mac-sync/sync.py --full` (the database skips duplicates)
- Dry run (no network): `python3 -I mac-sync/sync.py --dry-run`
- Local HTML report: `python3 -I mac-sync/analyze.py` → `mac-sync/report.html`
- Web: `npm --prefix web run dev|build|typecheck|lint|test|e2e` (app is `web/index.html` → `web/src/`)
- Test: `npm --prefix web run test` · `npm --prefix web run e2e` · `python3 -I -m unittest discover mac-sync/tests` · `supabase/tests/rls_check.sql` and `supabase/tests/views_check.sql` (run in SQL)
- DB migrations: `supabase/migrations/NNN_name.sql`, applied in order (Supabase MCP `apply_migration`)

## Where things are
- Architecture, layers, decisions → `docs/ARCHITECTURE.md`. **Read it before changing structure, adding a module, or picking a pattern.** You don't need it for small, local changes.
- UI designs and prototypes → `docs/design/<feature>/`
- Tasks → `.claude/tasks/` (one file per task)
- Work log → `.claude/logs/WORKLOG.md` (see Logs; don't read it by default)

## Privacy: this repo handles real bank data
- **Never commit** `mac-sync/config.json` (sync token), `mac-sync/report.html` or `.sync_state.json`. They are in `.gitignore`.
- Never put real SMS text, amounts or card numbers into tests, docs or commit messages. Use made-up samples.
- The Supabase service-role key must never be in this repo. The Mac sync uses the publishable key plus a secret token checked by `ingest()`.

## Workflow: the main session is the manager
The main session **plans and delegates; it does not write production code itself.**
Each task goes to exactly one role agent in `.claude/agents/`:

| Step | Agent | Output |
|---|---|---|
| 1. Plan | `planner` | Task files in `.claude/tasks/` with acceptance criteria |
| 2. Design (UI only) | `designer` | `docs/design/<feature>/` plus a clickable prototype. **The user approves before step 3.** |
| 3. Build | `executor` | Code for one task |
| 4. Test | `tester` | Tests written and run |
| 5. Review | `reviewer` | Findings (read-only) → back to `executor` if needed |
| 6. Verify | `verifier` | Pass/fail against the task's acceptance criteria |

Rules:
- **One task = one agent = one job.** Give the agent the task file path, not the whole conversation.
- Run steps in order. Only tasks that don't depend on each other and don't touch the same files may run in parallel.
- Big or long tasks: run them in a separate session or git worktree (`claude --worktree` or a new session) with "Do `.claude/tasks/<file>`".
- After each step, the agent updates its task file's `Status` and `Result` and appends one WORKLOG entry.
- **Final step of every task:** once verified, the main session commits and pushes to `main` (no PR unless asked).
- Unclear requirements → use the `grill-me` skill with the user before planning.

## Model routing: cheap models for simple work
When delegating, **pass the model** for the task's `Complexity`. The Agent tool's `model` parameter overrides the agent's default. Don't run simple work on an expensive model.

| Complexity | Model | Typical tasks |
|---|---|---|
| simple | haiku | Rename, copy/text change, config value, small style fix, add a field, docs, run tests, check a criterion, format/lint fixes |
| normal | sonnet | A feature inside one module, CRUD endpoint, component from an approved design, unit/integration tests, review of a normal diff |
| complex | opus | Cross-module change, new architecture/module, data migration, concurrency, performance, tricky bug, anything security-sensitive (auth, payments, permissions, secrets), planning a large feature |

Rules:
- **Never below `sonnet`** for security-sensitive work, architecture decisions, or reviews of those. In this repo, that covers any change to `ingest()`, RLS, grants or the sync token.
- **Never below `opus`** for the planner on a large feature, because it decides everything downstream.
- **Escalate on failure:** if a task fails verification or gets a critical review finding twice, re-run it one level up (haiku → sonnet → opus) and note it in the task's Result.
- **When unsure, pick `normal`.** A wrong cheap model costs a retry; a wrong expensive model only costs money.

## Code rules
- **One component per UI element, first rule.** Each kind of control (dropdown, dialog, chip, picker, switch, month picker, chart card…) exists as exactly one shared component in `web/`. Screens never build their own copy. They call the component and pass everything it needs: data, labels, selected value, callbacks and options. A component holds no screen-specific logic, data fetching or hard-coded text. If a screen needs something the component lacks, add an option to the component; don't fork it. Before building any UI, look for the existing component first.
- Follow the `code-quality` skill (SOLID, DRY, KISS, YAGNI, patterns only when they pay, security checklist).
- Ponytail is on: make the smallest change that solves the task. No speculative abstractions.
- To understand the project or find where something lives, query the Graphify graph (`graphify-out/`) before grepping.
- Use Serena's symbol tools for navigating and editing code across files.
- Not sure about a library API? Check the installed version's docs or source. Don't guess.
- UI work → follow the `ui-ux-first` skill: design → demo → approval → build.
- Frontend → `code-quality` §5 and §8: React + TypeScript, MUI (Material 3) + Tailwind, TanStack Query + Zustand, pages/components/services, logic only in single-purpose services, an update refreshes only the changed card, Vitest + Playwright tests (Arrange/Act/Assert, one `expect`, no time waits). The app lives in `web/src/` (pages, components, features, services, stores, types, i18n, theme).
- Schema changes go in a **new** migration file. Never edit an applied one.

## Logs
`.claude/logs/WORKLOG.md` is **append-only and is NOT read automatically.**
- Write: append with `>>`. Never read the file to write to it:
  `printf '\n## %s — <agent> — <task>\n- Did: …\n- Result: …\n- Next: …\n' "$(date '+%Y-%m-%d %H:%M')" >> .claude/logs/WORKLOG.md`
- Read it only when the user asks, or when resuming unfinished work. Then read just the end: `tail -n 40 .claude/logs/WORKLOG.md`.
- Search instead of reading: `grep -n "<keyword>" .claude/logs/WORKLOG.md`.

## Tools installed for this project
- Plugins: superpowers, ponytail, caveman, claude-mem, ui-ux-pro-max
- MCP: serena
- Skills: grill-me, code-quality, ui-ux-first
- CLI: graphify
<!-- Managed by project-init. Change the list in ~/.claude/skills/project-init/STACK.md, then run "project-init update" or "project-init audit". -->

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
