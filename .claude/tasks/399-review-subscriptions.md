# 399 — Review Subscriptions

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (changes requested: 4 major, 0 critical)
- **Depends on:** 398
- **Can run in parallel with:** 383, 389, 394, 404, 409, 415

## Goal
Review tasks 396–398.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/396-*.md to 398-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 396–398 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: Brandfetch request contains only the stripped name; answer validated.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
Read-only review of 396-398. No critical. Brandfetch check: PASS (brandSearch.ts:36-41 sends only `searchQuery(name)` in the path plus public client ID, credentials omit, no-referrer; answer kept only as string name + DOMAIN-valid unique domain, max 8; CSP allows the host; button hidden when ID empty; stale answers dropped).
MAJOR
1. Rule 1 (one component per element): row pencil/rename IconButton copied in features/subscriptions/SubscriptionRow.tsx:64 (also MerchantRow.tsx:54, AccountRow.tsx:60); FindApp.tsx:33 close button is another 44px copy; SubLinkDialog.tsx:120-130 hand-builds label + error for Currency/Cycle beside `Field`. Fix: shared icon-action button (generalise ChargesButton to take `icon`), and let `Field` wrap Segmented (aria-describedby on the cycle error).
2. 396 AC "summary and list are separate cards with separate keys" not met: PayCard, SoonCard, SubscriptionList, WatchCards all call useSubCard (hooks.ts:28-52), so one failing query (e.g. rates/merchants) turns every card into an error and all wait for the slowest. Fix: per-card hooks reading only their keys (PayCard needs subs, links, linked, merchants, rates; list also needs meta).
3. 397 AC "subscription_link_source sent as manual" unmet and not reconciled (Result says old dialog never wrote it; AC unchanged). Also 397 Result is stale (says fromTxn not wired, but dialogs.tsx:43-46 handles it). Fix: owner decides; amend AC or send it on create/link in useSubLinkForm.ts:49; update Result.
4. 398 gaps: no test of the link dialog form (useSubLinkForm: validate, create, delete + Undo restore, failure notices), SubChargesDialog, or "pick a result fills the domain" (AC says Find app mocked answer fills the domain; only hook level). No visual check at 375/1280, AR, dark for 396/397 (AC). Fix: RTL component tests with mocked fetch + client ID prop; browser check.
MINOR
- SubLinkDialog.tsx:85 form has no submit button, so Enter never submits (onSubmit dead); add hidden submit or drop onSubmit.
- brandSearch.ts:9 strips only TRAILING digit tokens; a digit token mid-name is still sent. Same as old spec; AC wording says "digit tokens stripped".
- useFindApp.ts:24 slices to 6, brandSearch.ts:28 to 8; pick one.
- FindApp.tsx:46 Tailwind used for border/radius (decoration, rule says layout only).
- config.ts:5 BRANDFETCH_CLIENT_ID is '', so Find app is off everywhere (feature effectively absent until set).
- Dropped visuals (disclosed): status chip icons, category colour dot.
- queryKeys.ts:65 `charges(linkId: string)` param is really a scope key; rename.
- Invalidation OK: LINK_KEYS = subscriptions.all, ref.linkedCharges, transactions.all, review.all (linkHooks.ts:8), one array, tested; no reload.
- Not mine: repo-wide lint failing in other screens; Shell.test placeholder routes (see 396).
Verdict: send 396 (#2), 397 (#1, #3) to executor; 398 (#4) to tester.

### Fixes (executor)
- Major 1: new `components/IconActionButton.tsx` (icon + label, 44px); `ChargesButton` now wraps it. Used by SubscriptionRow, MerchantRow (pencil, merge), AccountRow, FindApp close. `Field` got a `group` option (label is a span, no `for`); `Segmented` takes `aria-describedby`/`aria-invalid`; SubLinkDialog Currency/Cycle use `Field` + `Segmented` (cycle error tied by aria-describedby).
- Major 2: `useSubCard` became private `useCard({meta, rates})` with `usePayCard` (no meta), `useSoonCard` (no rates), `useListCard` (list, watch, dialogs). `SubCardFrame` takes a `card` prop. Unneeded queries are disabled and ignored, so a failing rates query errors only Pay, a failing meta query only Soon/List/Watch. Test: features/subscriptions/cardHooks.test.tsx. Limit: all cards still need subscriptions, links, linked charges and merchants, so those four failing errors every card (the rows cannot be built without them).
- Major 3: no code. `subscription_link_source` is a `transactions` column (migration 028), not on `subscription_links`; the link dialog writes only `subscription_links`, so there is nothing to send. 397 AC and Result amended; fromTxn is wired.
- Minors: hidden submit button so Enter submits; digit stripping left as the old code (trailing tokens only; stripping mid-name tokens like "4K" would harm real names); one Find result limit (8, old value); FindApp panel border/radius moved to MUI `sx`.
- Not touched: major 4 (tests, tester), config client ID, dropped visuals, `charges(linkId)` param rename (queryKeys is shared).
- Checks: typecheck, vitest (1448), playwright subscriptions*/merchants*/accounts* (33) green. Lint: only e2e/overview-requests.spec.ts errors (another agent's file).
