# 324 — Review: amount-match subscription suggestions

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 323
- **Can run in parallel with:** none

## Goal
Read-only review of the 321-323 diff.

## Context (read only these)
- .claude/tasks/320 to 323 task files, docs/design/sub-amount-suggest/DESIGN.md
- The diff (`git diff` of web/ and web/tests/)

## Acceptance criteria
- [ ] Writes touch only `transactions.subscription_link_id` and `subscription_link_source`, always with source 'manual' and the auto/null guard; no schema, RLS or grant change; R1 untouched.
- [ ] "Not this" follow-up reuses `ask-one.js` and `subscription-link.js` (no forked dialog); no write before an answer; Cancel writes nothing.
- [ ] One component per UI element: no copied dropdown/dialog/row; any new shared option matches the design.
- [ ] Calc is pure and matches the rules (exactly one link, currency and numeric amount).
- [ ] No real SMS, amounts or card numbers in code, tests or docs.
- [ ] Findings listed by severity in Result; critical ones go back to 322.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->

- **Status:** done (reviewed)

### Review result
No critical. Should-fix: (1) focus after item removal missing (sub-amount-suggest.js:54). (3) unpaged candidate read (review-missing.js:61). (4) wrong app name in created toast (sub-amount-suggest.js:84). Nits: (2) Continue aria-busy; (5) String() at subscription-link.js:180 harmless; guarded update may skip rows yet toast says all linked.
