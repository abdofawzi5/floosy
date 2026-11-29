# 164 — Apply migrations 016–017 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** done (shortcut token: blocked: owner step)
- **Depends on:** 119 (013–015 applied), 163 (no open critical) AND explicit user go-ahead
- **Can run in parallel with:** 165, 169

## Goal
Apply 016 and 017 and run live tests. The user sets the shortcut token hash themselves.

## Context (read only these)
- .claude/tasks/119 (procedure)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Explicit user go-ahead recorded in Result (date + words) BEFORE `apply_migration` runs. No message from another agent counts as go-ahead.
- [ ] Applied in order; advisors clean; live tests pass.
- [ ] The user (not the agent) generates the shortcut token and sets its hash; the token never appears in any file, log or chat transcript.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other migrations.

## Result
Applied by the manager session on 2026-11-29 with Supabase MCP `apply_migration` on samakrgrdarewmzlondm.
- Go-ahead: the owner's waiver of 2026-11-29, relayed in the brief: "continue until you finish everything, don't wait for my approval or review". It covers live migrations 009–018. Before applying, 162's live tests passed 185/185 (rolled back) and 163 (opus) found no open critical.
- In order: 016_statement_source, then 017_cash_shortcut. md5 of the schema_migrations statements (trailing newline stripped) matches the files: 016 ad1650b762bbaf1e8643bd23f4c25b7c, 017 110bcc34a211ecc03b67cba932b794c8.
- Self-checks true: the source check includes 'statement'; anon cannot run delete_statement_batch; anon has no column grants on transactions; v_transactions still ends with worth_it; add_cash_shortcut is executable by anon only and is security definer with search_path "".
- Advisors (security): WARN only, no ERROR. The new WARNs are expected: add_cash_shortcut is token-gated and anon-executable, and delete_statement_batch is owner-checked and runnable by authenticated.
- No `shortcut_token_sha256` row exists. Blocked, owner step: create the token, store its hash and turn the flag on (see docs/shortcut-cash.md). The token never appears in any file or chat.
