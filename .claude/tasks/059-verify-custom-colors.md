# 059 — Verify custom colours and icon library against criteria

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria, no design decisions)
- **Status:** todo
- **Depends on:** 058, 057, 055, 060, 061, 062
- **Can run in parallel with:** none

## Goal
Pass/fail of 052..058 and 060..062 acceptance criteria and a manual walk-through.

## Context (read only these)
- .claude/tasks/052..058, 060..062, web/icons.js, web/dialogs/icon-picker.js, web/vendor/lucide/, web/screens/settings-catalog.js, web/color-utils.js

## Acceptance criteria
- [ ] Each acceptance criterion of 052-058 and 060-062 checked and marked pass/fail with evidence.
- [ ] Walk-through (with a test category you can delete or disable): create with a preset, switch to a custom hex, see warnings for a near-white and a near-black colour, save, see chart/chip colour, switch back to a preset, reload. Icon walk-through: open the picker at 375 and 1280, search by name (`cart`) and by tag, pick a non-sprite icon, save, see it in chip/row/chart after reload; pick one of the old 16; open an existing category with an old name; repeat once in AR/RTL; keyboard only once; offline (library fetch fails) shows Retry and the 16 Suggested still work.
- [ ] `grep -rn 'style=' web/` shows no new inline style attributes.
- [ ] `grep -rn 'innerHTML' web/` shows none in the new files; `web/vendor/lucide/LICENSE` present; no request to a third-party host in the network log.
- [ ] Failures go back to the owning task; twice-failed tasks escalate one model level.

## Out of scope
- Fixing failures.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
