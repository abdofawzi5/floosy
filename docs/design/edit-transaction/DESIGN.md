# Floosy: edit any transaction (SMS edit, Bank said, hide, Edited chip) (task 176)

**Status: approved by the owner on 2026-11-30, with the Edited filter chip.** Files: `prototype.html` (reuses `../dashboard/prototype.css`; open from disk). The dashed "PROTOTYPE" bar and the "Simulate a save failure" checkbox are prototype-only; do not build them. Fully clickable: open a row, change type / account / rate / description, Save (the Edited chip and "Bank said" appear), Reset, Rename merchant, Hide (confirm), Hidden filter, Unhide. EN/AR and light/dark switch at the top.
Checked headless (Chrome, EN dark and AR light, form opens, no script errors). **Not checked:** a real 375 and 1280 click-through, every keyboard path. The prototype uses native selects where the build uses the shared combobox (`web/combobox.js`).
Builds: 177 (migration), 181 (form), 182 (chip + Hidden list), 185 (merchant dialog).

Decisions from the owner are final and not repeated here (see task 176). This file only designs them.

## One form, no second form
SMS rows open the manual form (`manual-transaction.js`) in a **bank mode**. Field order, top to bottom:

| # | Field | Bank mode |
|---|---|---|
| 0 | Header | "Edit transaction" + the Edited chip (when edited) + a Hidden chip (when hidden) |
| 1 | Locked block | Amount, Currency, Date shown read-only (lock icon, muted background). Text: "From your bank SMS. Amount, date and currency can't be changed." / من رسالة البنك. لا يمكن تغيير المبلغ والتاريخ والعملة. These are plain text, not disabled inputs (nothing to focus). |
| 2 | Type | the manual form's combobox. "Bank said" under it once changed. |
| 3 | Account | same combobox. "Bank said" under it once changed. |
| 4 | Rate | foreign rows only; same rate row, chip and preview as the manual form. Editable also after it was set. "Bank said" under it once changed. |
| 5 | Description (this row only) | the manual form's text field (up to 120). Placeholder = the name the row would show without it. "Bank said" under it once changed. |
| 6 | Merchant (all its rows) | read-only line: merchant name + bank descriptor underneath + **Rename** button. Help line. |
| 7 | Category, Tags, Note | the manual form's fields, unchanged. No "Bank said". |
Footer: **Hide** (secondary, left; **Unhide** instead on a hidden row), Cancel, Save. Manual rows keep Delete there. No Delete on SMS rows, ever.

Shared-component notes: "Bank said" is an **option of the shared field** (`bankSaid: { text, onReset }`), not a screen copy. The locked block is the same `.kv` list the detail dialog uses. One `chip.edited()` in `web/ui.js`.

## "Bank said" + reset
- Shown under a field only while the row has a stored change for it (`bank_values` has that key). Text: "Bank said: {value}" (info icon), then a ghost **Reset** button (min 44px; accessible name "Reset {field} to what the bank said").
- Reset puts the bank value back **in the field**; nothing is written until Save. After Save the hint disappears (the field equals the bank value) and so does the Edited chip if nothing else is changed. Changing a field back by hand to the bank value does the same.
- Value shown: Type "Expense"; Account "CIB debit ····4821"; Rate "@ 48.50 · Online rate" (or "By hand"); Description see below.
- **Rate:** "Bank said" is the first rate the row ever had (API or an earlier manual one). A pending rate that gets its first value is **not** an edit: no hint, no chip. Only a later change of an existing rate is.
- **Description:** "Bank said" shows the original description, or, when that is empty (today every SMS row), the name the row showed before: the merchant's name, or the bank descriptor when there is no merchant. Reset empties the field, so the row shows its merchant name again. EN "Bank said: Nile Taxi" / AR "قال البنك: Nile Taxi" (the value keeps its own direction, `dir=ltr`).
- Strings: EN Bank said: {v} / Reset / "Reset {f} to what the bank said". AR قال البنك: {v} / استعادة / "استعادة {f} إلى ما قاله البنك".

## Description (this row) vs merchant name (all rows)
Two separate controls, labelled by their reach:
- **Description (this row only)** / الوصف (هذه المعاملة فقط). Help: "Shown as the title of this row instead of the merchant name. Leave empty to use the merchant name." / يظهر كعنوان لهذا الصف بدل اسم التاجر. اتركه فارغًا لاستخدام اسم التاجر.
- **Merchant (all its rows)** / التاجر (كل معاملاته): read-only line, then **Rename** (secondary button; accessible name "Rename merchant {name}"). Help line: "Transactions of this merchant: {n}" / معاملات هذا التاجر: {n}. Rename opens the ONE shared merchant dialog (below), stacked in the same `<dialog>` (the form is replaced by the merchant dialog; Cancel or Save returns to the form with the typed values kept and the new name shown).
- **Both exist:** the list and the form header show the description. The merchant line adds: "The list shows your description for this row." / تعرض القائمة وصفك لهذا الصف.
- **No merchant** (922 rows today): the merchant line shows "No merchant" (muted), **no Rename button**, help: "No merchant matched this message. Use the description to name this row." / لم يُطابق أي تاجر هذه الرسالة. استخدم الوصف لتسمية هذا الصف. The description placeholder is the bank descriptor.
- List label rule everywhere (one helper, 181): description, else merchant display name, else bank descriptor.

