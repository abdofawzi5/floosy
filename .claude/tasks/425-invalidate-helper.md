# 425 — One shared helper for "invalidate these query keys"

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 421 (follow-up)
- **Can run in parallel with:** 426, 427

## Goal
About 11 mutation hooks repeat the same "invalidate each key in a list" line. Move it into one helper in `web/src/services/queryClient.ts` and use it everywhere.

## Context (read only these)
- web/src/services/queryClient.ts
- Hooks calling `invalidateQueries`: features/settings/useSettingsMutations.ts, settings/tags/useTagsMutations.ts, settings/categories/useCategoryMutations.ts, subscriptions/linkHooks.ts, merchants/hooks.ts, transactions/formHooks.ts, transactions/detailHooks.ts, accounts/hooks.ts, review/missingHooks.ts, review/hooks.ts, checkin/hooks.ts

## Acceptance criteria
- [ ] One exported helper (e.g. `invalidateKeys(client, keys)`) in `services/queryClient.ts`, with one unit test (AAA, one expect).
- [ ] Every hook above uses it; no hand-written invalidate loop or repeated `invalidateQueries` list remains in features (grep shows calls only in the helper).
- [ ] The exported, tested `*_KEYS` arrays stay unchanged; the same keys are invalidated as before.
- [ ] Pass: typecheck, lint, test, build in web/.
- [ ] Task file Status/Result updated; one WORKLOG entry.

## Result
- Added `invalidateKeys(client, keys)` + `services/queryClient.test.ts`; replaced the loop in all 11 hooks (import added). `invalidateQueries` now only in the helper. `*_KEYS` unchanged.
- Checked: lint clean, vitest 1488 pass. Typecheck/build failed only on task 426's in-progress `Ltr` component (not my files).

### Review
- Approved. Same keys invalidated, no direct invalidateQueries left outside helper. Minor: queryClient.test.ts asserts via spy; fine.

### Verifier
- PASS 2026-12-06: typecheck, lint, test, build (no 500 kB warning), e2e 199 pass. 427: icons.json requests on signed-in #overview and #transactions = 0.
