# 222 — Review: redesign wave against ui-ux-standards

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review of a multi-file diff)
- **Status:** done
- **Depends on:** 221
- **Can run in parallel with:** none

## Goal
Read-only review of 213–221 against the design, the ui-ux-standards checklist and the component rule.

## Context (read only these)
- Diffs of 213–221, docs/design/calm-redesign/DESIGN.md, .claude/skills/ui-ux-standards/
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings by severity with file:line; checklist items marked.
- [ ] Confirms AUDIT.md P0/P1 items are addressed or explicitly deferred.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files.

## Result
Reviewed, read-only. Tests 159 pass. 0 critical, 2 major, several minor. P1 1/3/4/5/7 addressed; P1 2 (raw errors) partly open; P1 6 (undo) deferred by owner (review.js:63). Dead CSS: .bar, .trk, .tgs, .cc-item .ic, .heatmap .tbl, plus bargrp chipline fc-row fees-h fees-type gtx gtxs hide-d hide-m hist inhlist kpi kpis ltr-head mbar mbar-flat mlab sk-cards sk-hero span-half sub2w tagbox tot wide: remove. groupMerchants/groupKey: remove (keep matches, rulePattern). Full findings in the reviewer report.

## Fixes
- Settings errors: fixed EN/AR text only (no `{m}`), `console.error` kept (settings-common, settings-categories, settings-tags).
- review.js: rule drafts moved to module scope (`drafts`/`draftFor` in review-groups.js); only the saved key is deleted. Test added in misc-calc.test.mjs.
- review-groups.js: removed groupKey, groupMerchants, helpers, selfCheck; kept rulePattern, matches.
- style.css: removed dead .bar*, .trk (both), .tgs, .tagbox, .inhlist, .kpi*, .kv .tot, .tbl .fc-row, .sub2w, .chipline, .hist, .gtx(s), .ltr-head, .fees-h, .fees-type, .cc-item .ic, .heatmap th/td.end, .mbar*, .bargrp, .mlab, .hide-m/d, .ov .wide, .span-half, .sk-hero/.sk-cards. Kept .tbl td.end and .usd-view .end (not asked/possible users).
- node --test web/tests/: 160 pass.
