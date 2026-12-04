# 309 — Shared date-range component

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 302 (approved by user), 303 (same files)
- **Can run in parallel with:** 307, 308, 310, 311, 312

## Goal
Add the one shared from/to date-range component (with presets) named in the 302 design to `web/ui.js`.

## Context (read only these)
- docs/design/report/DESIGN.md (range picker section)
- web/screens/settings-tags.js lines 89–100 (current native date inputs) and web/screens/tag-range-calc.js (`rangeError`, `validDay`: reuse, do not copy)
- web/ui.js (`field`, `segmented`), web/format.js (`cairoToday`), web/style.css (`.drange-in`)

## Files touched
web/ui.js, web/style.css, web/tests/shared-components.test.mjs

## Acceptance criteria
- [ ] One exported component with the design's options (from, to, onChange(from, to), labels, presets). Labels and preset names come from the caller; no hard-coded screen text.
- [ ] Validation via `rangeError`; shows the caller's message for 'both' / 'order' / 'invalid' and does not call onChange with a bad range.
- [ ] Preset dates computed in Cairo days (`cairoToday`), both ends inclusive.
- [ ] Inputs keep `dir="ltr"`, labelled, keyboard reachable; light/dark and RTL OK.
- [ ] Test: renders, preset click calls onChange with expected dates for a fixed today, reversed dates do not call onChange.
- [ ] settings-tags.js is NOT changed (adoption is a later task, if wanted).
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Report screen (313). settings-tags migration to the component.

## Result
Added to web/ui.js: `dateRange({from,to,onChange,presets,labels,summary,id})` and pure `rangePresets(today, names)` (caller passes `cairoToday()`; component has no clock). Validation reuses `rangeError`; empty from/to map to missingFrom/missingTo, order to reversed (invalid uses labels.invalid or reversed). onChange never fires for a bad pair or on mount; bad range shows labels.showing. No style.css change needed (existing .drange rules suffice). Test added in web/tests/shared-components.test.mjs (passes, 15/15). Full `node --test web/tests/` has failures from parallel tasks' in-progress combobox.js/report-calc (`done?.addEventListener`), not from this task.
