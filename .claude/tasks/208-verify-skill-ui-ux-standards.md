# 208 — Verify: ui-ux-standards skill

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done
- **Depends on:** 207
- **Can run in parallel with:** none

## Goal
Pass/fail of 207 against its criteria.

## Context (read only these)
- .claude/tasks/207-*.md, .claude/skills/ui-ux-standards/

## Acceptance criteria
- [ ] Every criterion marked pass/fail with evidence (e.g. WCAG SC numbers present and correct).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing the skill.

## Result
**Verdict: PASS** (third run, after fix round 3). All 207 criteria 1-7 pass; 208 criteria met by this Result, Status and WORKLOG entry.

Evidence (SKILL.md, 165 lines, read in full):
1. Sections: PASS. Nielsen 10 (sec 1), WCAG 2.2 AA with correct SC numbers/levels (sec 2; 2.4.13, 2.3.3, 1.4.8 flagged AAA), RTL (3), M3+HIG (4), finance (5), calm (6), type/spacing (7), dense dashboard (8, 8b). Tokens and style refs verified in run 2.
2. Style catalogue of 8 styles with use/risks and Floosy fit (sec 9): PASS.
3. Grouped checkbox checklist, 5 groups (sec 10): PASS.
4. Sources, no invented numbers: PASS. Line 8 states the convention: any claim without URL, SC number or NN heuristic name is a house rule; secs 3, 5, 6, 8, 9 carry scope lines. Previous failure "90%" is gone (line 74 now "neutrals for most of the screen", ~5 hues labelled house rule). Type weights reconciled: sec 6 line 80 defers to sec 7 line 92 (400/600, caption 500). Remaining unsourced numbers (44px gap 8px, 150-250ms, 45-75 chars, 16px iOS, ~5-7 items, ~5 series, 900px, 1080px) are all labelled house rule inline or covered by the convention. No claim is presented as external authority without a source. URLs (30) returned 200 in run 2; WCAG/NN/W3C claims spot-checked then.
5. Frontmatter name + description with UI trigger words; 165 lines (<300): PASS.
6. Owner note in 207 Result (add skill to CLAUDE.md "Tools installed"): PASS.
7. 207 Status done and WORKLOG entries exist: PASS.

Minor, non-blocking: line 110 NN/g shimmer claim has no inline URL (covered by convention); Apple/M3 pages were script-rendered and confirmed only via search (disclosed on line 8).
Owner step: add `ui-ux-standards` to CLAUDE.md "Tools installed". No code or skill edits made by verifier.
