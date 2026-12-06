# 426 — One shared component for left-to-right IDs, masks and numbers

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 421 (follow-up)
- **Can run in parallel with:** 425, 427

## Goal
Account masks, card numbers, domains and similar left-to-right text are wrapped in ad-hoc `<bdi>` with mixed styles. CLAUDE.md rule: one component per UI element. Add one shared component in `web/src/components/` (e.g. `Ltr`) and use it everywhere.

## Context (read only these)
- Files with `<bdi`: features/settings/RatesPanel.tsx, settings/tags/TagsPanel.tsx, subscriptions/{SubscriptionRow,SubLinkDialog,SoonCard,FindApp,PayCard}.tsx, merchants/{MerchantRow,MergeDialog,MerchantEditDialog}.tsx, transactions/TxFormFields.tsx, accounts/{AccountRow,AccountEditDialog}.tsx, review/{SuggestCard,MissingCard}.tsx, overview/HeroCard.tsx, components/{BankSaid,BarChart}.tsx, pages/login/LoginPage.tsx
- web/src/components/index (barrel, if any)

## Acceptance criteria
- [ ] One component renders `<bdi dir="ltr">` with an optional `nowrap` option (mask isolation: no line break inside). No screen-specific text or logic.
- [ ] Every `<bdi` above uses it, except inside the component itself. Where a usage is not LTR isolation (e.g. a bdi for an Arabic name), keep the behaviour and note it in Result.
- [ ] Rendering is unchanged (same text, same direction, mask stays on one line). Unit test for the component (AAA, one expect each).
- [ ] Pass: typecheck, lint, test, build in web/.
- [ ] Task file Status/Result updated; one WORKLOG entry.

## Result
- New `web/src/components/Ltr.tsx` (+ `Ltr.test.tsx`, 3 tests). All `<bdi dir="ltr">` usages converted (RatesPanel, TagsPanel, SubLinkDialog, FindApp, MerchantEditDialog, MerchantRow, AccountRow (nowrap+mono), AccountEditDialog, TxFormFields, BankSaid, BarChart, LoginPage).
- Kept plain `<bdi>` (auto direction, names/titles, not LTR isolation): SubscriptionRow, PayCard, SoonCard, MerchantRow title, MergeDialog, AccountRow title, SuggestCard, MissingCard, HeroCard.
- Checked: lint clean, vitest 1488 pass. typecheck/build blocked only by task 425's in-progress `invalidateKeys` errors, none in my files.

### Review
- Approved. Mask nowrap kept (AccountRow). Minor: new Ltr import placed above react imports in several files (import order, cosmetic). Minor: Ltr.test uses 3 tests, one expect each, OK.

### Verifier
- PASS 2026-12-06: typecheck, lint, test, build (no 500 kB warning), e2e 199 pass. 427: icons.json requests on signed-in #overview and #transactions = 0.
