# 224 — Analysis + design: smarter defaults and insights from existing data

- **Role:** designer
- **Complexity:** complex   → model: opus (picks what gets built)
- **Status:** done
- **Depends on:** 223
- **Can run in parallel with:** none
- **Owner approval:** Owner approves the picks and any UI prototype.

## Goal
Propose smarter defaults and insights from the data already in the DB, rank them by value/effort, pick the 2–3 best for build (tasks 225–227) and keep the rest as backlog.

## Context (read only these)
- Existing smarts first (avoid duplicates): mac-sync/analyze.py `detect_subscriptions`/`norm()`, web/screens/sub-watch-calc.js, overview-insights.js, review-groups (docs/design/review-groups), the categorise skill, feature flags in web/data.js
- Candidates to assess: recurring-charge detection beyond the sync (e.g. subscriptions from manual/statement rows), merchant name cleanup suggestions, category suggestions for the review inbox, spike/anomaly alerts per category or merchant, month-end forecast, duplicate-charge detection, renewal reminders from links.
- Data access: aggregate read-only queries via floosy MCP or Supabase MCP `execute_sql`. The doc holds only method and made-up examples, never real merchants, amounts or SMS text.
- .claude/skills/ui-ux-standards/, docs/design/calm-redesign/DESIGN.md (UI parts must fit it)

## Acceptance criteria
- [x] `docs/design/smart-data/PROPOSAL.md`: each idea with value, effort, data needed, where it runs (sync, SQL view, web calc, MCP skill), privacy note.
- [x] 2–3 picks with acceptance criteria drafts and, if they have UI, a prototype in `docs/design/smart-data/` (made-up data).
- [x] Backlog section for the rest.
- [x] Owner approval of the picks recorded in Result; then update titles/goals of 225–227 to the picks (drop 227 if only 2 picks).
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
2026-12-01 (designer): proposal and prototype done; **awaiting owner approval**. Tasks 225-227 not edited yet.
- `docs/design/smart-data/PROPOSAL.md`: what exists already, 10 ranked ideas (value, effort, data, where it runs, privacy), 3 picks with acceptance-criteria drafts, backlog, read-only aggregate Validation SQL A-D for the manager to run, 5 owner questions.
- Picks: 1 Category suggestions in Review (web calc, no migration); 2 Unusual spending lines in Overview "Needs a look" (web calc, migration 023 adds flag key `unusual_spend`); 3 Steadier month-end forecast with a "How is this worked out?" disclosure (web calc, no migration). Picks 1 and 3 can run in parallel; pick 2 after both.
- Prototype: `docs/design/smart-data/prototype.html` (+ `prototype.css`, `prototype.js`): Review suggestions and Overview (unusual lines, forecast disclosure), EN/AR, light/dark, normal/loading/empty/error, day 18 / day 4 / closed month, flag on/off. Uses `web/tokens.css` and app fonts; CSP meta, no inline script or style, no network; made-up data only.
- Checked: `node --check prototype.js`; headless Chrome screenshots at 1200px (EN, AR, dark) and 600px (mobile layout). No DB access, so the SQL was not run.
- Corrections applied from the manager: design base is `docs/design/redesign/`; subscription links, logos, "What you pay" and the 7-day renewals list are not re-proposed.
- Left: owner answers the 5 questions in PROPOSAL.md; manager runs Validation SQL A-C (and D for the swap); then record approval at the top of PROPOSAL.md and retitle 225-227.

**Approval (2026-12-01, owner in chat, relayed by the main session):** picks 1, 2, 3 as ranked; duplicates stay in backlog. Pick 1 prefilled with "Suggested: like X", Assign still needed, no bulk "Assign suggested". Pick 2 in Overview "Needs a look", thresholds as proposed (1.5x, >= EGP 1,000 more, from day 7, max 2 lines), flag `unusual_spend` via migration 023 with a Settings > Features switch. Picks 1 and 3 without flags; before day 7 the forecast uses last month's day-to-day pace. Approval line added at the top of PROPOSAL.md; the manager's "Validation results" section left as is.
- Tasks retitled from the drafts: 225 Review category suggestions; 226 Unusual spending lines + migration 023; 227 Steadier month-end forecast. 225 and 227 can run in parallel; 226 after both. 228-230 adjusted to these picks (edge cases, migration 023 review, apply step, owner live check).
