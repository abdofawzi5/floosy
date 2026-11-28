# 067 — Web: Settings default currency as segmented control

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** todo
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
