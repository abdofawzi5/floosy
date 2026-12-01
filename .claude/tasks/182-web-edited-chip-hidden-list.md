# 182 — Web: "Edited" chip in lists and the Hidden list

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component work from an approved design)
- **Status:** done (browser check is an owner step)
- **Depends on:** 181 (same web/ui.js)
- **Can run in parallel with:** none

## Goal
Show `chip.edited()` (same style as `chip.manual()`) on rows where `v_transactions.edited` is true, and add the Hidden list from the 176 design so a hidden row can be opened and unhidden.

## Context (read only these)
- docs/design/edit-transaction/DESIGN.md (from 176)
- web/ui.js (`chip`), web/screens/transactions.js (`row()`, filters, `fetchPage()`)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines; find every place `chip.manual()` is used and add the Edited chip there too.

## Acceptance criteria
- [ ] `chip.edited()` added to the shared `chip` in `web/ui.js`, label in EN and AR; no screen builds its own chip.
- [ ] Every list that shows `chip.manual()` shows `chip.edited()` for edited SMS rows; the detail/edit dialog header shows it too.
- [ ] Every list, search result and chart label names a row with the shared row-label helper from 181 (description, else merchant display name, else bank descriptor); no screen builds its own fallback.
- [ ] Hidden list per design: reads hidden rows (from `transactions` with `hidden = true`, since `v_transactions` leaves them out), opens them in the 181 form, Unhide returns them to all lists and totals.
- [ ] Hidden rows do not appear in normal lists, search, charts or totals (they come from views).
- [ ] "Edited" filter chip beside "Hidden" on Transactions, per design: lists exactly the edited SMS rows (owner approved 2026-11-30).
- [ ] `node --test web/tests/` passes.
- [ ] Checked in a browser at 375/1280, RTL, light/dark on made-up data (or listed as an owner step if no browser).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- The edit form (181), migrations, MCP server.

## Result
Files: web/ui.js (`chip.hidden()` EN/AR), web/index.html (eye-off icon), web/screens/transactions.js, web/screens/checkin.js.
- Transactions: Edited and Hidden added as options of the existing "Show" filter (same combobox, no new component). Edited = `v_transactions.edited = true`. Hidden reads `transactions` with `hidden = true` (all months, other filters off); empty state per design; hidden rows are dimmed with a Hidden chip and open via `manual-transaction.js open({ id })`, where Unhide lives. Normal rows show `chip.edited()` after the name; titles use `rowLabel(x)` (kind name fallback).
- checkin.js name now uses `rowLabel`. Detail dialog already showed the chip (181). Other lists (overview, charts) do not show row titles or `chip.manual()`.
- Checked: `node --test web/tests/` 35 pass; `node --check` on changed screens. No browser: 375/1280, RTL, light/dark, Hidden/Unhide flow are owner steps.
