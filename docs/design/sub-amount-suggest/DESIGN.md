# Review: "Looks like {app}?" suggestions for shared-bill subscriptions (task 320)

**Approved:** 2026-12-04 by the owner. Design as in prototype.html, with the proposed defaults: card H after D; same-price warning is soft (no block); toast-only handling if linking fails after answer (a); refunds and declined count in "n charges".

Prototype: `prototype.html` (with `prototype.css`, `prototype.js`; CSP meta tag, no inline script or style, no network, tokens from `web/tokens.css`, fonts from `web/fonts/`). The dashed bar switches language, theme, screen state (normal, loading, no suggestions) and "Next write" (works or fails). Deep links: `?lang=ar&theme=dark`, `?state=loading`, `?step=ask` (the "Not this" question), `?step=link` (the create dialog), `?step=charges`. Made-up merchant `APP STORE BILL`, apps and amounts only. The style is the approved calm redesign; no new design system. Resize under 900px for mobile (dialogs become bottom sheets).

## Where it sits
New Review card **H**, order **A, B, D, H, E, F, G**. Reason: D and H both link charges to an app; E, F, G edit a plan field, so they follow. The card is **absent** when there are no suggestions (no empty card). It is **not counted** in the nav badge (a suggestion, not a gap, like D).

- Card title: "Looks like an app you track" (AR: "يبدو كتطبيق تتابعه"). Count badge = number of items.
- Help line: "These charges share one bank bill with other apps. The amount matches exactly one of them." (AR in prototype `T`).
- **No "Ask one by one"** on this card. Each item has two buttons already, so a walk adds nothing. This means `ask-one.js` gets no walk change.

## One item (one link plus all its candidate charges)
Built from `card` + a row in the `listRow` style but with two buttons, so the item is an `article`, not a button row. Top to bottom:
1. `avatar` with `linkLogo` (prototype shows the letter fallback), then the title **"Looks like {app}?"** (AR "هل هذا {app}؟").
2. Plan line when the link has a plan (for example "Premium"). Omitted if none.
3. Facts line: **"{n} charges of {amount}, {first month} to {last month}"**. One charge: "1 charge of {amount}, {month}". Amount in `bdi dir=ltr`.
4. End of the top row: the existing `chargesButton` (receipt icon) opening the existing subscription-charges dialog with `merchantId`, `currency`, `amount`, `shared: true`, `linkId`. Label "Show charges of {app}".
5. Buttons: **Yes, link** (primary) and **Not this** (secondary). Each has an `aria-label` that names the app: "Yes, link {n} charges to {app}" and "Not {app}? Choose what these charges are".

Arabic count forms (Intl plural, the build uses `Intl.PluralRules('ar')`): 1 "خصم واحد بمبلغ ...", 2 "خصمان بمبلغ ...", 3 to 10 "{n} خصومات بمبلغ ...", 11 to 99 "{n} خصمًا بمبلغ ...", 100+ "{n} خصم بمبلغ ...". The same five forms exist for the three toasts. English: one / other.

## Toasts (EN; AR forms in the prototype `T`)
| Action | Toast |
|---|---|
| Confirm | "Linked {n} charges to {app}." (one: "Linked 1 charge to {app}.") |
| Answer (a), link created and charges linked | "Created {name} and linked {n} charges." |
| Answer (b) | "{n} charges marked as normal transactions." |
| Write fails | "Could not save. Nothing was changed. Try again." (item stays) |
| (a) link created but linking charges failed | "Subscription created, but its charges were not linked. Use "Show charges" and link each one." |

