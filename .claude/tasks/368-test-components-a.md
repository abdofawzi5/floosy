# 368 — Component tests A (dialog, combobox, chips, toggles, date controls)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
