# 291 — Review: Find app (data egress, CSP, UI rules)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (third-party egress and CSP: not below sonnet)
- **Status:** done
- **Depends on:** 290
- **Can run in parallel with:** none
- **Files:** read-only. Diffs of 287, 288, 289, 290.

## Goal
Check the change is safe and follows the house rules. Send findings back to the executor if needed.

## Acceptance criteria
- [ ] Only the typed name (after `searchQuery`) leaves the browser, and only on button press. No descriptor digits are added. No cookies, credentials or referrer are sent.
- [ ] The CSP adds only `https://api.brandfetch.io` to `connect-src`. `img-src` is unchanged. No Brandfetch icon URL is stored or rendered.
- [ ] API output is treated as untrusted: domains are validated, there is no `innerHTML`, and lengths are capped.
- [ ] One component per UI element: no forked picker or list. Any option added to a shared component is generic.
- [ ] EN/AR strings are complete. The privacy note matches the design.
- [ ] Findings are listed by severity in this file's Result.

## Result

Review 2026-12-02: no critical, no major. Approved with minors. Tests: node --test web/tests/ 292 pass.
All six criteria met: only searchQuery(name) leaves, on button click, credentials omit, no-referrer; CSP adds only api.brandfetch.io, img-src unchanged, no icon URL used; response domains regex-validated, lowercased, deduped, names sliced to 80, max 8, no innerHTML; shared listRow/avatar/notice/stateLoading/stateEmpty reused, no ui.js change; EN/AR keys complete and privacy text matches design.
Minor:
1. web/dialogs/subscription-link.js:181 wraps fName.node (already a .field) in another .field, and does not use field(...{extra}) as the design says. Nested field may double spacing. Fix: pass button/hint/panel via extra, or accept.
2. subscription-link.js:93,112,119: h3 id 'sl-find-t' is never referenced (aria-label used instead of aria-labelledby as design says). Dead id; use aria-labelledby or drop id.
3. brand-search.js:21 / subscription-link.js stop(): run++ drops stale replies but the fetch is not aborted; the name is still sent. Harmless (8s timeout), optional AbortController.
4. Referrer is suppressed but the browser still sends Origin and the owner IP (documented in ARCHITECTURE for IP). Note only.
