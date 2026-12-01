# 243 — Verify: subscription charges, last paid, Review "what's missing"

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** pending owner live check (not done, see Result)
- **Depends on:** 242 (no open critical findings)
- **Can run in parallel with:** 233

## Goal
Pass or fail for each acceptance criterion of 235–241, then an owner live check.

## Context (read only these)
- Task files 235–241

## Acceptance criteria
- [ ] Every criterion in 235–241 is checked, with pass or fail and evidence (test output or file:line).
- [ ] Tests pass: `node --test web/tests/`
- [ ] The owner live check is recorded in Result:
  - the charges dialog opens from a real subscription row;
  - a stopped subscription shows "Last paid";
  - Review groups show and one item of each kept case saves.
- [ ] Status is updated in 235–243, and one WORKLOG entry is appended.

## Out of scope
- Fixing anything.

## Result

## Result (verifier, 2026-12-01)
**Verdict: NOT DONE.** Code and test criteria pass or are noted below. The owner live check is pending, so this task cannot be marked done.

Tests: `node --test web/tests/` 221 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` Ran 41, OK.

Per task (detail in each task's "Verification (243)" section):
- 235 shared tx row: PASS in code. Live: pending.
- 236 Last paid: PASS in code. Live: pending.
- 237 charges dialog: PASS in code (includes 242 fixes). Live: pending.
- 238 calc: PASS. 242 fixes verified.
- 239 ask-one: PASS in code. Live (focus, EN/AR, RTL, dark): pending.
- 240 Review screen: PASS in code, except criterion 3 focus-return is a suspected gap (re-render from dataChanged detaches the opener). Live: pending.
- 241 tests: FAIL on the orphan-link bullet (no test).
- 242 fixes (in 237 and 238): verified, both pass.

Owner live checks (pending, need the real app with the owner's login):
1. Charges dialog opens from a real subscription row (receipt button); shows charges, total, and the shared-merchant notice where relevant.
2. A "Probably stopped" row shows "Last paid {date}" (EN and AR); a stopped row with no last charge shows no date.
3. Review groups show (B, D, E, F, G cards, plus A list); one item of each kept case saves (B website, D link dialog, E price update, F cycle, G rate); the item leaves its group after the save.
4. Focus: on dialog open, after next item, and on close returns to the opener (suspected gap for walk saves in 240).
5. EN/AR, RTL and dark mode for the charges dialog, ask-one dialog and Review cards.
6. 44px touch targets and no clash between the row tap, the receipt button and the pencil.
7. Nav badge count after a save.
8. Case A: Assign, Make a rule, bulk select and "Ask one by one" still work.

- Re-check 2026-12-01 (coordinator): orphan-link test added in 241 (`web/tests/screens-smoke.test.mjs`); `node --test web/tests/` 224 pass, 0 fail. Automated criteria now pass; owner live check still pending.
