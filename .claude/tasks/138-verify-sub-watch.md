# 138 — Verify: subscription watch

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (verified PASS 2026-11-29; browser items need human click-through)
- **Depends on:** 137 (no open critical)
- **Can run in parallel with:** 139–141

## Goal
Check 122, 135, 136 criteria.

## Context (read only these)
- .claude/tasks/122, 135–137
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail; selfCheck passes.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
Verdict: PASS (code and node checks). Browser-only items need a human click-through and do not fail the task.

Checks run:
- `node --check` on web/screens/sub-watch-calc.js, sub-watch.js, subscriptions.js, subscription-watch/watch.js: OK.
- `selfCheck()` of sub-watch-calc.js (imported and run in node): no throw. It has assert-style checks for monthly and yearly cycles.
- Code read: flag gating (`isOn('sub_watch')` in subscriptions.js; mountWatch and its one v_transactions query only run when on), no innerHTML and no inline style in the sub-watch files, own en/ar table, `dismissed` Set (session only).
- Privacy grep on the 122, 135–137 files and sub-watch sources: no bank names or card-number patterns. Data is made up.

Criteria:
- 122 design: PASS. DESIGN.md and prototype.html exist. States (loaded, loading, empty, error, flag off, all dismissed) are specified. Alert wording, dismiss rule, candidate reasons on screen, flag name `sub_watch`. Approval recorded as "approved by delegation (owner waived review)". Visual 375/1280, RTL, light/dark: human click-through.
- 135 calc: PASS. Price rise uses previous_price. New = first_charge within 30 days with 2+ charges. Returned = gap over 1.5 cycles (monthly 45.6 days, yearly 1.5 x 365). Candidates use the design rule, worthIt optional (null = off). No DB change (no migration from 135). selfCheck covers monthly and yearly.
- 136 UI: PASS in code. One extra query only inside mountWatch. Alerts and candidates come from the calc. Dismiss per design (toast, focus moves). Shared line() row and stateLoading/Empty/Error reused. Human click-through needed: Network tab with flag off (no query), 375/1280 px, RTL, dark, dismiss focus, keyboard focus visible.
- Made-up data only: PASS.
- Task Status and Result and WORKLOG entry: PASS (this entry).

Minor findings, not failing (open from 137 or new):
- sub-watch.js:63 passes ctx.nameOf(a.id) (subscription id) to the calc, but merchantName() expects a merchant id. The "then by name" tie-break therefore sorts by subscription id. Fix: pass the merchant id (r.merchant_id ?? r.id).
- sub-watch-calc.js:7 pct() still divides by previous_price with no > 0 guard (137 minor, still open).
- sub-watch.js:57 stateError body ' ' hack (137 minor, still open).

Human click-through list: flag-off Network tab, 375 px and 1280 px, RTL, dark, dismiss focus and keyboard focus ring, the "How candidates are chosen" box in AR.
