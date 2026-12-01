# 242 — Review: subscription charges, last paid, Review "what's missing"

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (changes requested: 1 should-fix, no critical)
- **Depends on:** 241
- **Can run in parallel with:** none

## Goal
A read-only review of the 235–240 diff.

## Context (read only these)
- The diff for 235–240, `docs/design/subs-review-missing/DESIGN.md`, the `code-quality` skill

## Acceptance criteria
- [ ] One component per UI element:
  - one transaction row, one ask-one dialog, one charges dialog;
  - no screen builds its own copy;
  - components hold no screen text or fetching.
- [ ] Writes touch only the approved columns, with no new grants, RPCs or migrations. Query filters are not built from strings. Domain input is validated before any write.
- [ ] Accessibility: separate controls in the subscription row, focus return, aria-labels, 44px touch targets, RTL.
- [ ] Findings are listed as critical / should-fix / nit, with file:line. Critical findings go back to the matching executor task.

## Out of scope
- Editing code.

## Result
Review 2026-12-01. No critical findings.
SHOULD-FIX
1. web/screens/review-missing-calc.js:15 and review-missing.js (loadMissing, `have` and `ratePending` slice(0,7)): month taken in UTC. The DB uses Africa/Cairo (011:151, 007). A charge at 00:30 Cairo on the 1st is the previous UTC month, so the rate row is saved for the wrong month and the charge stays pending. Fix: use `cairoMonth` from format.js in all 3 places (calc, `have` via fx month string is fine as-is).
2. web/dialogs/subscription-charges.js:~38: "Total paid" sums only the latest 24 rows (shortcut comment exists). Label reads as full history. Fix: relabel "Total of the latest N" when count > LIMIT (cheapest), or sum query. Pick relabel.
NIT
3. review-missing-calc.js:8: unused `merchants` arg is already dropped from the signature; only the comment mentions it. Delete the comment.
4. Domain regex now copied 4x (ask-one.js:14, merchant-edit.js:21, subscription-link.js:30, sync.py). ask-one exports checkDomain; reuse it in the two dialogs later.
5. app.js refreshBadge: ~5 reads (v_review, subscriptions, subscription_links, v_transactions rate_pending, fx_rates) per data change vs 1 before. Single owner, small tables: acceptable. Only upgrade if lag shows. Also on read error the badge silently keeps the old count (fine).
CONFIRMED OK
- Writes: subscription_links update amount/cycle/app_domain (grant 021:52), fx_rates insert currency/month/egp_per_unit/source (006:30), merchants.category_id (003:39). No new grants/RPCs/migrations. Filters use .eq(id), no string building.
- Domain: ask-one trims, lowercases, length<=253 and same regex as DB check, run before onSave. DB check is a second guard.
- sync.py fetch_logo: domain only, https, generic UA, quote(safe=''), 20KB read cap, logo_data_uri magic-byte check kept; loop tries next URL on failure.
- One component: txRow shared (transactions, charges dialog), ask-one one dialog (review + review-missing), charges dialog one file; no forks. Components hold their own error text only (generic), screen text comes via cfg.
- Not checked: runtime a11y (focus return, 44px, RTL) and tests were not run.
