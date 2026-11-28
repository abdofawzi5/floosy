# 073 — Update rls_check.sql and views_check.sql for migration 010

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** todo
- **Depends on:** 072, 055 (055 edits the same two files for 009)
- **Can run in parallel with:** 075, 077 (different files)

## Goal
Embed migration 010 in both live test scripts (live/embedded guard like 003..009) and add checks for its columns, constraints, trigger, grants and RPCs.

## Context (read only these)
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql (guard and `*.applied` marker pattern)
- supabase/migrations/010_merchant_names_logos.sql

## Acceptance criteria
- [ ] Both scripts embed 010 verbatim with the guard; header/marker text says 003..010.
- [ ] Owner can update `display_name` and `app_domain`; owner update of `logo_data` or `logo_checked_at` fails (no column grant).
- [ ] Rejected: name `''`, `'   '`, `' x'` (untrimmed), 81 chars, text with a newline or tab. Accepted: 80 chars, Arabic text, null.
- [ ] Domain rejected: `Example.com`, `https://example.com`, `example.com/x`, `example.com:443`, `example.com.`, `example`, `1.2.3.4`, `exa mple.com`, `example.com\n`, 254 chars. Accepted: `example.com`, `app.example.co.uk`, `x-y.io`, null.
- [ ] Changing `app_domain` clears `logo_data` and `logo_checked_at`; changing only `display_name` or `category_id` keeps them; `category_source` behaviour unchanged.
- [ ] RPCs: empty, missing and wrong token raise `bad token` (both RPCs). `merchant_logo_todo` returns only merchants with a domain and no logo, respects the 30-day recheck, max 100. `set_merchant_logos` stores a valid PNG data URI, stores null as "tried", skips `data:image/svg+xml;base64,...`, `data:text/html;base64,...`, a non-base64 payload and a 28001-char value (counted in `skipped`), ignores an entry whose domain no longer matches, and raises above 100 entries.
- [ ] Non-owner authenticated and anon cannot select or update merchants; authenticated cannot execute the two RPCs; anon can (token-gated).
- [ ] `ingest()` still inserts a new merchant with `display_name = id` and does not change an existing merchant's edited `display_name` (re-ingest the same merchant).
- [ ] Scripts run inside a rolled-back transaction via Supabase MCP `execute_sql` and pass; migration 010 is NOT applied for real. Only made-up data.

## Out of scope
- Editing the migration (send findings back to 072). Applying (076).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
