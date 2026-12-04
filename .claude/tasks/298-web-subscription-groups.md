# 298 — Group subscriptions by app (calc + screen)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 297 (approved by user)
- **Can run in parallel with:** none

## Goal
Add pure `groupByApp` to the calc file and render groups on the Subscriptions screen per the approved design.

## Context (read only these)
- docs/design/subscription-groups/DESIGN.md
- web/screens/sub-links-calc.js, web/screens/subscriptions.js (`draw()`, `line()`), web/screens/sub-summary-calc.js (`costs`)
- web/tests/sub-links-calc.test.mjs (sample row builder `sub()`)

## Acceptance criteria
- [ ] `groupByApp(rows)` exported from `web/screens/sub-links-calc.js`, pure. Input: rows from `matchLinks` (+ orphans). Output: ordered list of `{ rows: [r] }` singles or `{ domain, name, logo, rows: [...] }` groups, sorted by display name.
- [ ] Key = `row.link?.app_domain` trimmed + lowercased; null/empty/no link -> single. Group only when 2+ rows share a key; one row stays single (looks as today).
- [ ] Merchant is never a key: several links under one merchant with different domains stay separate apps.
- [ ] Group name = most common link name (trimmed, case-insensitive; tie -> shortest, then alphabetical; none -> domain). Logo = first non-empty `link.logo_data`.
- [ ] Rows inside a group sorted by name; no row is dropped or merged (each keeps price, cycle, renewal, charges).
- [ ] `draw()` in subscriptions.js applies the filter first, then `groupByApp`; group header shows logo, name, per-currency monthly total via `costs()`; child rows use the existing `line()` unchanged. Uses existing `card`/`listRow`/`avatar`/`moneyNode`; any component gap is an option on the component, no forked copy. Texts in EN + AR in `T`.
- [ ] "What you pay" card and "Renewing soon" card unchanged (still per row).
- [ ] No DB, migration, MCP change.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Schema, migrations, MCP, the link dialog, editing groups.

## Result
- `app_domain` check: the screen loads `subscription_links` with `select('*')`, and matchLinks passes the whole link row (rows and orphans), so `row.link.app_domain` already reaches it. No data-load change.
- Files: web/screens/sub-links-calc.js (`groupByApp(rows, nameOf?)`), web/screens/subscriptions.js (`groupNode`, `line(..., { grouped })`, `draw()` filters then groups, EN+AR texts), web/ui.js (`groupBlock`, the one new component), web/style.css (.sgroup/.sg-h/.sg-rows), web/tests/sub-links-calc.test.mjs (2 tests).
- Group header total = `costs()` of the whole group (filter does not change it); header line shows "Showing a of b links" while filtered. "What you pay" and "Renewing soon" untouched.
- Checked: `node --test web/tests/` 316 pass, 0 fail. Not checked in a browser.
- Review fixes: `.sg-h .tot .per` uses `font-size:14px` (same as `.small`; `--text-small-size` was undefined); dropped unused `nm` param from `groupNode`. `node --test web/tests/` 323 pass, 0 fail.
