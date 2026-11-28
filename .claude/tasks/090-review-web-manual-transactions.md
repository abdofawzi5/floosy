# 090 — Review: manual-transaction dialog and entry points

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (writes to bank data; never below sonnet)
- **Status:** todo
- **Depends on:** 087, 088
- **Can run in parallel with:** 096

## Goal
Read-only review of the web side of Feature A against the 082 design and 011 rules.

## Context (read only these)
- web/dialogs/manual-transaction.js, web/screens/transactions.js, web/screens/overview.js, web/app.js, web/ui.js (diffs from 087–088; ui.js only if the tag toggle moved there)
- docs/design/manual-transactions/DESIGN.md, .claude/tasks/087–088

## Acceptance criteria
- [ ] Payloads match 011 (no id or api source; category required on spending kinds, null or a real category on flow kinds; merchant_id null or an existing merchant).
- [ ] Tag writes go through the shared tag-toggle path; a failed tag write after a saved row is reported, not swallowed.
- [ ] Untrusted text (description, merchant names/ids, account labels) only via textContent; no innerHTML or inline style.
- [ ] One component per UI element: no forked picker, chip or dialog.
- [ ] Delete cannot target an SMS row from the UI.
- [ ] Findings critical / major / minor with file:line; verdict.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->
