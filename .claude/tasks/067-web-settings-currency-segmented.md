# 067 — Web: Settings default currency as segmented control

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done (executor, 2026-11-29)
- **Depends on:** 063 (decision approved)
- **Can run in parallel with:** 065, 066, 068

## Goal
Replace the 2-option native select (EGP/USD) in web/screens/settings.js (~L90) with the existing `segmented()` control (as theme and language), keeping the save, rollback on error and toast.

## Context (read only these)
- web/screens/settings.js, web/ui.js (segmented: read only)

## Acceptance criteria
- [ ] No `h('select'` in settings.js; label and hint (aria-describedby) kept.
- [ ] On write error the control returns to the saved currency and shows the fail toast; success calls dataChanged().
- [ ] Keyboard, 44px, EN/AR, light/dark.

## Out of scope
- settings-catalog.js (owned by 058); ui.js.

## Result
- Files changed: `web/screens/settings.js` only. The `<select id="set-cur">` is replaced by `segmented()` from `ui.js` (reused, not modified), with EGP/USD items and `{ label: tr('cur_l') }` as the group's aria-label.
- Hint kept: `aria-describedby="set-cur-h"` is set on the returned group element (segmented() has no option for it, and ui.js is out of scope). Visible label is now a `span.lbl` (same style as the old `.field label`), because a `<label for>` has no form control to point at.
- Save: no-op when the clicked value equals the saved one. On write error, aria-pressed is restored to the saved currency and the fail toast is shown. On success, `savedCur` is updated, the cur_saved toast shows, and `dataChanged()` is called.
- Checks: `node --check web/screens/settings.js` passes. `grep "h('select'"` returns 0. The 44px and focus styles come from the existing `.seg button` rules in style.css. Buttons are native, so keyboard works.
- Not checked (no browser): visual EN/AR and light/dark, and a live error-rollback click-through. Needs a human pass in Settings.
- Noted, not fixed: the `.field` label text uses `tr('cur_l')` from settings.js, which the catalog doesn't touch. Nothing else found.
