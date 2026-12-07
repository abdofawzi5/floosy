# Reviewed flag: Review "Unreviewed transactions", locked detail dialog (task 442)

**Approved:** yes, by the owner on 2026-12-07 (section at the top of the Review page).

Prototype: `prototype.html` (with `prototype.css`, `prototype.js`; CSP meta tag, no inline script, no network, tokens from `web/tokens.css`). The dashed "PROTOTYPE" bar switches screen (Review / Transactions), EN/AR, theme, list state (normal, loading, empty, error) and "Next write" (works, fails, hits a locked row). Deep links: `?view=tx`, `?lang=ar&theme=dark`, `?open=3` (detail of row 3; rows 3, 6 and 9 are reviewed). All names and amounts are made up. Brand and style unchanged (`docs/design/redesign/DESIGN.md`); no new design system.

**Owner decisions (given):** mark reviewed one row at a time (no bulk, no checkboxes). Undo only from the Transactions page. No Undo on the Review page.

## Open questions (answer or accept the default)
1. **Which rows are "unreviewed". Resolved by owner:** `reviewed = false`, any kind, no date filter (everything before 2026-12-07 is backfilled as reviewed).
2. **Nav badge. Resolved by owner:** the badge does **not** count unreviewed transactions (it would be large and not an "answer me" item). The page's all-clear state **does** count them, as the brief says.
3. **A write that hits reviewed rows in bulk** (see section 3). Resolved by owner: the whole write fails with the lock message (matches 441).

## 1. Review page: "Unreviewed transactions"
- **Where (owner decision):** the **first** section on the page, above the merchant inbox and the "what's missing" cards. The "Show 5 more" cap keeps it short, so it does not push those sections far down.
- **Card:** shared `Card` with title "Unreviewed transactions", a count `Chip`, and a one-line sub text. The list is plain `TxRow`s in a `ul`.
- **Row:** `TxRow` (title = merchant, meta = date and category, amount). Tapping the row opens the existing detail dialog, editable, so the owner can fix the category first. `TxRow.action` holds **one** `IconActionButton` (check icon), name "Mark {merchant} reviewed", 44px. No checkboxes, no select-all, no bulk bar.
- **Sort and size:** newest first. First 5 shown, then a "Show 5 more" `Button` (full width, text). The line "Showing {a} of {n}, newest first." sits under the list.
- **After marking:** the row leaves the list, the count drops, a toast "Marked reviewed. To undo, open it in Transactions." No Undo action on the toast. The button is disabled while the write runs. On failure the row stays and a toast says "Could not mark it reviewed. Try again."
- **All clear:** the page shows the existing `StateEmpty` only when the inbox, the missing cards **and** this section are all empty.
- **States:** loading = `StateLoading` in this card only (the other sections load on their own); error = `StateError` with retry in this card; empty section = the card is hidden (not an empty card), unless the whole page is clear.
- **Data card:** unreviewed list = `["tx","unreviewed"]`. Marking refreshes only this card, the row's detail and the Transactions list, not the inbox or missing cards.

## 2. Transactions page
- **List:** a reviewed row gets one `Chip` "Reviewed" (check icon, success tone) in `TxRow.chips`. Amount and layout do not change. The row's accessible name ends with "Reviewed". No new filter in v1.
- **Detail dialog (reviewed row):**
  - A "Reviewed" chip beside the amount.
  - **One `Notice` (info)** at the top: title "Reviewed and locked", body "You cannot change a reviewed transaction. Mark it not reviewed to edit it.", action button "Mark not reviewed" (`Notice.actions`). This is the only explanation.
  - **Disabled, with no per-control text:** category, note, subscription picker and its "link" button, worth-it rating, rate field (foreign pending), tags, the lead button (Edit on SMS rows, Delete on manual rows), and Save. Cancel/Close stay enabled. Disabled controls use the sunken fill and muted text (contrast still at least 4.5:1 for the text; `aria-disabled` is announced).
  - "Mark not reviewed" unlocks **in place**: the dialog stays open, controls enable, toast "Marked not reviewed. You can edit it again." On failure: toast "Could not unlock it. Try again."
- **Detail dialog (unreviewed row):** an outlined "Mark reviewed" `Button` (check icon) under the summary. It is **disabled while there are unsaved edits**, with a hint "Save your changes first, then mark it reviewed." (so unsaved edits are never lost). Marking closes the dialog with the same toast as the Review page (no Undo in the toast; undo is the unlock button on this page).
- **Manual rows** behave the same: Delete and Edit disabled while reviewed.

