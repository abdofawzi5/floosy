# 368 — Component tests A (dialog, combobox, chips, toggles, date controls)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (1 test fails on a production bug in Chip)
- **Depends on:** 356, 357, 358, 359, 360
- **Can run in parallel with:** 369

## Goal
Vitest + Testing Library tests for tasks 356–360.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/356-*.md to 360-*.md
- web/tests/shared-components.test.mjs, combobox-render.test.mjs (old behaviour spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Each component: renders from props, each prop variation, keyboard behaviour (Esc, arrows, Enter), callback fired with the right value, RTL render.
- [ ] Queries by role and accessible name, not by class or test id where a role exists.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
Files (web/src/components/): Dialogs.test.tsx, Combobox.test.tsx, Chips.test.tsx, Toggles.test.tsx, DateControls.test.tsx, a.test-utils.tsx (renderThemed helper: theme + LTR/RTL). Vitest + Testing Library `fireEvent` (no user-event installed); one expect per test, no time waits.
Combobox covers sub, logo, icon, color, chip, unavailText, caller-string label, single/multi, searchMin, disabled skipping, Esc.
Checked: eslint and tsc clean on my files; full vitest 1026 pass, 1 fail.
BUG (production, not fixed): Chip.tsx `CloseGlyph` ignores the props MUI injects into `deleteIcon` (onClick), so clicking the remove icon never calls `onRemove`. Test `Chip > remove icon click fires onRemove` fails. Keyboard Delete works.
Left: repo-wide typecheck has errors in 369's Layout.test.tsx (not mine). Visual RTL only checked as mirror style and Arabic text, not in a browser.
