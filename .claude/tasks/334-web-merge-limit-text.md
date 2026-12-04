# 334 — Merge dialog: remove the now-false "merchant comes back" notice

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 333 (only true once 031 is live)
- **Can run in parallel with:** 335
- **Files:** `web/dialogs/merchant-merge.js` only.

## Goal
After 031 a merged merchant no longer comes back, so the `limit` text ("If the bank later sends a message under an old bank name, that merchant comes back. Merge it again then.") is wrong.

## Context (read only these)
- `web/dialogs/merchant-merge.js` L13, L19 (`limit` strings en/ar), L66 (`notice({ kind: 'info', body: tr('limit') })`), L76 (`li(tr('limit'))`).

## Acceptance criteria
- [ ] `limit` removed from both `en` and `ar` tables and from both uses (the info notice and the confirm list item). Nothing else in the dialog changes.
- [ ] `grep -n "limit" web/dialogs/merchant-merge.js` finds no `tr('limit')` and no `limit:` key.
- [ ] Tests pass: `node --test web/tests/`
- [ ] `graphify update .` run.

## Out of scope
- Any other text, layout or component change; the design prototype in `docs/design/merchants/`.

## Result
- Files changed: `web/dialogs/merchant-merge.js` only (`limit` removed from en and ar tables, from the info notice, and from the confirm list). `grep -n limit` on the file returns nothing. `node --check` passes.
- Tests: `node --test web/tests/` passes before the change (exit 0) and fails after it (exit 1). One failure: `web/tests/screens-smoke.test.mjs` L674-689, test "merge dialog: confirm step warns, shows the known limit, ...", L676 asserts the removed text "If the bank later sends a message under an old bank name...". Fix needed: delete that assert (L676) and rename the test. That file is outside this task's scope, so it was not edited.
- `graphify update .` run (graph rebuilt, 6181 nodes).
- Next: a follow-up task to drop the L676 assert and the "known limit" test title, then re-run the tests and set this task to done.
- Unblocked by main session: `web/tests/screens-smoke.test.mjs` merge-dialog test now asserts the comes-back text is absent (title renamed). `node --test web/tests/`: 407 pass, 0 fail.
