# 096 — Verify: Review groups similar merchants

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria only)
- **Status:** done (PASS)
- **Depends on:** 095 (no open critical findings)
- **Can run in parallel with:** 090, 091

## Goal
Pass/fail every criterion of 093 and 094.

## Context (read only these)
- .claude/tasks/092–095, docs/design/review-groups/DESIGN.md

## Acceptance criteria
- [ ] `selfCheck()` run (node or browser console) with no failed asserts.
- [ ] Each 093/094 criterion marked pass/fail with evidence; no real merchant names or amounts in the Result.
- [ ] Verdict in Result.

## Out of scope
- Fixing anything.

## Result
Verdict: **PASS** (all automatable criteria proven; human click-through items listed below are "human check", not fail).

Checks run (2026-11-29):
- `node --check web/screens/review.js` OK; `node --check web/screens/review-groups.js` OK.
- `node -e "import('./web/screens/review-groups.js').then(m=>m.selfCheck())"`: exit 0, no assert output. selfCheck covers made-up ids only.
- Graphify query used before source reads.

093 criteria:
- groupKey returns key or null: PASS (review-groups.js L10-15; selfCheck generic/short/empty/null cases).
- groupMerchants returns groups {key,title,members,count,total} and singles, input-order members, largest total first: PASS (L18-34; selfCheck sums, order, singles).
- rulePattern returns pattern plus matchesAll, same test as rule_category: PASS (matches() L36-39 vs 001_schema.sql L79-87: `re:` = regex, else case-insensitive contains; selfCheck "unmatched listed").
- selfCheck uses console.assert on made-up names, covers prefix, case, digits, punctuation, city/id tail, brand split, single not a group, empty/odd, Arabic: PASS (L51-72).
- Only the new file: PASS (review-groups.js committed unchanged since cd7ce92; no other files in 093).

094 criteria:
- Collapsed by default, title, count, total, toggle button with aria-expanded, singles as before: PASS in code (ruleState open:false; disclosure() sets aria-expanded, ui.js L146-151; groupCard L164-190). Visual check: human check.
- Group assign uses the same path as bulk: PASS (groupCard go -> assign(ids, cat, rule); bulk bar -> assign([...sel], cat); single write path L73-86).
- Rule prefilled with rulePattern, editable, blocked when not matching all, one rules insert then assign: PASS (ruleState pat=g.key L148/165; ruleBlock read() L133-140 blocks on no_match; assign() L75 insert then L79 update).
- Per-merchant assign, make-rule, select-all, bulk bar still work: PASS in code (card() L89-107, select-all L204-205, bulkBar L192-199). Click behaviour: human check.
- Raw ids for writes/rules, merchantName() for names, textContent only, no innerHTML/inline style: PASS (grep for innerHTML and style= in review.js: none; h() sets text via textContent, dom.js L10; merchantName L100). EN/AR present (T object). Light/dark, 375 and 1280: human check.
- selfCheck still passes and only review.js changed: selfCheck PASS. "Only review.js" is a deviation: 094 appended a /* ---- 094 ---- */ block to web/style.css (lines ~563-566). Accepted under the parallel-run rules (appended CSS under a task header, CSP forbids inline style). Noted, not failed.

Fix-after-095 verified in code: ruleBlock shared by singleRule and groupCard (one rule UI); toast "other merchants matched" L82-85; toggle aria-label updated on toggle L173-178; idx Map L206 replaces indexOf; gst.delete on success L83. Icon: `list` is in the sprite (index.html symbol i-list); `layers` not used. Design's layers icon is a known deviation, not a criterion.

Human check needed (no browser): expand/collapse, tri-state group checkbox, rule validation messages, partial-failure chip, single and group rule flows, EN/AR, dark, 375/1280.

Open critical findings: none.