## 3. Other screens when a write hits a reviewed row
**Choice: show the lock message in the existing error toast. Do not disable reviewed rows elsewhere.** Reason: these screens act on a merchant or a set of charges, not one visible row, so there is no row to grey out; and the lock is already enforced in the database (441), so the toast only reports it. Message (one string, one place): "This transaction is reviewed and locked. Mark it not reviewed in Transactions first." AR: "هذه العملية مراجعة ومقفلة. علّمها كغير مراجعة من العمليات أولًا."
Screens: subscription link / pick-existing-app picker (writes `subscription_link_id` on charges), the "link charges" action from a transaction, check-in tags, worth-it rating from the check-in, Review merchant category assign (when it rewrites existing rows' category). Each uses the existing `useToastStore.show` in its error path; no new UI.

## 4. Copy (EN / AR)
| Key | EN | AR |
|---|---|---|
| un_t | Unreviewed transactions | عمليات غير مراجعة |
| un_sub | Check each one, then mark it reviewed. A reviewed transaction is locked. | افحص كل عملية ثم علّمها كمراجعة. العملية المراجعة تصبح مقفلة. |
| mark | Mark reviewed | علّم كمراجعة |
| mark_x | Mark {n} reviewed | علّم {n} كمراجعة |
| marked | Marked reviewed. To undo, open it in Transactions. | تم التعليم كمراجعة. للتراجع افتحها من العمليات. |
| mark_fail | Could not mark it reviewed. Try again. | تعذّر التعليم كمراجعة. حاول مرة أخرى. |
| more | Show {n} more | اعرض {n} أخرى |
| un_shown | Showing {a} of {n}, newest first. | يظهر {a} من {n}، الأحدث أولًا. |
| reviewed | Reviewed | مراجعة |
| unrev | Mark not reviewed | علّم كغير مراجعة |
| unrev_done | Marked not reviewed. You can edit it again. | تم التعليم كغير مراجعة. يمكنك تعديلها الآن. |
| unrev_fail | Could not unlock it. Try again. | تعذّر فتح القفل. حاول مرة أخرى. |
| lock_t | Reviewed and locked | مراجعة ومقفلة |
| lock_b | You cannot change a reviewed transaction. Mark it not reviewed to edit it. | لا يمكن تغيير عملية مراجعة. علّمها كغير مراجعة لتعديلها. |
| lock_toast | This transaction is reviewed and locked. Mark it not reviewed in Transactions first. | (see section 3) |
| dirty | Save your changes first, then mark it reviewed. | احفظ تغييراتك أولًا، ثم علّمها كمراجعة. |
| all_t / all_b | All caught up / Nothing to review. New transactions appear here after a sync. | كل شيء مراجع / لا شيء للمراجعة. تظهر العمليات الجديدة هنا بعد المزامنة. |

## 5. Components (CLAUDE.md: one component per element)
Reused as they are: `Card`, `TxRow` (`chips`, `action`), `IconActionButton`, `Chip` (tone), `Notice` (`actions`), `Toast` store, `StateEmpty`, `StateError`, `StateLoading`, `AppDialog`, `Button` (MUI).
Options needed (add to the component, no fork):
- `Combobox`: `disabled?: boolean`.
- `RatingToggle`: `disabled?: boolean`.
- `TagToggles` / `TxDetailTags`: `disabled?: boolean`.
- `Field`'s control: pass `disabled` to the MUI `TextField` (no component change).
- `AppDialog`: none (`lead` and `primary` already take `disabled`).
**No new component.** A tiny `useReviewed` hook/service (443) holds the mark/unmark writes.

## 6. Accessibility and RTL
Check button 44x44, `aria-label` names the merchant; list is a `ul`; toast is `role=status` (existing); Notice is `role=status`; disabled controls keep their labels and the single Notice explains why; "Mark reviewed" focus returns to the list's next row after removal. Logical properties only; the check icon is not directional. RTL checked in the prototype (`?lang=ar`): rows, chip, notice, dialog footer mirror correctly, amounts keep "ج.م" before the number as in the rest of the app.

## 7. Flow
1. Review page, owner scans "Unreviewed transactions". 2. Optional: tap a row, fix category/note, Save. 3. Tap the check: row leaves, toast. 4. Later, on Transactions the row shows "Reviewed". 5. To change it: open it, "Mark not reviewed", edit, then mark reviewed again.
