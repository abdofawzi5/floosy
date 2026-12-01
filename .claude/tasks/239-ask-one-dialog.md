# 239 — Shared "ask one question" dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** verified in code (243); owner live check pending
- **Depends on:** 234 (owner approval)
- **Can run in parallel with:** 235, 236, 237, 238

## Goal
One shared dialog component that asks one question about one value and saves it. Every Review case uses it. It holds no case-specific text, data or writes; the caller passes them.

## Context (read only these)
- `docs/design/subs-review-missing/DESIGN.md` (dialog spec), the prototype
- `web/ui.js` (`openDialog`, `dialogShell`, `dialogFooter`, `field`, `segmented`), `web/combobox.js`
- `web/dialogs/merchant-edit.js` (domain field and validation pattern to reuse)

## Acceptance criteria
- [ ] `web/dialogs/ask-one.js` exports `open({ question, control, value, options, validate, onSave, onSkip, next })`. `control` is one of the kinds DESIGN.md approves: `category`, `domain`, `yesno`, `choice`, `number`. Names may follow DESIGN.md.
- [ ] Domain input checks the same rule as `merchants_app_domain_check`:
  - it trims and lowercases;
  - it strips a pasted `https://` and path only if DESIGN.md says so;
  - otherwise it shows an error under the field.
  Bad values never reach `onSave`.
- [ ] `onSave` is awaited. While it runs, Save is disabled. If it fails, an error shows and the dialog stays open, so no input is lost. The "Next" flow moves to the next item after a save or skip.
- [ ] Keyboard and screen reader: focus goes to the control on open and returns to the opener on close, Esc closes, and the question is the dialog's accessible name.
- [ ] EN/AR (strings passed in or generic Save/Skip/Next only), RTL, dark mode.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Which cases exist, and the DB writes (240).

## Result
- Files: `web/dialogs/ask-one.js` (new), `web/tests/shared-components.test.mjs` (+1 test for `checkDomain`). No CSS change.
- API: `open(cfg)` with `control` = `category | domain | yesno | choice | number`. `yesno` = no control (DESIGN `none`); `choice` = segmented (cycle). Extra optional cfg keys: `hint`, `progress`, `saveLabel`, `label`. `next()` returns the next cfg (re-rendered in place, so focus return to the opener stays right) or nothing to close. `onSave` may throw or return `{error}`. `validate(value)` returns an error string. Number is passed to `onSave` as a Number. Exports `checkDomain`.
- Domain: trim, lowercase, same regex as migration 010; no https:// stripping (DESIGN says show an error).
- Focus lands on the control on open and after each next item; Esc/close/opener focus come from `openDialog`; the question is the dialog title (`aria-labelledby`).
- Not done: the "Suggested: like X / Use {category}" line for case A (240 can add via a cfg option if wanted); not drawn in a browser, checked only by `node --test web/tests/` (205 pass).

## Verification (243, verifier, 2026-12-01)
- Criterion 1 PASS: web/dialogs/ask-one.js:28 `open(cfg)`. Controls: category, domain, yesno, choice, number. DESIGN.md names differ (text, cycle, none); the task allows this.
- Criterion 2 PASS: `checkDomain` (ask-one.js:18-22) trims, lowercases, rejects >253 and bad regex; run before onSave (line 59), and `validate` before save (line 60). No https:// stripping (DESIGN says error). Tests: web/tests/shared-components.test.mjs:116-120 (good, uppercase, empty, https://, path, long).
- Criterion 3 PASS in code: save.disabled during onSave (line 62), error banner and dialog stay open (line 66), advance on success (line 67). Test: web/tests/screens-smoke.test.mjs:371-384.
- Criterion 4 owner live check pending: focus on control on open (focusControl line 34; for yesno there is no control, so focus falls to the dialog default), focus return via openDialog (ui.js:47-62), Esc, question as accessible name (dialogHead titleId).
- Criterion 5 owner live check pending: EN/AR, RTL, dark mode.
- Criterion 6 PASS: `node --test web/tests/` 221 pass.
