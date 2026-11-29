# Subscriptions: names, app logos, grouped transactions (task 071)

Status: approved by delegation 2026-11-29 (owner waived review).
Style, palette, type and tokens: unchanged, see `docs/design/dashboard/DESIGN.md` (brand is fixed, so `ui-ux-pro-max` was not needed for a new style). The prototype reuses `docs/design/dashboard/prototype.css` plus `subs.css`.
Open `prototype.html`. Top bar switches language, theme and the expanded-panel state (Loaded / Loading / Empty / Error). Click a row to expand, click the pencil to edit, click a transaction to see the detail stub. All merchants and amounts are made up.

## Row anatomy
Each subscription is one row in the existing four sections (attention, increases, renew 7, renew 30). The row is two siblings, never nested buttons:

| Part | What | Notes |
|---|---|---|
| Disclosure button (fills the row) | logo, text block, chevron | min height 56px, `aria-expanded`, `aria-controls` the panel |
| Logo | 40px rounded square `<img alt="">` from the domain; fallback = the merchant category icon in the `.cico` circle | decorative, the name labels the row. Fallback shows when no domain, when the image fails, and until the next Mac sync after a new domain |
| Name | `strong`: the owner's name, else the raw id | wraps, never truncates |
| Raw id | mono 12px, muted, `dir="ltr"`, only when a name is set | secondary line |
| Amount line | amount + `/ month` or `/ year` + renewal date | amounts keep their own currency |
| Chip | same chips as today (Probably stopped, Failing, old to new and %, in N days) | unchanged |
| Chevron | right when collapsed, turns down when open | RTL: mirrored (points left collapsed, down open) |
| Edit button | pencil `icon-btn`, 44 x 44px, at the **end** side of the row, outside the disclosure | `aria-label` "Edit {name}" |

Logo sits on the start side (left in EN, right in AR). Edit sits on the end side. Merchant ids and domains are `dir="ltr"` in both languages.

## Edit dialog
Reuses `openDialog` (bottom sheet under 900px, centred card from 900px). Title "Edit subscription". The raw id shows at the top as read-only mono text.

| Field | Rules | Help |
|---|---|---|
| Name | free text, `maxlength` 80, trimmed. Empty = show raw id | "Leave empty to show the original name." |
| App domain | `dir="ltr"`, `maxlength` 253, lowercased, trimmed, `inputmode="url"`. Empty = no logo | "For example example.com. Leave empty for no logo." |

Always visible under the fields (info icon, not a tooltip): "The logo appears after the next Mac sync. Until then the category icon shows."
Buttons: Cancel (secondary), Save (primary). Errors are inline under the field (warning icon + text, `role="alert"`, field `aria-invalid`), focus moves to the first bad field. Save closes the dialog and shows the toast "Saved". After saving a new domain the row keeps the fallback icon (the logo is not fetched yet).

| Error | EN | AR |
|---|---|---|
| Name too long (paste) | Name can be at most 80 characters. | الاسم لا يزيد على 80 حرفًا. |
| Domain invalid | Enter a domain such as example.com, without https:// or a path. | أدخل نطاقًا مثل example.com، بدون https:// أو مسار. |
| Domain too long | Domain can be at most 253 characters. | النطاق لا يزيد على 253 حرفًا. |

Domain check: labels of letters, digits and hyphens, a dot, a letter TLD (prototype regex in `subs.js`).

## Expanded group
Below the row, indented to align under the text (52px from the start). Lazy: loaded on first open, cached while the screen stays. Three blocks, in order:
1. **Total paid**: one big figure per currency (20px semibold). Currencies are never added. Declined charges are not counted.
2. **Price changes** (only if the price ever changed): one line per change "old → new" plus date. Hidden otherwise.
3. **Transactions**: newest first, one 44px-min row each: date, optional "Declined" chip, amount (end side), chevron. A row opens the existing transaction detail dialog (task 032). No Transactions-screen merchant filter.

States: **Loading** three skeleton bars (`stateLoading`). **Empty** "No transactions yet." + "Charges appear here after the next sync." (`stateEmpty`). **Error** `notice err` "Could not load the transactions." + Try again (`stateError`, retries only this panel). Closing keeps focus on the row button.

## Copy (EN / AR)
Edit {name} / تعديل {name}; Total paid / إجمالي المدفوع; Price changes / تغييرات السعر; Transactions / المعاملات; Declined / مرفوضة; No transactions yet. / لا توجد معاملات بعد.; Charges appear here after the next sync. / تظهر الرسوم هنا بعد المزامنة التالية.; Could not load the transactions. / تعذّر تحميل المعاملات.; Try again / حاول مرة أخرى; Edit subscription / تعديل الاشتراك; Name / الاسم; Leave empty to show the original name. / اتركه فارغًا لعرض الاسم الأصلي.; App domain / نطاق التطبيق; For example example.com. Leave empty for no logo. / مثل example.com. اتركه فارغًا لعدم عرض شعار.; The logo appears after the next Mac sync. Until then the category icon shows. / يظهر الشعار بعد المزامنة التالية على الماك. حتى ذلك الحين تظهر أيقونة الفئة.; Save / حفظ; Cancel / إلغاء; Saved / تم الحفظ. Full set in `subs.js` (`T`).

## RTL, themes, sizes
- RTL: `dir="rtl"` on `<html>`; logo and text start on the right, edit button on the left, chevron mirrored, panel indent flips (logical `margin-inline-start`). Numbers `<bdi dir="ltr">`; ids and domains `dir="ltr"`.
- Light and dark: tokens only (`--color-*`, derived `--muted-bg`, `--err-bg`...), no new colours. Logo has a 1px border so light logos hold on dark.
- 375px: single column, dialog is the bottom sheet, chip wraps under the amount line, all targets >= 44px. 1280px: same row in the content column (max 760px in the prototype; real screen keeps its card width), dialog centred.
- Motion: chevron turn 150ms, disabled under `prefers-reduced-motion`. Focus ring is the global 3px primary outline.

## Shared components reused (no forks)
- `openDialog` (web/ui.js) for edit and the transaction detail (`web/dialogs/transaction-detail.js`).
- Chip (`.chip` variants), `.icon-btn`, `.btn`, `.field/.input/.help/.err`, `.notice`, toast.
- `stateLoading`, `stateEmpty`, `stateError`.
- Category icon renderer (`.cico`) for the logo fallback.

**Options to add** (not new components):
1. The category icon renderer needs a "logo" option: given `{ logoUrl, categoryIcon }` it renders the `<img alt="">` (40px) and falls back to the category icon on `onerror` / when missing. One place, also usable by Transactions later.
2. A small shared disclosure helper (button with `aria-expanded` + panel) is needed. Check first whether the code already has one; if not, add one in `web/ui.js`, not inside `subscriptions.js`.
3. `stateLoading/Empty/Error` must be usable inside a panel (a container argument, as today).

## Data facts the build needs
Per-merchant `display_name` and `app_domain`, and the logo bytes (data URI) delivered by the sync, are data work in the other tasks of this feature. `<img src="data:image/png;base64,...">` keeps the CSP free of external image hosts.

## Not designed (flag)
A subscription that renews in more than 30 days and is neither stopped nor failing appears in no section today, so it cannot be expanded or edited. Suggest an "All subscriptions" section; needs an owner decision.

## Approval
2026-11-29: approved by delegation (owner waived review, per manager rules). Approved: this DESIGN.md and prototype.html as written. The owner has not seen the prototype; any change they ask for later goes back to the designer before 078 builds.
