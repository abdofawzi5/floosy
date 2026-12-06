# 370 — Review theme and shared components

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (review; 0 critical, 2 important sent back)
- **Depends on:** 368, 369
- **Can run in parallel with:** none

## Goal
Review tasks 355–369 against the approved theme design and the UI rules.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- .claude/tasks/355-*.md to 369-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 355–369 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: exactly one component per control, no screen text or fetching in `src/components/`, tokens only, ui-ux-standards §10 boxes ticked.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Review 355-369. typecheck, lint, vitest pass. No hex/any/fetch/dangerouslySetInnerHTML in components.
Important: Toast.tsx:19 role=status mounts with message (Snackbar unmounts when closed) -> first announce can be missed; keep a persistent live region outside Snackbar. IconPicker.tsx:~141 and ~121 two "Clear search" buttons on empty results -> drop the Button or give it a distinct label.
Minor: IconPicker.tsx load() duplicates the useEffect body (call load() in effect); '—' hard-coded at selectedName; `as HTMLElement` cast in onGridKey. TxRow.tsx lost old chargesButton (ui.js:324, used subscriptions.js:79, review.js:165): screen tasks must pass it via `end`/new prop (TxRow has no slot for it).

Fixed after 370: Toast persistent live region; IconPicker own empty-state label (showAll), effect calls load(), "—" moved to i18n, instanceof check; ListRow/TxRow `action` slot. Tests updated, gates green.