## The shared merchant dialog (185)
Title "Rename merchant" / إعادة تسمية التاجر. Fields: **Name** (placeholder = bank name; max 80, no control characters, same as 010) and, only when the caller passes `domain: true` (Subscriptions does, the transaction form does not), the existing App domain field. Under Name: help "The new name applies to every transaction of this merchant." / يسري الاسم الجديد على كل معاملات هذا التاجر. plus the count line. Then "Bank name: {descriptor}" (`dir=ltr`) and a ghost **Reset to bank name** / استعادة اسم البنك (empties the field; saving an empty name stores null, so the bank name shows again). Footer: Cancel, **Save name** / حفظ الاسم. Error under the field: "Enter a name up to 80 characters, or leave it empty to use the bank name." / أدخل اسمًا حتى 80 حرفًا، أو اتركه فارغًا لاستخدام اسم البنك. Toast: "Renamed. Every transaction of this merchant shows the new name." / تمت إعادة التسمية. كل معاملات هذا التاجر تعرض الاسم الجديد. Rows with their own description keep it. Subscriptions keeps its own save toast and validation.

## "Edited" chip
`chip.edited()`: identical look to `chip.manual()` (gold), label **Edited** / **معدّل**. Placed on the title line of the row, after the name, in every list, search result and the form header. Shown only when `bank_values` holds a Type, Account, Rate or Description change. Category, tags, note, hide and merchant rename never show it. A row cannot be both Manual and Edited (manual rows have no bank values). Transactions gets an **Edited** filter chip (default proposal; cheap, lists exactly these rows). Drop it if you don't want it.

## Hide and unhide
- **Where:** a **Hide** button in the form footer (left, where Delete sits for manual rows). Not shown for statement rows or manual rows.
- **Confirm** (same pattern as the manual delete confirm; replaces the dialog body; focus starts on Cancel): title "Hide this transaction?" / إخفاء هذه المعاملة؟. Body: "It leaves every list, chart and total. It is not deleted, and a new sync will not bring it back. Find it under Transactions, Hidden." / ستختفي من كل القوائم والرسوم والإجماليات. لن تُحذف، ولن تعيدها مزامنة جديدة. ستجدها في المعاملات، ثم المخفية. Then amount and name. Buttons Cancel, **Hide transaction** / إخفاء المعاملة (primary, not danger: it is reversible). Toast: "Hidden. Find it under Transactions, Hidden." / تم الإخفاء. ستجدها في المعاملات، ثم المخفية. Failure banner: "Couldn't hide. Nothing was changed. Try again." / تعذّر الإخفاء. لم يتغير شيء. حاول مرة أخرى.
- **Hidden list:** a **Hidden** chip in the Transactions filter row (beside All, Edited). Rows show a muted amount, a Hidden chip with an eye-off icon, and open in the same form. Empty state: "Nothing is hidden" / لا شيء مخفي; "Transactions you hide appear here, so you can unhide them." / المعاملات التي تخفيها تظهر هنا لتتمكن من إظهارها. Hidden rows come from `transactions` with `hidden = true`; nowhere else.
- **Opening a hidden row:** same form, an info notice on top "This transaction is hidden. It is not in any list or total." / هذه المعاملة مخفية. ليست في أي قائمة أو إجمالي. Footer shows **Unhide** (secondary) in place of Hide. Unhide toasts "Unhidden. It counts again." / تم الإظهار. تُحسب مرة أخرى. and the row returns to every list and total. Save still works on a hidden row.

## States
| State | Design |
|---|---|
| Clean SMS row | no chips, no "Bank said"; locked block + all fields |
| Edited | Edited chip in header and list; "Bank said" under each changed field |
| Foreign, pending rate | rate row with "Rate pending" chip as in the manual form; typing a first rate is not an edit |
| Save fails | banner "Couldn't save. Nothing was changed. Try again." / تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.; typed values kept |
| Validation | the manual form's messages (description: "Say where or what (up to 120 characters)." applies as the max length only; description may be empty) |
| Long text | description and merchant wrap; descriptor is `dir=ltr` and wraps |
| Loading | buttons disabled while saving, as in the manual form |
| No permission | not applicable (single owner); a rejected write shows the save-failure banner |

## Layout, accessibility, RTL
Same dialog size as the manual form (`min(520px, 100% - 32px)`, scrolls inside; at 375 it fills the width). One column. All targets 44px; logical properties only; amounts, dates, rates, descriptors use `dir=ltr`. Locked values are text with a lock icon and a text explanation (not colour alone). "Bank said" is plain text next to its field, tied to it by `aria-describedby`; the Reset button has the long accessible name. Errors `role=alert`, status `aria-live=polite`. Contrast uses the existing tokens (checked in the dashboard design).

## Copy table (new strings, EN / AR)
Edited / معدّل · Hidden / مخفية · Hide / إخفاء · Unhide / إظهار · Description (this row only) / الوصف (هذه المعاملة فقط) · Merchant (all its rows) / التاجر (كل معاملاته) · Rename / إعادة تسمية · No merchant / بدون تاجر · From your bank SMS / من رسالة البنك · Reset / استعادة · Online rate / سعر إلكتروني · all other strings are inline above and in the prototype's `D` table.

## Open question for the owner
1. Add the **Edited** filter chip next to **Hidden** on Transactions? Default: yes (small, one chip).

## Out of scope
Code in `web/`, migrations, MCP server. Editing amount, date or currency of SMS rows. Editing or hiding statement rows. Deleting SMS rows.

## Approval
**Approved:** 2026-11-30 by the owner in chat. Change: keep the "Edited" filter chip beside "Hidden" on Transactions.
