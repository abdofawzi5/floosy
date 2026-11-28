# 089 — Web: possible-duplicate warning (dropped)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** dropped — user decision 2026-11-29
- **Depends on:** none
- **Can run in parallel with:** n/a

## Goal
None. The owner only hand-adds spending that never arrives by SMS (cash and similar), so there is nothing to de-duplicate. Removed with it: `v_manual_duplicates`, the "keep both" storage in web/prefs.js, the Review "Possible duplicates" section and the Transactions marker. Do not build.

## Result
Dropped before start (user decision 2026-11-29). Number kept so later task ids stay stable.
