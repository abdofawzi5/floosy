# 174 — Web bug minors from review 038

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 173 (same files)
- **Can run in parallel with:** none

## Goal
Fix the 038 minors that are real bugs, smallest change each (file:line in the 038 Result):
1. One failing insight card hides all the others: `web/screens/overview-insights.js:20` returns without await; `overview.js:86` has no catch. A failing card must fail alone.
2. `review.js:67`: a failed reload shows a false "all done". It must show the error.
3. `settings-features.js:31`: two quick toggles can lose one change.
4. `settings-tags.js:123`: the "tag added" toast can never show.
5. Subscriptions `pct()` returns Infinity when previous_price is 0.
6. `letter.js`: no stale-response guard (switching month quickly can show the wrong month's letter).

## Acceptance criteria
- [ ] Each of the 6 is fixed, or the Result says why it was not.
- [ ] Pure logic changes get a test in web/tests/.
- [ ] `node --check` passes; `node --test web/tests/` passes.
- [ ] The Result lists the browser click-throughs.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Result
<!-- Filled by the agent when done. -->
