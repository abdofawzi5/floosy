# 431 — Chip icons ignore chip styles (AppIcon drops className)

- **Role:** executor
- **Complexity:** simple→normal   → model: sonnet
- **Status:** done
- **Depends on:** 429
- **Can run in parallel with:** 430

## Goal
Owner screenshot (live, tx dialog Tags): tag icon jammed against the chip's left border, big gap before the label, icon white instead of the tag colour. Live inspection: no element has `.MuiChip-icon`. MUI Chip clones `icon` with `className="MuiChip-icon"`; `web/src/components/AppIcon.tsx` does not forward `className` (or `style`/`sx`), so 429's icon margin/size/colour rules never apply.

## Acceptance criteria
- [ ] AppIcon forwards `className` (and `style`) to SvgIcon, keeping `fill: none`. Unit test: a passed className lands on the svg (AAA, one expect).
- [ ] In a live-like render (e2e harness, made-up data) the tag chip icon has class MuiChip-icon, 8px inline-start margin inside the chip border, 8px gap to the label, and the tag colour (or text colour when contrast < 3:1, per 429).
- [ ] Check other places that pass AppIcon into MUI slots that rely on className (Button startIcon, ListItemIcon, InputAdornment, Tabs icon); note any that now look different.
- [ ] Screenshots light, dark and RTL of the tx dialog tags in the scratchpad folder /private/tmp/claude-503/-Users-abdofawzi5-Workspace-floosy/e7c92632-807f-45df-8406-43286913217b/scratchpad/431/, viewed.
- [ ] Pass: typecheck, lint, test, build, e2e in web/.
- [ ] Task file Status/Result updated; one WORKLOG entry.

## Result
- Files: web/src/components/AppIcon.tsx (forward className/style), AppIcon.test.tsx (+1 test), web/e2e/tx-tag-chip.spec.ts (new: chip icon margin-inline-start 8px).
- Checks: typecheck, lint, test (1502), build, e2e (201) green. Screenshots light/dark/RTL viewed in scratchpad 431/: icon inset 8px, 8px gap, tag colour, RTL mirrors.
- Other slots: Button startIcon, ListItemIcon, StateEmpty icon wrap the icon in their own span (no clone), so unchanged. Only Chip clones. No Tabs/InputAdornment use AppIcon.
