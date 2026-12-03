# Create a subscription from the transaction dialog (task 293)

**Approval:** approved by the owner on 2026-12-03: option (b) ghost button; unsaved note/category edits kept across the round trip; the new link is only a selection until the transaction dialog Save.

Prototype: `prototype.html` (with `prototype.css`, `prototype.js`; CSP meta tag, no inline script, no network, made-up data, tokens from `web/tokens.css`). The dashed bar at the top is not part of the app. The Subscription control in the prototype is a native select standing in for the shared `combobox()`. No new design system.

## Owner decisions already taken (applied)
1. After Save in the link dialog, the transaction dialog **reopens with the new link selected** in Subscription (focus on that field, toast "Subscription {name} created and selected.").
2. Merchant with no detected `subscriptions` row: `subscription-link.js` `open()` gets a small option to prefill from the merchant only (name = merchant, no fake row, price and cycle empty and required).
3. The shortcut is **hidden when the merchant has 1 or more links**. A second plan is added on the Subscriptions screen.

## Chosen presentation: (b) a ghost button under the dropdown

| | (a) Extra option at the end of the dropdown | (b) Ghost button under the dropdown (chosen) |
|---|---|---|
| Fit with the control | A combobox holds values. "Create..." is an action: picking it must not set a value, must open another dialog, then restore the old value on Cancel. | Button and field stay separate: value state is untouched. |
| Shared component | `combobox` needs a new `action` option kind (no value, own icon, no selected state, pinned last, excluded from search filtering, Cancel restores the previous value). Every other combobox pays for it. | None. Uses the existing `.btn .btn-ghost` and `ico()`. No combobox change. |
| Discoverability | Hidden until the list opens. The owner sees "None" in Automatic and does not look inside. | Visible next to the problem, with the field's help text. |
| Screen reader | Announced as an option of "Subscription", so it sounds like a value. | Announced as a button with its own name. |
| Long lists | With many links it sits below the fold of the list. | Always in the same place. |
| Cost | Higher (component change + risk to all dropdowns). | Lowest. One element in `transaction-detail.js`. |

Reason, one line: it is an action, not a value, and (b) needs no change to the shared combobox.

## Layout
Inside the existing Subscription `.field`, in this order: label, combobox, help text (`sub_help`), then the button, then a one-line help for the button. Button: `btn btn-ghost` with a plus icon (`ico('plus')`; executor checks that the icon exists in the sprite in `web/index.html`, and adds it there if not, since the sprite is shared) at the inline start, aligned to the field start (negative inline margin equals its padding, so the text lines up with the input). Min height 44px (token button height).

## Copy (the Subscription dialog adds these keys to its `T` tables)
| Key | EN | AR |
|---|---|---|
| Button | Create subscription for {merchant} | إنشاء اشتراك لـ {merchant} |
| Button help | Opens a form with the merchant and amount filled in. | يفتح نموذجًا بالتاجر والمبلغ معبّأين. |
| Link dialog title | Link to a subscription | ربط باشتراك |
| Source line, detected | Filled from the detected subscription: price {p}, cycle detected. You can change them. | عُبّئ من الاشتراك المكتشف: السعر {p}، والدورة محددة تلقائيًا. يمكنك تغييرها. |
| Source line, no detection | No subscription was detected for {m}. Name filled from the merchant; enter the price and pick the cycle. | لم يُكتشف اشتراك لـ {m}. عُبّئ الاسم من التاجر؛ أدخل السعر واختر الدورة. |
| After Save (toast) | Subscription {name} created and selected. | أُنشئ الاشتراك {name} وتم اختياره. |

Merchant name in the button: it wraps (`overflow-wrap:anywhere`, text aligned to the start, no truncation, so the owner always sees which merchant). Shown in the prototype with the "Long merchant name" case. The merchant name inside the Arabic sentence is isolated with `bidi()` (existing helper) so a Latin name does not scramble the sentence. Name field keeps `dir="auto"`, price `dir="ltr"`.

## States
| State | Shortcut | Notes |
|---|---|---|
| Charge/refund/declined, merchant has 0 links, detected subscription | Visible | Link dialog prefilled: name, price, cycle ("Detected" selected). |
| Same, no detected subscription | Visible | Link dialog: name = merchant, price empty, cycle required (no "Detected" option, as today for an add with no charge). |
| Merchant has 1+ links | Hidden | Dropdown, help text only. |
| Manual transaction, or kind not charge/refund/declined | Hidden | No Subscription field at all (unchanged). |
| Cancel in link dialog | n/a | Transaction dialog reopens unchanged (nothing saved), focus on the shortcut button. |
| Save fails (existing error text) | n/a | Stays in the link dialog with its existing error; nothing lost. |
| Save ok | Hidden (merchant now has 1 link) | Transaction dialog reopens, Subscription shows the new link selected, focus on that field, toast. |

Unsaved edits in the transaction dialog (note, category) are kept when the dialog reopens: the executor must rebuild it from the current in-memory values, not refetch. If that is not feasible, the executor must flag it before building. (See "Owner must decide".)

## Keyboard and screen reader
- Tab order: Subscription combobox, the shortcut button, then the rest of the form. Enter or Space on the button opens the link dialog.
- The button has `aria-describedby` pointing at its help line. Its name is the full label including the merchant.
- Dialog swap: the shared `#dlg` content is replaced; the new title is the `aria-labelledby` target and focus goes to the Name field. Esc closes as today; it behaves like Cancel (returns to the transaction dialog) when opened from here.
- After Save: focus goes to the Subscription field of the reopened dialog, and the toast (`role="status"`, polite) announces the result.
- Errors keep the existing `role="alert"` pattern under the field. Colour is never the only signal (icon + text).

## RTL
Switch with the bar (Language). Logical properties only; the plus icon sits at the inline start, the button text aligns to the start, the toast and dialog mirror. Amount and price stay `dir="ltr"`.

## Out of scope
Production code, the Subscriptions screen, adding a second plan from the transaction dialog.

## Owner must decide
1. **Unsaved edits:** when the transaction dialog reopens after the link dialog, keep the user's unsaved note/category edits (needs the executor to rebuild from memory), or accept that they reset (simple, but a lost note is annoying)? Recommendation: keep them.
2. **The new link is only a selection until the transaction dialog's own Save**, or is the transaction saved straight away with the link? Recommendation: selection only, saved with the dialog's Save, so Cancel on the transaction still discards the link choice (the subscription itself already exists after the link dialog's Save).
