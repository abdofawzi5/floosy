# 169 — Docs: build the iPhone "cash" Shortcut

- **Role:** executor
- **Complexity:** normal   → model: sonnet (handles a secret token on the phone; never below sonnet)
- **Status:** done
- **Depends on:** 161 (RPC contract)
- **Can run in parallel with:** 165–168

## Goal
Write `docs/shortcut-cash.md`: step-by-step Shortcuts setup for "Hey Siri, cash 50 taxi".

## Context (read only these)
- supabase/migrations/017_cash_shortcut.sql
- web/config.js (project URL and publishable key are public)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Steps: Dictate Text → split amount and words → "Get Contents of URL" POST `/rest/v1/rpc/add_cash_shortcut` with `apikey` publishable key and JSON body; shows the saved amount as the reply.
- [ ] Token handling: generated on the Mac (`python3 -c "import secrets;print(secrets.token_urlsafe(32))"`), stored only inside the Shortcut, hash set by the owner in SQL; how to rotate if the phone is lost; never shared via iCloud-shared Shortcut links.
- [ ] Turning off the `cash_shortcut` flag stops it immediately.
- [ ] No real token, URL secrets or amounts in the doc.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code.

## Result
Added `docs/shortcut-cash.md`: contract, owner steps, Shortcut build, flag off, rotate, do-nots. Notes 017 not applied (task 164) and no rate limit. Token via `openssl rand -hex 32` (matches 017 header), not the task's secrets.token_urlsafe line. No secrets, URLs keys or amounts. Checked by re-reading against 017; Shortcut steps need a human try on a phone (task 170).
Follow-up 2026-11-29: doc says 017 applied

## Decided with the user (2026-11-29)
- Shortcut category: from the existing rules on the description; no match = uncategorised, so it shows in the weekly check-in. Amount cap EGP 20,000.
