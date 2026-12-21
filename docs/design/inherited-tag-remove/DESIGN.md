# Remove and restore an inherited tag: Transaction dialog (task 462)

**Approved:** YES, 2026-12-21, by the owner: prototype as shown (X on inherited chip; removed chip struck through with Restore beside it; disabled when reviewed).

Prototype: `prototype.html` (with `.css`, `.js`; CSP meta tag, no network, tokens from `web/tokens.css`). Dashed bar: language, theme, "Reviewed (locked)" toggle, "Next write" (works, slow, fails), Reset. Deep links: `?lang=ar&theme=dark&reviewed=1`. Made-up data only. Brand and style unchanged.

**Owner decision (given):** each inherited chip gets a remove (X) button. A removed tag stays listed, struck through, with a Restore button. Reuse the existing TagChip look.

## 1. Behaviour
- "Inherited tags" section keeps its place under the hand-tag toggles. Each chip: arrow icon, tag icon (tag colour), name, "From category X / account Y", then an X button.
- Press X: the chip becomes **removed** at once in place (same position, order does not jump): dashed border, sunken fill, name struck through, muted text, source text replaced by "Removed", X replaced by a **Restore** text button with an undo icon. Press Restore: back to the normal inherited chip.
- One line of help under the heading (always visible): "Removing an inherited tag means it no longer applies to this transaction: not in its tags, totals, or spending rule."
- Removed state is **not colour-only**: strike-through, dashed border and the word "Removed".

## 2. States (all in the prototype)
| State | What shows |
|---|---|
| Inherited | Chip with X |
| Removed | Struck, muted chip + "Removed" + Restore button |
| Reviewed | The existing "Reviewed and locked" `Notice`. X and Restore are **disabled** (no extra text per control), as hand tags are (`docs/design/reviewed-flag/DESIGN.md`) |
| Saving | Only the touched chip shows "Saving..."; every X and Restore is disabled until the write ends (one write at a time, like `useToggleTag`) |
| Error | Chip returns to its old state. Error `Notice` below the list: "Not saved / Could not change the tag. Nothing was changed." with a "Try again" button. Announced (`role=alert`) |

## 3. Accessibility
- X and Restore are real `<button>`s, 44px hit area (the visible chip stays 32px; the X button overlaps the chip padding).
- Names: "Remove tag {n} from this transaction", "Restore tag {n}" (names the tag, not just "X").
- Focus order: chip by chip, left to right (right to left in Arabic); within a chip, X or Restore only (the chip itself is not a tab stop). After a press the control swaps (X to Restore); build must keep focus on the new button of the same chip.
- Status message in the existing `role=status` live region: "Removed tag {n} from this transaction." / "Restored tag {n}." / error text.
- Focus ring 3px primary. Text contrast at least 4.5:1 including the muted removed text.

## 4. RTL
Arrow icon mirrors; X sits at the end side; logical CSS only. Switch language in the prototype to check.

## 5. Component change (one chip, no fork)
`Chip` already has `onRemove` and `removeLabel`. Changes:
- `TagChip` passes through two existing props: `onRemove?: () => void`, `removeLabel?: string` (no text inside the component).
- `TagChip` new option `struck?: boolean`: strike-through name, muted, dashed, sunken fill. Passed to `Chip` (same flag there).
- Restore is **not** inside the chip: the screen renders the shared MUI text `Button` (undo icon) next to the struck chip, with the labels passed from `txDetail` strings. Rationale: Chip takes only one action (remove); a second control inside it would need a new slot for one screen.
- Chip's X: 44px touch target, `disabled` greys it (already supported).
- All strings (`remove`, `restore`, `restore_l`, `removed`, help, status, error) are props from `web/src/i18n/txDetail.ts`.

## 6. Copy (EN / AR) to add to `txDetail.ts`
| Key | EN | AR |
|---|---|---|
| inh_help | Removing an inherited tag means it no longer applies to this transaction: not in its tags, totals, or spending rule. | إزالة وسم موروث تعني أنه لا ينطبق على هذه العملية: لا في وسومها ولا في المجاميع ولا في قاعدة الإنفاق. |
| removed | Removed | تمت الإزالة |
| remove | Remove tag {n} from this transaction | أزل الوسم {n} من هذه العملية |
| restore | Restore | استعادة |
| restore_l | Restore tag {n} | استعد الوسم {n} |
| s_rm | Removed tag {n} from this transaction. | تمت إزالة الوسم {n} من هذه العملية. |
| s_re | Restored tag {n}. | تمت استعادة الوسم {n}. |
| saving | Saving... | جارٍ الحفظ... |
| fail_t / fail | Not saved / Could not change the tag. Nothing was changed. | لم يتم الحفظ / تعذّر تغيير الوسم. لم يتغيّر شيء. |
| retry | Try again | حاول مرة أخرى |
Existing keys reused: `from_cat`, `tag_from*`, `lock_t`, `lock_b`.

## 7. Data and refresh (for 463)
A removal is a per-transaction exclusion (migration 459). Toggle refreshes only this transaction's detail and the lists/totals that show its tags, not other cards.
