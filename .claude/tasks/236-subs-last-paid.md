# 236 — Subscriptions: show "Last paid" on stopped subscriptions

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** verified in code (243); owner live check pending
- **Depends on:** 234 (owner approval)
- **Can run in parallel with:** 235, 238, 239 (not with 237: both touch `subscriptions.js`)

## Goal
A subscription with status `Probably stopped` shows the last date it was paid, using `last_charge` that is already in the row. The exact text and rules are in the approved DESIGN.md.

## Context (read only these)
- `web/screens/subscriptions.js` `line()` (meta line 2, `l2`), `T` strings
- `web/screens/sub-summary-calc.js` (`STOPPED`)
- `docs/design/subs-review-missing/DESIGN.md` section 2

## Acceptance criteria
- [ ] Stopped rows show "Last paid {date}" (EN) and its approved Arabic text, with the date formatted by `date(d, lang())`, in place of the renew text.
- [ ] A stopped row with no `last_charge` shows no "Last paid" text and no "Invalid date".
- [ ] Rows that are not stopped do not change.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Failing rows, unless DESIGN.md includes them. Any new query.

## Result
- **Files changed:** `web/screens/subscriptions.js` only. Added `lastp` strings (EN "Last paid {d}", AR "آخر دفعة {d}"). In `line()`, a `STOPPED` row with `last_charge` shows "Last paid" with the date (`date()` with day, short month, year) in place of the renew text. No `last_charge` falls back to the renew text. Other statuses unchanged.
- **Checked:** `node --test web/tests/` → 205 pass, 0 fail (one run had a failure in another task's in-flight test; it passed on the rerun). `node --check` on the file passes. `graphify update .` run.
- **Not checked:** no browser check of the row (the prototype is the reference; no screen render test covers this line). Orphan link rows have no `last_charge` and are never STOPPED, so they are unaffected.
- **Not done (out of scope):** Failing rows keep the renew text (owner question 6).

## Verification (243, verifier, 2026-12-01)
- Criterion 1 PASS in code: web/screens/subscriptions.js:53-55 (`STOPPED && last_charge` -> `lastp`, EN "Last paid {d}", AR "آخر دفعة {d}"), date via `date(..., lang(), ...)`.
- Criterion 2 PASS in code: no `last_charge` falls to the renew branch (line 55), no "Invalid date" path. Test: web/tests/screens-smoke.test.mjs:320-330 (Last paid shown with 2026; none when no last_charge).
- Criterion 3 PASS in code: only the STOPPED branch changed (line 53).
- Criterion 4 PASS: `node --test web/tests/` 221 pass.
- Owner live check pending: a real "Probably stopped" row shows "Last paid" in EN and AR.
