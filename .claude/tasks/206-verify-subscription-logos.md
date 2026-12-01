# 206 — Verify: subscription logos and links (199–205)

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done
- **Depends on:** 202, 205 (no open critical/major)
- **Can run in parallel with:** none
- **Owner approval:** Owner checks Subscriptions on the live site.

## Goal
Pass/fail of 200, 202, 203, 204 against their criteria; owner visual check on the live site.

## Context (read only these)
- .claude/tasks/199-*.md … 205-*.md

## Acceptance criteria
- [x] Every criterion marked pass/fail with evidence.
- [x] Owner visual check recorded as an owner step.
- [x] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything.

## Result
**Verdict: PASS with 1 doc nit.** Owner visual check pending.

- 200 (sync/migration 022): PASS. 022_link_logos.sql adds logo_data + logo_checked_at with 010 checks; no icon column; ARCHITECTURE logs decision. mac-sync tests: Ran 34, OK. 022_check live PASS 49/0 (per 202 Result).
- 202 (apply): PASS except doc. Owner approval, post-apply checks (columns, RPC grants, 0 write grants) and owner sync counts (7 saved, 4 none, 0 skipped) recorded in 202 Result. NIT: docs/ARCHITECTURE.md line 77 still says "022 (written, not applied yet; task 202)" and the header reads "004-022" - main should change to applied.
- 203 (web): PASS. sub-links-calc.js exists with web/tests/sub-links-calc.test.mjs; data.js never selects merchant logo_data in the list query; no innerHTML/new Image in subscriptions.js or sub-watch.js; fallback-before-022 covered by 205 fixes.
- 204 (tests): PASS. Cases covered in sub-links-calc.test.mjs.
- 205 fixes + 217 (redesign): covered by suites incl. screens-smoke test.
- Suites: node --test web/tests/ = 76 pass / 0 fail; python3 -I -m unittest discover mac-sync/tests = 34 OK. Build: none (static web).
- OWNER-PENDING (not fail): visual check of Subscriptions on live site after deploy (light/dark, EN/AR, logos vs letter fallback, tap row = link dialog, pencil = merchant dialog). Not run here: no browser check done by verifier.
