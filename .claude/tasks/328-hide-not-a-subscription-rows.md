# 328 — Hide detected subscription rows whose last charge is "Not a subscription"

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
A merchant whose charges the owner (or Claude) marked "Not a subscription" (D10: `subscription_link_id` null and `subscription_link_source` in `manual`/`claude`) still shows on Subscriptions, because the Mac sync keeps writing its detected `subscriptions` row. Example: a game merchant with many in-app purchases is detected as "Monthly, probably stopped". Hide such detected rows everywhere `matchLinks` is used (Subscriptions, Overview totals, Review).

## Context (read only these)
- `web/data.js` → `linkedCharges()` (L93): today fetches only charges with a link.
- `web/screens/sub-links-calc.js` → `matchLinks()`: maps a detected row to a link by its last charge (merchant, Cairo day, currency, amount).
- Callers: `web/screens/subscriptions.js:174`, `web/screens/overview-calc.js:25`, `web/screens/review-missing-calc.js:16`.
- Tests: `web/tests/sub-links-calc.test.mjs`.
- Decision D10/D12: `.claude/tasks/271-design-subscription-category.md` L47, L54.

## Rule
A detected row is hidden when its last charge (same match as `linkOf`: merchant, Cairo day, currency, amount) is a charge with `subscription_link_id` null and `subscription_link_source` not `auto`. A row whose last charge is linked keeps today's behaviour. `auto` + null rows (never decided) still show.

## Acceptance criteria
- [ ] `linkedCharges()` also returns charges with a null link and source `manual` or `claude` (select `subscription_link_source` too). Keep the 5000 limit and ordering.
- [ ] `matchLinks` drops detected rows whose last charge is such a "not a subscription" charge. Null-link charges never become a `lastTx`, `differs` or `linkOf` link match (a linked charge on the same day/amount still wins).
- [ ] Overview totals and Review "missing" use the same result (no separate change needed beyond the shared function, but check `review-missing-calc.js` and `overview-calc.js` still treat `linked` correctly with the extra rows).
- [ ] New unit tests in `web/tests/sub-links-calc.test.mjs`: row hidden for `claude`+null and `manual`+null; row shown for `auto`+null; row with linked last charge unchanged. Made-up merchants and amounts only.
- [ ] Tests pass: `node --test web/tests/`
- [ ] `graphify update .` run.

## Out of scope
- Mac sync detection, the `subscriptions` table, migrations, `ingest()`.
- Any UI/text change.

## Result
Files: web/data.js (linkedCharges also returns null-link manual/claude charges, selects subscription_link_source), web/screens/sub-links-calc.js (matchLinks splits linked vs not-a-subscription charges, drops matching rows unless a linked charge matches too; null-link charges never feed lastTx/differs/linkOf), web/tests/sub-links-calc.test.mjs (4 new tests). overview-calc and review-missing-calc unchanged, they use matchLinks output. Checked: node --test web/tests/ 407 pass, 0 fail; graphify update run.
