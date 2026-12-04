# 310 — Combobox: `multiple` option

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 302 (approved by user). **Skip this task (Status: done, Result: "not needed") if the 302 design picks single-select filters.**
- **Can run in parallel with:** 307, 308, 309, 311, 312

## Goal
Add a `multiple` option to the existing shared `combobox` so the Report filters can pick several categories / tags / merchants. Single-select behaviour stays exactly as today.

## Context (read only these)
- docs/design/report/DESIGN.md (filters section)
- web/combobox.js (`combobox`, `filterOptions`, `nextEnabled`), web/combobox.check.mjs, web/tests/combobox-render.test.mjs
- web/ui.js `chipOf` (removable chips; import only)

## Files touched
web/combobox.js, web/tests/combobox-render.test.mjs (web/style.css only if the design needs a selected-check style)

## Acceptance criteria
- [ ] `combobox({ multiple: true, value: [ids], onChange(ids) })`: picking toggles an id, list stays open, selected options show `aria-selected="true"` and a check; the listbox has `aria-multiselectable="true"`.
- [ ] Selected values shown as removable chips per the design (via `chipOf` with `onRemove`), not a new chip copy.
- [ ] Without `multiple`, behaviour and DOM are unchanged (existing tests pass untouched).
- [ ] Keyboard: Enter/Space toggles, Escape closes, Backspace in empty search removes the last chip (if the design wants it).
- [ ] New tests for multiple mode: toggle on/off, onChange payload, chip remove.
- [ ] Tests pass: `node --test web/tests/` and `node web/combobox.check.mjs`

## Out of scope
- Screens using it (313). Other dropdowns.

## Result
web/combobox.js: `multiple`, `countLabel`, `removeLabel`, `clearLabel`, `doneLabel` options; exported `toggleValue`. Chips via `chipOf`. Clear/Done footer, Backspace in empty search removes last chip. web/style.css: small appended `.cb-chips`/`.cb-foot` block. Tests added in web/tests/combobox-render.test.mjs. combobox tests + `node web/combobox.check.mjs` pass; remaining `node --test web/tests/` failures are other tasks' files in progress (chart, report-calc, dateRange). Not checked in a real browser (stub DOM only).
