# 297 — Design: group subscriptions by app

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done (approved 2026-12-04)
- **Depends on:** none
- **Can run in parallel with:** none (298 waits for user approval)

## Goal
Design how the Subscriptions list shows several subscription links of one app (same non-null `app_domain`) as one group. User approves before build.

## Context (read only these)
- web/screens/subscriptions.js (`line()`, `draw()`, `payCard`), web/ui.js (`card`, `listRow`, `avatar`, `moneyNode`)
- docs/design/subscription-logos/, docs/design/review-groups/ (existing grouping look)
- Decisions below are fixed; design only the look.

## Fixed decisions (from the request)
- App = links sharing the same lowercase non-null `app_domain`. Who set it (web or MCP) is irrelevant. Links are never merged in the DB.
- Link with no `app_domain`, or an app with exactly one link: looks exactly as today (single `line()` row, no header).
- Group (2+ links): header with the app logo, group name, total per currency; the links' own rows listed under it (name/plan, price, cycle, next renewal, charges button, as in `line()`).
- Group name rule: most common link name in the group (compare trimmed, case-insensitive); tie -> shortest, then alphabetical; empty -> the domain.
- Group logo: first non-empty link `logo_data` in the group (name-sorted order), else the avatar fallback.
- Total per currency = the monthly cost from `costs()` (sub-summary-calc.js), so stopped rows are left out and yearly plans count 1/12; shown as "X / month" per currency, never added across currencies. Designer may propose "yearly" too.
- Filter "Needs a look": a group shows only its matching rows; hidden if none match.
- Sorting: groups and singles sorted together by display name.

## Acceptance criteria
- [ ] `docs/design/subscription-groups/DESIGN.md` and a clickable `prototype.html`, EN and AR (RTL).
- [ ] Shows: single link (unchanged), Netflix-style group of 2 rows with 2 prices, group with mixed currencies, group with a stopped row, "Needs a look" filter with a group.
- [ ] Names which existing web/ components each part reuses (card, listRow, avatar, moneyNode, chip); any new option on a component is listed, no new copy of a control.
- [ ] Keyboard and screen-reader behaviour of the header (collapsible or always open: designer picks, prefer always open).
- [ ] Made-up names/amounts only.
- [ ] User approval recorded in Result before 298 starts.

## Out of scope
- Code in web/. Schema, migrations, MCP.

## Result
Design delivered: docs/design/subscription-groups/DESIGN.md + prototype.html. Awaiting user approval (not yet given). Open decision: header total while filtered (default: whole-group total).

- 2026-12-04: owner approved the design; group header total stays the whole group while a filter hides rows.
