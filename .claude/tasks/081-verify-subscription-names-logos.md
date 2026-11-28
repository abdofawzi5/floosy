# 081 — Verify: subscription names, logos and grouped transactions

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria only)
- **Status:** todo
- **Depends on:** 080 (no open critical findings), 076, 073
- **Can run in parallel with:** none

## Goal
Pass/fail every acceptance criterion of 071–080 and the feature end to end.

## Context (read only these)
- .claude/tasks/071-*.md to 080-*.md (criteria and Results)

## Acceptance criteria
- [ ] Each of 071–080 is `done`, with its criteria ticked and a Result; 071 Result quotes the user's approval and 076 Result quotes the go-ahead.
- [ ] `python3 -I -m unittest discover -s mac-sync -p 'test_*.py'` passes; `python3 -I mac-sync/sync.py --dry-run` runs.
- [ ] After one real sync (run by the user), a merchant with a domain has `logo_data` starting `data:image/` and the Subscriptions screen shows it; one without shows the category icon.
- [ ] Rename a subscription merchant, run `python3 -I mac-sync/sync.py --full`: the name survives and shows in Subscriptions, Transactions, Review and the detail dialog.
- [ ] Expanding a subscription lists its transactions, totals per currency and price changes; a row opens the detail dialog.
- [ ] `git diff` touches no applied migration; web/index.html CSP unchanged; no secrets or real data committed.

## Out of scope
- Fixing anything (send back to the owning task).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
