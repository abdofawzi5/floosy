# 095 — Review: merchant groups in Review

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (verdict: approved with 1 major, no critical)
- **Depends on:** 094
- **Can run in parallel with:** 085, 086, 087, 088

## Goal
Read-only review of 093 and 094 against the 092 design.

## Context (read only these)
- web/screens/review-groups.js, web/screens/review.js (diff), docs/design/review-groups/DESIGN.md, tasks 093, 094

## Acceptance criteria
- [ ] Grouping never merges different brands in the selfCheck cases; rule pattern test matches `rule_category` semantics.
- [ ] Group assign reuses the bulk path; no duplicate code; rule only saved when it matches all members.
- [ ] textContent only, no innerHTML/inline style; one component per UI element.
- [ ] Findings critical / major / minor with file:line; verdict.

## Out of scope
- Editing files.

## Result
Verdict: no open critical. 1 major, 4 minor. selfCheck() passes (node run).
Criteria: grouping never merges brands in selfCheck (STREAMLY vs STREAMING, GOOGLE *CLOUDBOX vs *MAPFLOW) OK; `matches()` equals rule_category (001_schema.sql:84: `re:` = regex ~*, else case-insensitive contains) OK, JS vs POSIX regex gap accepted by design Q6. Group assign calls the same `assign(ids,cat,rule?)` as bulk, single update path, rule insert first, blocked unless matchesAll OK. textContent/h() only, no innerHTML/inline style OK.
MAJOR review.js groupCard (~L127-175) vs rule() (~L105-119): rule block forked. DESIGN.md L123 says turn `rule()` into one function with `{members, defaultPattern}`; 094 kept two (pattern input, err slot, help, aria-invalid handling duplicated). Breaks one-component rule/DRY. Fix: one `ruleBlock({pattern, members?, saved})` used by both.
MINOR 1 review.js assign(): no "N other merchants matched the rule too" toast (DESIGN.md L64). Pre-save status line covers it; add toast or amend design.
MINOR 2 groupCard toggle `aria-label` is "title, sub" without "Show/Hide merchants" (design L49); T keys show/hide unused. Add state word or drop unused keys. Icon is `list`, design says `layers`.
MINOR 3 card(r) uses items.indexOf(r) per card, O(n^2) for the id; pass index or key by merchant id.
MINOR 4 gst entry keyed by group word persists after success; if the group re-forms with saved=true the rule stays off/disabled. Clear gst key on success.
Needs human: expand/collapse, tri-state, partial-failure chip, EN/AR, dark, 375/1280.
