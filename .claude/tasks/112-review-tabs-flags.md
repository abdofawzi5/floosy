# 112 — Review: tabs component, Settings split, flags

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** done (no open critical; 2 major sent back)
- **Depends on:** 111
- **Can run in parallel with:** 114–125

## Goal
Review 109–111. Read-only.

## Context (read only these)
- web/tabs.js, web/tabs.css, web/screens/settings*.js, web/data.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: accessibility of tabs (roles, keys, focus), no `innerHTML`, CSP-safe styles, no behaviour lost in the split, `isOn` does no network call.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result

Reviewed 109-111 plus migration 012 (read-only). node --check passes on tabs.js, settings*.js, data.js. No innerHTML, no inline style= in tabs/settings files. Needs human click-through: tab keys in RTL, USD button states.

**No open critical.**

Major
1. web/screens/settings-view.js:59-61: the USD segment button is disabled by poking the DOM (`cur.children[1]`, `b.disabled`). `segmented()` (web/ui.js:126) has no per-option disabled option. Breaks the one-component rule and relies on child order. Fix: add `disabled` to segmented items (`disabled: it.disabled` on the button plus aria-disabled), pass `{value:'USD', disabled: usdOff}`, delete the DOM poke. The failure reset loop at line 49 also indexes children; keep it working with the option.
2. web/screens/settings-view.js:60 plus data.js:63: before migration 012 is live, `flagsAvailable()` is false, so `isOn('usd_view')` is false and USD is disabled. The help text says "Turn it on under Features", but the Features tab shows "not available yet". Dead end and lost behaviour (USD default was selectable before 111). Fix: gate with `flagsAvailable() && !isOn('usd_view')`.

Minor
- settings-features.js:28-41: two quick toggles of different flags both read `settings.features` before the first write lands (cache is only updated after success), so the second write can drop the first. The switch is not disabled while busy (`aria-busy` has no effect). Fix: disable the button while saving, or serialise saves.
- settings-features.js:33: the write replaces the whole `features` object, so a flag set from another device is overwritten. Acceptable now (single owner); note it.
- tabs.js:49 `onHash` fires `onChange`, but `settings.js` also re-renders on the same hashchange via app.js route(); harmless because route() runs first and destroy() removes the listener, but fragile. Worth a one-line comment.
- Tabs a11y OK: tablist/tab/tabpanel roles, aria-selected/controls/labelledby, roving tabindex, Arrow/Home/End, RTL flip, focus-visible styles. Panels use tabindex=0, fine.
- `isOn` is sync, reads cache only, no network. Unknown key throws (good). Migration 012: check function, grants and revokes look right; key list matches FLAGS (11 keys, same names).
- Split: db calls and toast keys in categories/tags/common match old settings-catalog.js; no references to the deleted file remain. Only made-up data seen.
