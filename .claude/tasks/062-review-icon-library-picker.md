# 062 — Review icon library and picker

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (CSP and untrusted-data handling, never below sonnet; normal diff)
- **Status:** todo
- **Depends on:** 060, 061
- **Can run in parallel with:** 053, 054, 055, 056, 057 (read-only)

## Goal
Read-only review of the vendored Lucide data, the render path and the picker before 058 wires it in.

## Context (read only these)
- web/icons.js, web/icon-lib.js, web/dialogs/icon-picker.js, web/icon-picker.css, web/vendor/lucide/{README.md,LICENSE}, web/index.html (CSP), web/i18n.js (new keys)

## Acceptance criteria
- [ ] No innerHTML, no inline `style=`, no eval or dynamic script; attribute and element allowlist enforced for vendored nodes; a stored `icon` string can never inject markup or a URL (name validated before lookup and before use in `href`).
- [ ] CSP unchanged and sufficient; no third-party request; licence file correct and README states version and origin.
- [ ] Lazy loading really lazy (pages with only the 16 never fetch the JSON); cache and retry behave.
- [ ] Accessibility: focus trap, return focus, roving tabindex, names, status regions; RTL and 375 layout sane; EN/AR strings complete.
- [ ] Alias table checked against the vendored names (all 16 old names resolve).
- [ ] Findings listed critical/major/minor in Result; critical ones go back to 060 or 061.

## Out of scope
- Fixing issues yourself.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
