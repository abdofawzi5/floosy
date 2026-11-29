# 158 — Review: fees parser and card

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** done (findings fixed in the 157 follow-up)
- **Depends on:** 157
- **Can run in parallel with:** 159

## Goal
Review 152 and 157 together. Read-only.

## Context (read only these)
- mac-sync/parse.py diff, web/screens/fees.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: patterns cannot swallow other kinds; card correct and gated.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
Recorded by the manager from the reviewer's report (the reviewer agent did not write it), 2026-11-29.
- Critical: none.
- MAJOR web/screens/fees.js:46 (T.instalment at lines 11 and 15): a hard-coded "Instalment admin fee" row labelled the whole fee total as one type. That is against DESIGN.md point 4 (type label from a map keyed by fee_type), speculative, and duplicated the total. FIXED in the 157 follow-up: the by-type block and its keys are removed.
- MINOR fees.js:31: the empty state showed when only past months had fees. FIXED: it now tests the 6-month total and count.
- MINOR fees.js:24-30: no loading state and no "Try again". FIXED: uses the shared stateLoading/stateError from ui.js.
- Passed: fees never added to totals; no innerHTML; bar width via style.setProperty as in cash-check.js; shared chips and notice reused; month = Cairo today as in letter.js; no query with the flag off (INSIGHTS filters on isOn before import); Arabic strings and logical CSS.
- Checks: node --check and the selfCheck pass. Left for 038: unused `.fees .fees-type` CSS.
