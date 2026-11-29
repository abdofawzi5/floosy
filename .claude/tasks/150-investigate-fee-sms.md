# 150 — Investigate: which bank and FX fees the SMS show

- **Role:** executor
- **Complexity:** normal   → model: sonnet (reads real SMS locally; privacy-sensitive analysis)
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 097–149 (read-only, local)

## Goal
Find out what fee and foreign-transaction cost information the CIB/HSBC SMS contain and what mac-sync/parse.py misses today. Output only masked shapes and counts.

## Context (read only these)
- mac-sync/parse.py (the `__main__` unmatched report), mac-sync/dump.py
- .claude/tasks/041 Status note (USD SMS carry no rate)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Runs locally only (`python3 -I mac-sync/dump.py` then `parse.py` unmatched report or a scratchpad script); nothing written into the repo except this task's Result.
- [ ] Result lists fee-like message shapes with every digit → `#`, merchant/card text removed, plus counts per shape and bank; whether a fee is a separate SMS, part of a charge SMS, or absent.
- [ ] Result states whether FX costs can be computed (needs bank EGP amount vs API rate) or not, and proposes: new kind `fee` vs a field on existing rows vs not possible.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Parser changes.
- Copying real SMS anywhere (including the scratchpad beyond the session).

## Result
Ran locally (dump.py to scratchpad, own masking script, scratchpad file deleted). No repo file changed except this task and WORKLOG. Corpus: 5602 SMS (CIB 5,5xx, HSBC ~50, plus OTP/promo senders). Shapes below are made-up generalisations; digits = `#`.

**Fee-like shapes found (count, bank, form):**
1. `Your credit card # was charged for EGP # at <M> on # ... the installment admin fees is EGP #` : 2, CIB. Fee is PART of the charge SMS (already matched as a normal `charge`; the fee amount is ignored).
2. `<Arabic> installed amount # from <M> on your credit card ... monthly instalment # over # months ... with deduction of # EGP admin fees` : 3 of 56 instalment SMS, CIB. Not matched by parse.py (all 56 instalment SMS are unmatched). Fee is part of the instalment SMS.
3. `... was charged for USD/EUR/SAR # at <M> ... available international limit to use is EGP #` : 138 non-EGP charges (USD 135, EUR 2, SAR 1), CIB. These carry NO EGP amount, NO rate, NO fee line. 116 mention the international limit; 15 USD ones have neither.
4. `Kindly note your account ***# was charged with IPN Outward ... amount EGP #` : ~600, CIB. "charged" = the transfer amount itself. No separate fee SMS for IPN.
5. Promo/notice only, no per-user amount (CIB, about 10): fee-change notices, e-wallet top-up fee of #%, card issuing fee, salary-account fee waiver, tax registration number footers. Not transactions.
6. ATM withdrawals (231): no fee in text. HSBC: no fee SMS at all (only 2 promos mentioning "no processing fees").
7. Not found anywhere: stand-alone fee/commission SMS, FX markup, ATM fee, annual/late/interest fee, VAT line.

**Can FX cost be computed?** No, not from SMS. A foreign charge SMS gives only the foreign amount; the EGP actually billed never appears (the only EGP figures are limits). Computing a cost would need the bank's EGP statement amount vs an API rate, which is not in the SMS. Task 041 note (USD SMS carry no rate) is confirmed.

**Proposal:**
- Separate `fee` kind: not possible, banks send no fee-only SMS.
- Field on existing rows: only for instalment admin fee (shape 1 on `charge`, shape 2 on an instalment row once parsed). 5 messages in total, so low value; suggest an optional `fee` numeric on the row, only if instalments get parsed.
- FX fees: not possible. Per the user's decision, the fees card shows bank fees only (instalment admin fees) and states on the card that FX costs are not visible in SMS. Manual entry (user types the EGP billed on the statement) would be the only route for FX cost.
- Side finding for the parser owner (out of scope): 56 instalment SMS ("تم تقسيط مبلغ") are all unmatched.

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.
