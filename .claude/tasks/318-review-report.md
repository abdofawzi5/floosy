# 318 — Review: Report page

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (review: 0 critical, 1 major, 5 minor)
- **Depends on:** 317
- **Can run in parallel with:** none

## Goal
Read-only review of the diff from tasks 309–313 and 317.

## Context (read only these)
- .claude/tasks/309–313, docs/design/report/DESIGN.md, `git diff` of those commits

## Acceptance criteria
- [ ] One component per UI element: date range, combobox multiple, bar chart, KPI card, ranked list each exist once; the pace chart and single combobox unchanged in behaviour.
- [ ] Data: Cairo day edges, OR/AND filter rule, paging completeness, USD per-month conversion, v_spending-equivalent filter.
- [ ] No schema/RLS/grant change slipped in; `code-quality` checklist; smallest change.
- [ ] Findings by severity in Result; critical ones go back to the executor.

## Out of scope
- Editing code.

## Result

Verdict: no critical. One major (send back to executor), minor items optional. `node --test web/tests/`: 369 pass.

Checked OK: Cairo day edges (cairoDayOf + inclusive from/to, fetch by Cairo `month` column); OR within / AND across (select); USD per month at the row's Cairo month, missing months excluded and listed; refunds (kept in totals, skipped in count/biggest); paging (short-page stop, order by id); stale response guard (seq); combobox single mode unchanged (all multiple code gated); txRow without `spent` unchanged; pace chart uses shared chart.js, switchable labels passed; URL: from/to validated by rangeError, ids filtered to known options, URLSearchParams, no innerHTML; no schema/RLS change; tests use made-up data; nav tab last; Approved line honoured.

Major
1. web/screens/report.js:104 (changed) -> draw(): a filter change while a fetch is in flight, or after the error state, draws `raw` (rows of the OLD range) against the NEW range. Wrong figures shown (partial months) until the fetch lands, and after an error the error panel is replaced by wrong numbers with no retry. Fix: track `loaded` (set true in fetchAndDraw success, false at start/error); in changed(), call draw() only when loaded, else just hash()/clearBtn.

Minor
2. web/ui.js:7 imports rangeError from screens/tag-range-calc.js: shared component depending on a screen-folder module (layer inversion). Fix: pass an `error(from,to)` option, or move the pure helper next to ui.js/format.js.
3. web/style.css: no rules for `.filters` or `.report-filters` (report.js:92,175); the three comboboxes stack as plain blocks instead of the design's row on desktop. Add a grid (3 columns at >=900px).
4. web/ui.js dateRange: root `role="group"` has no accessible name (the old fieldset legend style `.drange legend` is unused). Add `aria-label` from labels (e.g. labels.group). Also labels.invalid is optional and falls back to the "reversed" text; document or require it.
5. web/combobox.js multiple mode: countLabel/removeLabel are required but undefined defaults throw (`countLabel(...)` at 2+ selected); clearLabel/doneLabel default to '' giving empty buttons. Fail loudly or default to the combobox's own S strings (en/ar already exist there).
6. web/screens/report.js:90 txLink: with 2+ selections in a filter the drill-down drops that filter, so "See all" / KPI links show more rows than the report. Documented in DESIGN as follow-up; keep, but note in the page or log it.

