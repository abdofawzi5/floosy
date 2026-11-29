# 093 — Web: pure merchant-grouping module with selfCheck

- **Role:** executor
- **Complexity:** normal   → model: sonnet (string normalisation with edge cases)
- **Status:** done
- **Depends on:** 092 (approved)
- **Can run in parallel with:** 083, 084, 085, 086, 087

## Goal
New `web/screens/review-groups.js`: pure functions, no DOM, no fetch, following the pattern of `web/screens/chart-trend-calc.js`.

## Context (read only these)
- docs/design/review-groups/DESIGN.md (grouping rule)
- web/screens/chart-trend-calc.js (pure module + selfCheck pattern)
- supabase/migrations/001_schema.sql ~L79 (`rule_category` contains semantics)

## Acceptance criteria
- [ ] `groupKey(merchantId)` returns the normalised key per design, or null when no usable word.
- [ ] `groupMerchants(rows)` takes `v_review` rows, returns groups (key, members in input order, summed count/total) and singles; stable order as designed.
- [ ] `rulePattern(group)` returns the pattern and whether it matches every member with the same test as `rule_category` (case-insensitive contains).
- [ ] `selfCheck()` uses `console.assert` on made-up names only: processor prefix, case, digits, punctuation, trailing id/city, different brands not merged, a single never forms a group, empty/odd input, Arabic text does not crash.
- [ ] Only this new file.

## Out of scope
- review.js (094).

## Result
- Files: `web/screens/review-groups.js` (new). Exports `groupKey`, `groupMerchants` (-> `{groups:[{key,title,members,count,total}], singles}`), `matches(pattern,id)`, `rulePattern(group, pattern=key)` (-> `{pattern, valid, matchesAll, unmatched}`; accepts an edited pattern for the live status), `selfCheck`.
- Checked: `node --check`; `selfCheck()` passes (console.assert, throws if any fail). Fields used: `merchant_id`, `tx_count`, `total_egp` (v_review).
- Notes: `re:` uses JS regex (design Q6). Disclosure helper in ui.js and rule() refactor belong to 094.
