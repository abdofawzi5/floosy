# 170 — Verify: iPhone cash Shortcut works

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (live part blocked: owner step)
- **Depends on:** 164, 169, 163 (no open critical)
- **Can run in parallel with:** 171, 172

## Goal
Check 161 and 169 criteria; the user runs the Shortcut once and once with the flag off.

## Context (read only these)
- .claude/tasks/161, 163, 169
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Flag on: one cash row saved with the right category rule; flag off: refused; wrong token: refused.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
- Verifier (haiku), 2026-11-29. Offline checks only; no live reads or writes, no token created, no Shortcut built.
- Criterion 1 (flag on: one row; flag off: refused; wrong token: refused): BLOCKED, owner step. Not run on the real Shortcut. Offline evidence only: 162 live run 185/185 PASS (rolled back) covers wrong/missing token, sync token, flag off, input limits, one cash_expense row, authenticated cannot execute. 017 text matches the 161 criteria (token before flag, category via rule_category else 'uncategorised', returns only id and amount).
- Criterion 2 (made-up data only): PASS. Grep of 017, 016_017_check.sql, docs/shortcut-cash.md and tasks 161-164, 169, 170 for 40+ hex runs, publishable/secret key prefixes and JWT-like strings: no matches. Doc has placeholders only.
- Criterion 3 (Status and Result, one WORKLOG entry): PASS for this task (this entry and the WORKLOG append).
- Extra checks: ingest() is not redefined in 016 or 017. web/data.js has the cash_shortcut flag.
- Finding: docs/shortcut-cash.md (169) says migration 017 is "not applied yet". It is applied live (task 164, md5 match). Not edited (doc is out of verifier scope); manager to correct.
- Human steps (owner, not done): (1) run `openssl rand -hex 32` on the Mac to create the token; (2) store its hash with the insert in docs/shortcut-cash.md step 3; (3) turn on the Cash shortcut flag in Settings; (4) build the iPhone Shortcut per the doc; (5) run "Hey Siri, cash 50 taxi" once with the flag on and confirm one cash row with the expected category; (6) turn the flag off and confirm the call is refused; (7) run once with a wrong token and confirm refusal.
- Open: no critical. Known limit: no rate limit (documented in 017 and the doc).

## Decided with the user (2026-11-29)
- Shortcut category: from the existing rules on the description; no match = uncategorised, so it shows in the weekly check-in. Amount cap EGP 20,000.
