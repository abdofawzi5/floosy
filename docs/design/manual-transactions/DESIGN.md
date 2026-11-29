# Floosy: add any transaction by hand (task 082)

**Status: approved by delegation 2026-11-29 (owner waived review).** Approved: the shared "Add transaction" dialog below (replaces the cash-expense dialog), the planner's defaults as written, and the answers to the open questions (my recommendation in each). Builds: 083 and 087.
Files: `prototype.html` (reuses `../dashboard/prototype.css`; open from disk). The dashed "PROTOTYPE" bar is prototype-only; do not build it. The combobox in the prototype is a compact copy of the approved 063 look; the build uses `web/combobox.js`. Checked headless (Chrome, 1280 wide, dark, EN and AR): dialog renders with no console errors; add, errors, merchant picker open, EUR-with-rate. **Not checked (needs a human click-through):** 375 width (the combobox bottom sheet inside the dialog), light theme, every keyboard path, delete and tag-failed screens visually.

## Open questions (answered by my default, owner may change)
1. **Declined** is not offered as a kind. Default: not offered.
2. **Edit may change type, account and currency** (the DB shape rules still apply). Default: yes, all fields editable. Cheaper alternative: lock type and account on edit.
3. **Tag save fails after the row is saved:** keep the dialog open as an edit of the new row with an error banner and a "Save tags" retry (see below). Default: that.
4. **Flow kinds with no category** store the kind's default category (as SMS rows do). Default: as proposed.
5. **Currency control:** segmented EGP / USD / Other (Other reveals a 3-letter code). Default: this, not a long currency list.

## Entry points (all open the same dialog; `openCash` in app.js becomes `openAdd`)
| Where | EN | AR |
|---|---|---|
| Sidebar primary button, mobile floating button (accessible name) | Add transaction | إضافة معاملة |
| Overview empty-state button | Add transaction | إضافة معاملة |
| Transactions toolbar button (secondary style, beside search/filters; beside the title on mobile) | Add | إضافة |
Overview empty-state body: "Spending appears here after the next sync or when you add a transaction." / "تظهر المصروفات هنا بعد المزامنة التالية أو عند إضافة معاملة." Dialog titles: "Add transaction" / "Edit transaction" (إضافة معاملة / تعديل معاملة). The Transactions filter "Cash expenses" keeps its name.

## Fields (top to bottom) and who shows when
| # | Field | Component | Shown | Rule |
|---|---|---|---|---|
| 1 | Type | combobox (8 options, so searchable) | always | required. Help line under it changes per type (below). |
| 2 | Account | combobox | always | required. Options: each `accounts` row (bank + type + last digits) and "Cash". |
| 3 | Currency | segmented EGP / USD / Other | always | EGP default. Other shows #4. |
| 4 | Currency code | text input | Other only | 3 letters, not EGP, upper-cased on blur. |
| 5 | Amount | text input (decimal, LTR) | always | above zero, 2 decimals, label carries the currency. |
| 6 | Date | date input, `max` today (Cairo) | always | not in the future. |
| 7 | EGP per 1 {code} | text input + state chip + live preview | currency is not EGP | optional, above zero, up to 8 decimals. |
| 8 | Where or what | text input | always | required, up to 120 characters. |
| 9 | Merchant (optional) | combobox, first option "No merchant" | always | existing `merchants` only (labels from `merchantName()`); never creates one. |
| 10 | Category | combobox with colour lead | always | required for Expense, Refund, Cash expense (spending categories only). Optional for the five flow kinds: label becomes "Category (optional)", placeholder "Default for this type", every category pickable. |
| 11 | Tags (optional) | the shared tag toggle chips (`tagChip`/detail tag row) in a fieldset | always | multi-select. |
| 12 | Note (optional) | textarea | always | |
Footer: Delete (edit only, danger), Cancel, Save.

Type help lines (EN / AR), under the Type field: Expense "Counts as an expense." / يُحسب كمصروف. Refund "Reduces your expenses." / يقلل مصروفاتك. Cash expense "Paid in cash. Counts as an expense." / مدفوع نقدًا. يُحسب كمصروف. Salary "Money in. Counts as salary." / مال وارد. يُحسب كراتب. Transfer in "Money moving in. Not an expense." Transfer out "Money moving out. Not an expense." ATM withdrawal "Cash taken out. Not an expense." Card repayment "Paying off a card. Not an expense." (AR strings are in the prototype dictionary.)

