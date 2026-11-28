# Work log

Append-only. Not read automatically — see CLAUDE.md → Logs.
Newest entries are at the bottom: `tail -n 40 .claude/logs/WORKLOG.md`.

## 2026-11-28 02:22 — project-init
- Mode: existing
- Installed: superpowers, ponytail, caveman, claude-mem, ui-ux-pro-max (plugins); serena (MCP); grill-me (skill); graphify (CLI); uv via brew
- Files: CLAUDE.md, docs/ARCHITECTURE.md, docs/design/, .claude/agents/*, .claude/skills/{code-quality,ui-ux-first}, .claude/tasks/_TEMPLATE.md, .claude/logs/WORKLOG.md, .gitignore

## 2026-11-28 02:22 — main — Supabase setup
- Did: created Supabase project Floosy (samakrgrdarewmzlondm, eu-central-1, $0); applied 001_schema + 002_tighten_function_access; new ingest token; full sync.
- Result: 5595 SMS, 5012 transactions, 880 merchants (468 auto-categorised, 412 to review), 37 recurring charges (18 active).
- Next: categorise v_review merchants; schedule sync (launchd); mobile app later.

## 2026-11-28 15:19 — planner — dashboard MVP plan
- Did: wrote tasks 001-013 (RLS migration 003, RLS tests, security review, design prototype, web skeleton+login, 4 screens, calc tests, deploy, web review, verify).
- Result: stack = static HTML + ES modules + vendored supabase-js, no build; found rules_changed() would fail for authenticated (reapply_rules execute revoked in 002), fix planned in 001.
- Next: run 001 (opus) and 004 (designer) in parallel; user approves design and migration apply.

## 2026-11-28 15:29 — executor — 001-owner-auth-rls-migration
- Did: wrote supabase/migrations/003_owner_rls.sql (is_owner, revoke/grant, owner-only RLS policies, rules_changed security definer).
- Result: file written, not applied; SQL not executed locally (no Postgres available).
- Next: user approves apply_migration, then run role tests, sync and get_advisors.

## 2026-11-28 15:31 — designer — 004 dashboard design
- Did: DESIGN.md, README.md, prototype.html/css in docs/design/dashboard/
- Result: awaiting user approval
- Next: user reviews prototype; then record approval and unblock 005+

## 2026-11-28 15:35 — tester — 002-rls-tests
- Did: wrote supabase/tests/rls_check.sql (begin/rollback, 003 copy applied only if not live, fake data, ~87 role checks, report via final raise exception).
- Result: script written, not run (no DB access); sync.py --dry-run ok.
- Next: main session runs it via execute_sql, records the report in the task Result.

## 2026-11-28 15:37 — main — 002-rls-tests run
- Did: ran supabase/tests/rls_check.sql on live DB inside a transaction that was aborted, nothing saved.
- Result: 85/87 pass; 2 fails were a test typo (fixed); subscriptions check rerun alone and passed. Migration 003 is still not applied.
- Next: 003 review of the migration (reviewer, sonnet+), then the user approves apply_migration.

## 2026-11-28 15:53 — reviewer — 003-review-rls-migration
- Did: read-only security review of 003_owner_rls.sql against 001/002, rls_check.sql and sync.py.
- Result: approve to apply; 0 critical, 2 major (default privileges on future objects in public; ingest token check fails open if the config row is missing, note only), 6 minor.
- Next: manager decides whether to fold the default-privileges revokes into 003 before apply; rerun rls_check.sql after apply.

## 2026-11-28 15:56 — executor — 003 review fixes
- Did: M1 default privileges, sequences revoke, merchants_categorise revoke, header steps in 003; synced rls_check.sql + 6 new checks
- Result: not run (no DB access); 003 not live
- Next: apply 003, run rls_check.sql

## 2026-11-28 15:57 — executor — 003 review fix
- Did: added global default revoke of function EXECUTE from PUBLIC in 003 and rls_check.sql
- Result: not applied; live rolled-back test showed ACL ok
- Next: apply 003, rerun rls_check

## 2026-11-28 15:58 — main — 003 fixes retest
- Did: reran rls_check.sql (93 checks) with review fixes in 003, live DB, rolled back.
- Result: 93/93 pass. First retest found per-schema revoke left new functions executable via PUBLIC; global default revoke added and fixed it. 003 still not applied.
- Next: user approves apply_migration + manual owner steps; then task 005 after design approval.

## 2026-11-28 16:02 — main — 003 applied
- Did: applied 003_owner_rls to live DB; reran rls_check (live state, rolled back); ran security advisor.
- Result: 93/93 pass; advisor 3 WARN, all intended. Dashboard login denied until owner steps done.
- Next: user disables sign-ups + anonymous sign-ins, creates owner user, inserts owner_uid.

## 2026-11-28 16:09 — designer — 011 brand identity
- Did: brand-guidelines.md, 3 logo concepts (coin, Arabic letterform, abstract), README
- Result: awaiting user pick/approval; no production code touched
- Next: user picks concept, then record approval, run token sync

## 2026-11-28 16:11 — main — 011 brand approval + token sync
- Did: user approved logo concept B (Faa); recorded in brand-guidelines, brand README, task 011. Reformatted the Quick Reference colour rows so sync-brand-to-tokens.cjs can parse them; ran it; fixed the hardcoded brand name in the JSON.
- Result: assets/design-tokens.json/.css hold primary/secondary/accent primitive scales (50–900) only. Semantic, neutral, dark-theme and component tokens are empty; the generated scales do not match the hand-picked hover/tint values in the guidelines.
- Next: build full semantic tokens from docs/brand-guidelines.md when the web app needs them; update the dashboard design to the new palette.

## 2026-11-28 16:13 — executor (haiku) — 012 brand tokens
- Did: added semantic, semantic-dark, typography, component and spacing tokens to assets/design-tokens.json; filled and extended assets/design-tokens.css (light :root, dark via prefers-color-scheme and data-theme, header comment replaced).
- Result: JSON check passes; all 18 guideline hex values present in both files; primitive scales unchanged. Criteria 1-4 pass.
- Next: review of token naming choices (button min-height prefix, size token names); decide whether to run a verifier.
