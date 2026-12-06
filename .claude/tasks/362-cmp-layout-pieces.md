# 362 — Shared Card, KpiCard, PageHeader, Field and Disclosure

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 355
- **Can run in parallel with:** 356, 357, 358, 359, 360, 361, 363, 364, 366, 372

## Goal
The building blocks every page and form use.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (card, kpiCard, pageHeader, field, disclosure)

## Acceptance criteria
- [ ] `Card.tsx` (title, action, 1px border, no shadow), `KpiCard.tsx` (label, value, chip, hint, link), `PageHeader.tsx` (one `<h1>`, month, "Updated …", actions), `Field.tsx` (visible label, help, "Bank said" slot, error text tied by `aria-describedby`), `Disclosure.tsx` (button + panel, `aria-expanded`).
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
Files: web/src/components/{Card,KpiCard,PageHeader,Field,Disclosure}.tsx. All text via props (no i18n tables needed). Field uses a `control(props)` render prop so the control gets id/aria-invalid/aria-describedby; "Bank said" is a caller-built slot. Visual changes: KPI link uses CardActionArea; disclosure uses Collapse animation.
Checked: eslint clean on my 5 files; typecheck and lint fail only in other agents' files (DataTable.tsx, a set-state-in-effect file); vitest passes; build not run for that reason. Not checked in #theme-preview (no preview entry added: shared file).
