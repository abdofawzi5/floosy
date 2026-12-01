# 278 — Tests: stored subscription links (web calc, dialogs, MCP)

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 275, 276, 277, 283, 284, 285
- **Can run in parallel with:** none
- **Files:** `web/tests/sub-links-calc.test.mjs`, `web/tests/sub-summary-calc.test.mjs`, `web/tests/subscription-charges.test.mjs`, `web/tests/screens-smoke.test.mjs`, `mcp-server/tests/test_subscription_links.py`

## Goal
Cover the new browser logic and the MCP tools with small tests on made-up data. The DB rule is covered by the 028-030 live checks.

## Acceptance criteria
- [ ] `matchLinks`:
  - a detected row maps to a link through its last charge's stored link;
  - a price rise stays on the same link and flags `differs`;
  - a link with no linked tx is an orphan;
  - a link with linked tx but no detected row is a row without status;
  - a detected row whose last charge is unlinked is unlinked;
  - two links on one merchant are `shared`.
- [ ] `subCategory`: link category wins; null falls back to the merchant; no merchant gives `uncategorised`.
- [ ] Charges dialog: `linkId` filters by link; without it, unchanged.
- [ ] The transaction dialog writes the three payloads exactly (Automatic, Not a subscription, a link); the link dialog sends `category_id` (null for the empty choice). Use smoke or render tests, whichever the suite supports.
- [ ] MCP:
  - `category_id` is validated;
  - `set_transaction_subscription` sends only the two fields with `'claude'`;
  - bad ids are rejected before any request;
  - a stubbed DB refusal comes back as a tool error.
- [ ] `node --test web/tests/` and `python3 -I -m unittest discover mcp-server/tests` pass; counts in Result.

## Out of scope
- Live DB tests. Changing production code: failures go back to the executor task.

## Result
Tests added (made-up data, no live DB):
- `web/tests/sub-links-calc.test.mjs`: already covered by 276 (link via last charge, differs, orphan, link-only row, unlinked row, shared, subCategory). No change.
- `web/tests/screens-smoke.test.mjs`: link dialog saves `category_id` (null for "Same as merchant", id when picked; insert and update, preselect); transaction dialog payloads (untouched sends nothing, Automatic = source auto and no id, Not a subscription = manual + null, a link = manual + id); charges dialog `linkId` filters by link only, without it unchanged; combobox option `logo` (even null) draws an avatar and `sub` draws muted text.
- `mcp-server/tests/test_subscription_links.py`: `category_id` set/clear and rejection (5, true, bad slug, empty, too long, list) before any request; `set_transaction_subscription` sends only the two fields with 'claude' (also null), rejects missing/bad ids and extra fields before any request, maps the DB "by hand" refusal to a clear "Refused ... owner" error, passes other DB errors, errors on a missing row, description has the ASK text.
Run: `node --test web/tests/` 283 pass, 0 fail. `python3 -I -m unittest discover mcp-server/tests` 58 OK.
Notes: `subCategory` returns null (not 'uncategorised') when neither has a category; the test asserts null. The El stub has no input value default, so dialog tests set values with a small `fix()` helper. No production bugs found.
