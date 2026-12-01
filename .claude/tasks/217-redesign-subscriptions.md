# 217 — Redesign build: Subscriptions screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 214
- **Can run in parallel with:** see 215

## Goal
Apply the approved design to Subscriptions (keeps 203 logos and links).
Scope from 212 (DESIGN.md, Subscriptions, incl. owner feedback round 1): summary at the top: "What you pay" table with Monthly cost and Yearly cost per currency (never summed; per-month factor by cycle: Weekly 52/12, Monthly 1, Quarterly 1/3, Half-yearly 1/6, Yearly 1/12; yearly = amounts x factor x 12, not rounded monthly x 12), a note naming the yearly-billed plans, "probably stopped" left out; "Renewing in the next 7 days" list (logo, name, date, amount, a month/a year). Data from `subscription_links` (`amount`, `currency`, `cycle`, `next_renewal`) when linked, else the detected `subscriptions` row, as in the DESIGN.md data-sources table. Then alert notice, segmented filter (All / Needs a look), one list with `avatar` logo slot and one status chip per row.

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/screens/subscriptions.js, sub-watch*.js

## Acceptance criteria
- [ ] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [ ] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [ ] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
**Files:** web/screens/sub-summary-calc.js (new, pure: cycle factors, `costs` per currency with yearly built from amounts, `yearlyBilled`, `renewing` 0-7 days, `needsLook`, `aboutEgp`; link wins over the detected row, empty link cycle/date falls back, stopped left out, orphan links counted), web/tests/sub-summary-calc.test.mjs (new, 7 tests, made-up data), web/screens/subscriptions.js (rewritten view), web/style.css (dead `.sub2-main` and `.panel` rules removed, `.subsum` grid added; `.ci .panel` and `.chev` kept, still used).
**Done:** header with "Latest bank SMS"; "What you pay" card (`dataTable`, EGP/USD columns Monthly and Yearly, muted "US dollars in EGP: about ..." row from the current month rate, yearly-billed note naming plans, left-out line); "Renewing in the next 7 days" card of `listRow` + `avatar` rows (date, in N days, amount, a month / a year, opens the link dialog); warn `notice` with "Show them"; `segmented` All / Needs a look with counts; one list (no repeated sections), one chip per row; "about EGP" in USD row meta; "Renews in N days . date"; shaped skeleton (cards + rows). EN and AR strings. Sub-watch cards still mount above the notice when the flag is on. The old `split()` and its sections (attention, increases, 30 days) are gone.
**Checked:** `node --test web/tests/` 74/74 (incl. 188 smoke); a throwaway smoke run with made-up subscription and link rows rendered and totals were right (file deleted). `graphify update .` run. Not checked in a browser (light/dark/EN/AR unverified); no inline styles used.
**Left / notes:** `web/screens/sub-group-calc.js` is unused by the app but kept: `misc-calc.test.mjs` (edited in parallel by 204) imports `groupStats`; delete both together later. The "about EGP" rate is the current month's `v_month_rates` row; none means the line is hidden. Row chevron at >=600px and the pencil edit button are as before (pencil kept for the merchant dialog). An unknown cycle counts as monthly. Stopped row that also differs shows "Price differs" chip, not "Probably stopped" (line() precedence kept from 203).

### Fixes for 205 (executor)
Fixed all 3 majors and listed minors in subscriptions.js, sub-summary-calc.js, subscription-link.js: needsLook counts differs/unlinked (not orphans); detected cost x per_cycle; cycle required in dialog without a charge, cycle-less orphans left out of totals and named in left-out line; amt formats any 3-letter currency; chip precedence Failing > Stopped > Price differs > No charge > Not linked; pencil label "Rename {n}" and title "Rename merchant"; focus to list + toast on filter change; parallel queries; sub-group-calc.js, its check and test deleted. Tests added. Left: Arabic plurals, logo preview level. node --test web/tests/ green.
