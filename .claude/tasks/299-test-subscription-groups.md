# 299 — Test: group subscriptions by app

- **Role:** tester
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 298
- **Can run in parallel with:** none

## Goal
Node tests for `groupByApp` in `web/tests/sub-links-calc.test.mjs` (made-up names/amounts only).

## Context (read only these)
- web/screens/sub-links-calc.js, web/tests/sub-links-calc.test.mjs

## Acceptance criteria
- [ ] Two "Streamflix" links, same domain, different prices/accounts -> one group, 2 rows, both prices intact.
- [ ] Domains differing only by case/space group together.
- [ ] Several links on one merchant ("store.example bill"), each with a different domain -> separate singles, no group.
- [ ] Null/empty domain -> single; one link per domain -> single (no group header).
- [ ] Name rule: most common wins; tie -> shortest then alphabetical; fallback domain. Logo = first non-empty.
- [ ] Output sorted by display name; no row lost (count in = count out).
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Production code (report bugs back to executor).

## Result
- Covered (web/tests/sub-links-calc.test.mjs, groupByApp, made-up data):
  - Two Streamflix links, same domain, different prices/accounts -> one group, 2 rows, amounts and accounts intact.
  - Case/space domain variants group together (existing test).
  - One merchant, several different domains -> separate singles, no group.
  - Null, empty and whitespace-only domain -> single; lone row -> single, no group header.
  - Name: most common (existing), shortest on tie (existing), alphabetical on tie (new), domain fallback (existing).
  - Logo: first non-empty, null when none.
  - Output sorted by display name across groups and singles; every input row appears exactly once.
  - Rows inside a group sorted by the nameOf callback.
- Run: `node --test web/tests/` -> tests 323, pass 323, fail 0.
- Bugs: none found in groupByApp. One fixture of mine was wrong (4- vs 5-letter names) and was fixed in the test, not production.
- Note (not a bug): a group's sort label is its most common link name, while the caller passes a merchant-name `nameOf`. Only differs when link names are empty.
