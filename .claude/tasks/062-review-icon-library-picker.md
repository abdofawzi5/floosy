# 062 — Review icon library and picker

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (CSP and untrusted-data handling, never below sonnet; normal diff)
- **Status:** done (approved, no open critical or major)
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

Reviewed 2026-11-29 (read-only). Checks run: `node web/icon-picker.check.mjs`, `node web/icon-lib.js` (both ok), `node --check`, node scan of icons.json (2140 icons, all names match NAME_RE, elements and attrs inventoried), alias resolution of all 16 old names (all resolve), CSP read.

**Critical:** none. **Major:** none.

Passed: no innerHTML or inline style; createElementNS with element and attr allowlist; stored name validated by NAME_RE before lookup, sprite path only for allowlisted keys so no value reaches `href`; CSP unchanged (`default-src 'self'`, fetch is same-origin); LICENSE ISC + MIT/Feather, README states version, origin, hash; lazy fetch only on non-sprite keys, cached promise, reset on failure so retry works; native modal dialog gives focus trap and Esc, focus returns to trigger, roving tabindex with RTL arrow flip, role=status count, alert on error, EN/AR keys match.

Minor:
1. web/icons.js ~L32: `!lib[name]` should be `!Object.hasOwn(lib, name)`. `constructor` passes NAME_RE and is truthy on a plain object, so `fill()` throws on `lib.constructor.n`. Worse: `svg.replaceChildren()` runs first, so the icon ends up blank, not the tag fallback. Fix with hasOwn (and clear children only after the check).
2. web/icons.js ATTRS lacks `fill`; 29 vendored nodes carry `fill="currentColor"` (e.g. brain-circuit, chart-quadrant dots) and render hollow. Add `fill` (value restricted to `currentColor`) or accept.
3. web/dialogs/icon-picker.js ~L47: `role=option` on `<button>` with `aria-selected` is acceptable but unusual; screen-reader behaviour needs a human check.
4. web/dialogs/icon-picker.js L52: random group id is fine but collides in theory; use a counter if it matters.
5. Hard-coded absolute `/vendor/lucide/icons.json`: breaks if the app is served under a sub-path. Fine for current hosting.

Needs human click-through: 375px and RTL layout, grid arrow keys (uses computed grid columns), SR announcement, offline retry.