## Cash and account pairing
Cash expense goes only with Cash; Cash goes only with Cash expense. The dialog switches the other field and says so in a polite status line (`role=status`) at the top of the form, never silently:
- Type becomes Cash expense, account is not Cash: account set to Cash. "Account set to Cash, because cash expenses are paid in cash." / تم ضبط الحساب على نقدي، لأن المصروف النقدي يُدفع نقدًا.
- Account becomes Cash, type is not Cash expense: type set to Cash expense. "Type set to Cash expense, because the account is Cash." / تم ضبط النوع على مصروف نقدي، لأن الحساب نقدي.
- Type changes away from Cash expense while account is Cash: account is cleared (so the owner picks a bank account). "Account cleared. Pick a bank account for this type." / تم مسح الحساب. اختر حسابًا بنكيًا لهذا النوع.
- Account changes from Cash to a bank account while type is Cash expense: type becomes Expense. "Type changed to Expense, because the account is a bank account." / تم تغيير النوع إلى مصروف، لأن الحساب بنكي.

## Validation (shown on Save, field by field; first bad field gets focus; `aria-invalid` + `aria-describedby` the message)
| Field | EN | AR |
|---|---|---|
| Type | Choose a type. | اختر نوعًا. |
| Account | Choose an account. | اختر حسابًا. |
| Amount | Enter an amount above zero, with up to 2 decimals. | أدخل مبلغًا أكبر من صفر، بحد أقصى خانتان عشريتان. |
| Code | Enter a 3-letter currency code, like EUR. EGP is the default, so pick EGP above for that. | أدخل رمز عملة من 3 أحرف، مثل EUR. الجنيه هو الافتراضي، فاختر ج.م أعلاه. |
| Rate | Enter a rate above zero, or leave it empty. | أدخل سعرًا أكبر من صفر، أو اتركه فارغًا. |
| Date | Pick a date, not in the future. | اختر تاريخًا لا يكون في المستقبل. |
| Where or what | Say where or what (up to 120 characters). | اكتب أين أو ماذا (حتى 120 حرفًا). |
| Category | Choose a category. | اختر تصنيفًا. |
Save failure (server): banner "Couldn’t save. Nothing was changed. Try again." / تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى. The server is the final check (DB constraints); client checks only mirror them.

## Merchant (optional) and the title
- Empty: the description is the row title, exactly as cash expenses read today.
- Set: the merchant name (`merchantName()`) is the row title and the description is the second line. The row's own category still wins (`category_override` is always set for spending kinds); picking a merchant does not change the category field.
- The merchant list searches by name (EN and AR). Help text: "Pick a saved merchant to use its name as the title. New merchants are not created here." / اختر تاجرًا محفوظًا ليصبح اسمه العنوان. لا تُنشأ تجار جدد هنا.

## Tags and a tag failure
Same toggle chips as the transaction detail (one shared tag chip component, passed the tag list and selected ids; no new component). Tags are written right after the row insert. **If the tag write fails:** the transaction exists, so the dialog does not close and does not offer to re-insert. It switches to the edit view of the new row, with an error banner "Saved, but the tags were not saved. The transaction is in your list. Try the tags again." / تم الحفظ، لكن لم تُحفظ الوسوم. المعاملة موجودة في قائمتك. جرّب حفظ الوسوم مرة أخرى. The primary button reads "Save tags" and retries the tag write only; Cancel closes (the row stays, untagged, and can be tagged in its detail). Same flow for the Edit save.

