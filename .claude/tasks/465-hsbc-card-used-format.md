# 465 — Parse HSBC "Credit Card ... has been used for" purchase SMS

- **Role:** executor (then tester)
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none (touches `mac-sync/parse.py`)

## Goal
HSBC changed its credit-card purchase SMS (in use since 2026-10-31) and the list `P` in `mac-sync/parse.py` no longer matches it. Add one `('charge', re.compile(...))` entry so the new format parses as kind `charge`.

New shape (made-up values):
`Your Credit Card ending with *** 1234 has been used for EGP 1250.00 on 21/12/2026 at FawryPF*Made Up Shop 2. Your available limit is EGP 50000.00`

Expected fields: kind `charge`, card = last 4 digits (`1234`), cur (`EGP`), amt (float, `1250.0`), merchant stripped (`FawryPF*Made Up Shop 2`). Merchant may contain `*`, digits, spaces, mixed case; it ends at `. Your available limit`. Amount may contain commas.

## Context (read only these)
- `mac-sync/parse.py` (list `P`, and how existing entries build card/cur/amt/merchant)
- `mac-sync/tests/` (existing test style)
- Rule: run `graphify query "parse.py P patterns"` before grepping source.

## Acceptance criteria
- [ ] The shape above parses to kind `charge`, card `1234`, cur `EGP`, amt `1250.0`, merchant `FawryPF*Made Up Shop 2`.
- [ ] Edge: merchant `CHILL OUT CAFE.` directly before ` Your available limit` parses with the merchant correct (decide and document in a test whether the trailing period is kept or stripped; the match must still succeed).
- [ ] Comma amount (e.g. `EGP 1,250.00`) parses to `1250.0`.
- [ ] Promo SMS such as "Shop now and pay in up to 12 installments ... with your HSBC credit card" (made-up text) still returns None.
- [ ] No change in results for any existing pattern (the new entry must not shadow earlier ones; place it so existing tests are unaffected).
- [ ] New tests in `mac-sync/tests/test_parse_hsbc_card.py` use made-up samples only (no real SMS text, amounts or card numbers).
- [ ] Tests pass: `python3 -I -m unittest discover mac-sync/tests`

## Out of scope
- Other HSBC formats (phone banking transfers, salary, TT).
- DB changes, migrations, resync of old messages.
- Any change to existing patterns.

## Result
Executor: added one `charge` entry at end of `P` in `mac-sync/parse.py` (no earlier pattern shadowed). Trailing period before ` Your available limit` is stripped (`CHILL OUT CAFE`). Self-checked with made-up samples (plain, comma amount, period edge, promo -> None); existing unittest suite passes. Tests file `test_parse_hsbc_card.py` left for tester.

Tester: added `mac-sync/tests/test_parse_hsbc_card.py` (8 tests: kind, card, cur, amt, merchant with `*`/digits, comma amount, trailing period stripped, promo -> None). Full suite passes.

Reviewer: no critical/major. Minor: pattern assumes single-token date (\S+); tests lack case with period inside merchant mid-string. Pattern last in P, no earlier pattern shadowed; test data made up.

Verifier (PASS): all 7 criteria proven. Evidence: unittest discover ran 49 tests, OK. Ad-hoc check with made-up samples: exact shape -> charge, card 1234, EGP, amt 1250.0, merchant `FawryPF*Made Up Shop 2`; `CHILL OUT CAFE.` -> merchant `CHILL OUT CAFE` (period stripped, match succeeds); `EGP 1,250.00` -> 1250.0; promo text -> None. New entry is appended last in `P` and parse() returns the first match, so no earlier pattern is shadowed; diff adds only lines. Test file uses made-up values only.
