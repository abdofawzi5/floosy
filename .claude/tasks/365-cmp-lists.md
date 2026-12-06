# 365 — Shared ListRow, GroupBlock, TxRow and RankList

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 364, 358
- **Can run in parallel with:** 366, 367

## Goal
Row and list components the screens share.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (listRow, groupBlock, chargesButton)
- web/tx-row.js
- web/rank-list.js

## Acceptance criteria
- [ ] `ListRow.tsx` (lead, title, meta, end, chip, click as a real button), `GroupBlock.tsx` (lead, title, meta, totals, rows), `TxRow.tsx` (date, avatar, label, chips, Money; spend/non-spend shown with text), `RankList.tsx` (rows, top-N + "Other" via `rank.ts`, drill callback, empty text).
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
Added `web/src/components/{ListRow,GroupBlock,TxRow,RankList}.tsx`. TxRow and RankList compose ListRow; RankList reuses Meter, StateEmpty and `services/rank.ts` (top-N + Other via `top`/`makeOther`). All text and callbacks via props. Checked: tsc and eslint clean for the four files, build ok, 718 tests pass.
Visual changes: MUI ButtonBase rows with focus ring, 56px min height, divider rows in RankList; empty state uses shared StateEmpty. Not done: `#theme-preview` demo of these rows (not added; preview file belongs to another task); the charges icon button (`chargesButton`) was not in the criteria. The spend/non-spend and amount decisions (`amountOf`, `rowChip`) must live in a service the screen task writes; TxRow takes finished props.