## Rate states (foreign currency only; EGP rows never show the rate row)
Every foreign row stores `fx_rate` null = pending. The rate row shows the field "EGP per 1 {code}" (AR: جنيه لكل 1 {code}), a state chip, a live preview, one help line and, when pending, a notice.
| State | Chip | Help line | Notice | Counts in totals |
|---|---|---|---|---|
| EGP | none (row hidden) | | | at once |
| Foreign, rate typed | "By hand" (`fx_source` manual; never overwritten) | | | at once. Preview "= EGP 1,046.00" (amount x rate, LTR). |
| USD, empty | warn chip "Rate pending" | "Leave empty and the Mac sync adds the online rate for that day." / اتركه فارغًا وستضيف مزامنة الماك السعر الإلكتروني لذلك اليوم. | info: "Waiting for the online rate. It is not in your totals until the next Mac sync adds it. You can also type a rate now." / بانتظار السعر الإلكتروني. لا يدخل في إجمالياتك حتى تضيفه مزامنة الماك التالية. ويمكنك أيضًا كتابة سعر الآن. | no, until the sync fills it (then "Online rate") |
| Other foreign, empty | warn chip "Rate pending" | "There is no online rate for {code}. Type the rate to count this in your totals." / لا يوجد سعر إلكتروني لـ {code}. اكتب السعر ليُحسب ضمن إجمالياتك. | warn: "Waiting for a rate. It is not in your totals until you type one. {code} rates are never filled in automatically." / بانتظار سعر. لا يدخل في إجمالياتك حتى تكتب واحدًا. أسعار {code} لا تُملأ تلقائيًا أبدًا. | no, until a rate is typed (edit the row) |
Chip and preview are in an `aria-live="polite"` region and update as the owner types. A cash expense can be foreign; it follows the same table. Saved-toast when pending: "Added. {type} {amount}. Waiting for a rate." / تمت الإضافة. {type} {amount}. بانتظار السعر. The Overview "waiting for a rate" notice and the Transactions "Waiting for a rate" filter already cover these rows (task 047); the wording there stays "USD" only for USD and names the code for others (build note for 083).

## Edit and delete
- Only `source = 'manual'` rows open this dialog (Edit button in the transaction detail, as today). Title "Edit transaction". All fields prefilled; Save toasts "Updated." / تم التحديث. A pending foreign row shows its pending state and can get a typed rate here.
- Delete (danger button, left of Cancel) replaces the dialog body with: "Delete this transaction?" / حذف هذه المعاملة؟; "It will no longer count in your totals. This can’t be undone." / لن تُحسب بعد الآن ضمن إجمالياتك. لا يمكن التراجع عن ذلك.; the amount and description; buttons Cancel (back to the form) and "Delete transaction" / حذف المعاملة. Focus starts on Cancel. Toast "Deleted. {type} {amount}." Failure banner: "Couldn’t delete. Nothing was changed. Try again."
- Success toast on add: "Added. {type} {amount}." / تمت الإضافة. {type} {amount}.

## Shared components used (no new component)
- Dialog shell: `dialog #dlg` + `openDialog`/`shell()` in `ui.js`/`cash-expense.js` (the cash-expense file becomes the add-transaction file; one dialog, not two).
- Combobox (063): type, account, merchant, category. **Options to add** (not new components): a `lead` for category colour (exists in 063); an option `placeholder`; an option `optionalFirst` is just a normal first option `{value:'', label:'No merchant'}`.
- Segmented control: currency EGP / USD / Other (existing, used for theme and language). It needs no new option.
- Tag chips: the detail dialog's tag toggle row, called with the tag list and selected set.
- Field wrapper, `.notice`, `.chip`, buttons, toast: existing.
- Build notes: the type/account pairing and the rate state are screen logic in the dialog, not in the components. Money and rate previews go through `money()`/`bidi()`.

## Layout, accessibility, RTL
- Dialog width as today (`min(520px, 100% - 32px)`); one column; Amount and Date share a row from 520px up. At 375 the dialog fills the width and scrolls inside; the combobox opens as the 063 bottom sheet.
- All targets 44px; logical properties only (mirrors in RTL); amounts and codes use `dir=ltr`. Western digits. Errors are text + icon, not colour alone. Esc closes an open combobox before the dialog. Status lines use `role=status` or `aria-live=polite`; error banners `role=alert`.
- Known issue carried from 063: a combobox popover inside a scrolling dialog is clipped in the prototype; the build renders the panel in the top layer (see 063 build notes).

## Out of scope
Duplicate detection (dropped by the owner, 2026-11-29): no warning, no Review section, no Transactions marker. Declined kind. Creating merchants. Auto-rating any currency except USD. Code in web/ or supabase/.
