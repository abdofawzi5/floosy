# 069 — Review: combobox (accessibility and code)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 064, 065, 066, 067, 068
- **Can run in parallel with:** none

## Goal
Read-only review of web/combobox.js, its CSS and every swapped call site.

## Context (read only these)
- web/combobox.js, web/style.css (combobox section), the call sites from 065–068, docs/design/dashboard/ dropdown design

## Acceptance criteria
- [ ] ARIA correctness (roles, aria-expanded, aria-activedescendant, labelling), keyboard map, focus return, focus trap interplay with dialogs, screen-reader names in EN/AR.
- [ ] CSP: no innerHTML, no inline style=; no leaked listeners (outside-click, resize) after close or re-render.
- [ ] EN+AR search, RTL, light/dark, 44px, 375 sheet vs 1280 popover.
- [ ] `grep -rn "h('select'" web --include='*.js'` has no results outside vendor.
- [ ] Findings list with severity; critical ones go back to 064 or the call-site task.

## Out of scope
- Writing fixes.

## Result