## "Not this" follow-up (no write at once)
1. **Question dialog** = existing `web/dialogs/ask-one.js`, control `choice`. Title "What are these charges?". Hint "{n} charges of {amount}, not {app}. Pick one answer." Options (a) "It's a new subscription", (b) "Just a normal transaction". Nothing is preselected. Buttons: **Cancel** and **Continue** (`saveLabel`). Continue with no pick shows the existing field error "Pick one answer." (through `validate`). Close (x), Esc and Cancel change nothing; the suggestion stays and focus returns to "Not this".
2. **(a)** closes the question and opens `subscription-link.js` `open({ row, linkCount, fromTxn, onClose })`, prefilled from the charges' merchant, currency and amount (`?step=link`). On `onClose(newLinkId)` the item's charges get `subscription_link_id = newLinkId`, source `'manual'`, then the toast. Cancel in that dialog: nothing changes, the suggestion stays.
3. **(b)** writes `subscription_link_id = null`, source `'manual'` for all charges of the item. Toast above. While it runs, Continue is disabled with `aria-busy`; on failure the existing ask-one error banner shows and the item stays.

### Same-price warning (planner's note, design only)
When the owner creates a subscription on a merchant that already has a link with the **same currency and amount**, the create dialog shows a **warning notice, not a block**: "{app} on this bill already charges {amount}. The bank bill cannot tell the two apart, so future charges at this price will not be suggested. You can still create it." Create stays enabled ("Create anyway" is not needed; the notice already says so). It uses the shared warning notice style (`role=status`, warning icon, text, never colour alone).
- **How:** the check lives inside `subscription-link.js` in create mode, from the merchant's links the dialog already knows (it receives `linkCount`; the build reads the same list). One place covers every entry: this flow, the transaction dialog (commit 4688204) and Review case D. It re-evaluates when the owner edits price or currency in the dialog. It does not run when editing an existing link.
- This is why answer (a) always shows it in this flow: the suggested link has exactly the same amount. After creating, two links share the price, so rule R1 gives no suggestion for that price any more (zero or 2+ equal links).
- New option on a shared component: **none** if the dialog computes it. If the build cannot (links not available there), the caller passes one option `samePriceWith: [link names]`. Prefer the first.

## Shared components: new options
- `ask-one.js`: **one new option, `skipLabel`** (text of the secondary button, default "Skip"). The follow-up passes "Cancel" with `onSkip` doing nothing. Without it the dialog would show "Skip", which is wrong for a question you cancel. The `choice` control, `validate` and `saveLabel` exist already.
- `subscription-link.js`: the same-price warning (above). No new call option if computed inside.
- `card`, `avatar` (`linkLogo`), `chargesButton`, `toast`, subscription-charges dialog: used as is. Item markup is a screen-level composition of existing parts; no new component, no fork.

## States and behaviour
- **Busy:** pressing Confirm disables **both** buttons and the charges button of every item (one write at a time), Confirm shows "Linking..." and `aria-busy=true`. Text changes, so a screen reader hears it; no spinner needed.
- **Failure:** error toast above, buttons come back, nothing changed, focus returns to that item's Confirm.
- **Loading:** two skeleton rows with `role=status` and label "Loading". **No suggestions:** the card is not drawn at all. Review's own empty state is unchanged.
- **After an item disappears:** focus moves to the Confirm button of the item that took its place, else the previous item, else the Review `h1` (`tabindex=-1`) when the card is gone. The toast (`role=status`) announces the result.
- **Keyboard:** Tab order per item is Show charges, Yes link, Not this. Dialog: focus goes to the first option, Enter on Continue, Esc cancels.
- **Screen reader:** each item is an `article` labelled by its question; each button names the app (labels above); count and amount are inside the same text.
- 44px targets, 3px focus ring, RTL by logical properties (amounts `dir=ltr`), light and dark from tokens. Checked in the prototype in EN/AR, light/dark, wide and narrow.

## Data notes for the build (no migration)
Candidates per the task background (kinds charge, refund, declined; `auto`, no link; merchant has 2+ links; exactly one link equal in currency and amount). Item = link + all its candidates. Confirm: `subscription_link_id = link.id`, source `'manual'`. Months come from the charge dates.

## Owner decisions open
1. **Place of the card:** after D (proposed) or last?
2. **Same-price warning:** soft notice (proposed), or also block creating a duplicate price?
3. **Failure after (a):** the link exists but linking failed; the item then drops out of the list (two equal links). Proposed: the toast above plus linking by hand from "Show charges"/the transaction dialog. Accept?
4. **Refunds and declined** are included in "n charges" like rule R1. The count line does not separate them. Accept?
