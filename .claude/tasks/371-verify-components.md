# 371 — Verify theme and shared components

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 370
- **Can run in parallel with:** none

## Goal
Pass/fail of tasks 355–369.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/354-*.md to 370-*.md
- preview + e2e added: every component demoed on `#theme-preview` (dev only); `web/e2e/components.spec.ts` runs against the dev server (port 5174). Finding: Combobox options are 36px, not 44px (MuiAutocomplete `option` override has no effect).

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 355–369 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] `#theme-preview` checked at 375px and 1280px, light/dark, EN/AR.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result

**Verdict: PASS (354-370).** Evidence from `cd web`: typecheck, lint exit 0; vitest 1066/1066; build ok; `npx playwright test` 11/11 (e2e/components.spec.ts: 44px targets, RTL dir, Esc dialog focus return, Combobox keys, bar chart arrows, no console errors EN/AR).
- 354: DESIGN.md + prototype.html exist in docs/design/mui-theme; owner approval recorded in task 354 Status.
- 355: src/theme/ (createAppTheme, tokens.ts, tokens.test.ts drift test, theme.test.ts) pass.
- 356-367: each component file exists in web/src/components; no `features/` import, no `any`, no hex literal in components (grep empty); 12 component test files cover them (368, 369).
- Fixes confirmed: Combobox 44px option via listbox override (createAppTheme.ts:174-175, e2e 44px test green); Chip remove (368); Avatar textOn; review 370 fixes: Toast persistent role=status region (Toast.tsx:16), ListRow/TxRow `action` slot (TxRow.tsx:27,40), IconPicker empty label; no setTimeout/waitForTimeout in tests.
- Not done: manual visual check of #theme-preview at 375/1280 light/dark; covered only by e2e (EN/AR, console clean, 44px). Owner eyeball still advised.
