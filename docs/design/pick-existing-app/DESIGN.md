# Pick an existing app when linking (task 434)

**Approval:** approved by the owner 2026-12-07, with the four answers recorded in `.claude/tasks/434-design-pick-existing-app.md`.

Prototype: `prototype.html` (with `prototype.css`, `prototype.js`; CSP meta tag, no inline script or style, no network, made-up apps and amounts, tokens from `web/tokens.css`). The dashed bar at the top is not part of the app. It switches entry point, number of saved apps (3, 1, 9, none), language (EN / AR with RTL), theme (light / dark) and width (375 / 1280). The picker in the prototype is a stand-in for the shared `Combobox`. No new design system.

## What changes
`SubLinkDialog` gets a first step: an **App** dropdown. Choose a saved app and the dialog shows a summary plus one sentence saying what will happen. Choose **+ New subscription** and the existing add form appears, unchanged. Until a choice is made the form is hidden and the primary button is disabled.

## Layout (top to bottom)
1. Title and close button (as today).
2. **App** field: the shared `Combobox`, placeholder "Choose an app or add a new one", help text under it.
3. After choosing an existing app: a summary card (logo, name, price / cycle) and a notice with the consequence for this entry point. The add form stays hidden.
4. After choosing "+ New subscription": the existing add form, same fields and order, same Save.
5. Footer: Cancel, and the primary button. Label: "Link {n} charges to {app}" (D, H), "Use {app}" (transaction detail), "Save" (new). Disabled while nothing is chosen.

## The dropdown
- **Option row:** logo (letter avatar if none), app name, muted `price / cycle` at the end ("EGP 99 / month", amount in LTR). Names wrap, never truncate. Min height 48px.
- **Search:** the shared Combobox already shows a typing field above `searchMin` options (default 7); at or below it, a plain select. No change; shown with 9 apps.
- **"+ New subscription" row:** last, with a plus icon, primary colour, a divider above.
- **Sort:** as the Subscriptions screen (existing order). Nothing new.
- **No default:** nothing is preselected. The owner must choose, so a wrong guess never links charges.

### New Combobox option (one)
`pinned?: boolean` on `ComboOption`. A pinned option is drawn last, sticks to the bottom of the open list, and is **never removed by the search text**. Without it, typing "net" would hide "+ New subscription" exactly when no saved app matches. It is a real value (`'new'`), selected and shown in the field like any other, so the "action row" objection from `txn-create-subscription` (a combobox holds values) does not apply. No other Combobox change.

## Rule per entry point
| Entry point | Shows picker | Apps offered | Picking an app | "+ New subscription" |
|---|---|---|---|---|
| **Review D** "Not linked to an app" | Yes, when the user has 1+ saved apps | All saved apps | Links that merchant's charges that are still automatic and unlinked to the chosen app (same guarded `relink` as H). Manual links stay. The app's own merchant is **not** changed. Toast: "Linked {n} charges to {app}." | Existing add form; saves, then links as today |
| **Review H** "It's a new subscription" | Yes, when 1+ app remains after excluding the current one | All saved apps **except the suggested one** (these charges are "not this" app). Note under the field: "{cur} is not offered: these charges are not {cur}." | Relinks the card's charges to the chosen app (guarded: still automatic and unlinked). Toast: "Linked {n} charges to {app}." | Existing add form; saves and links (the `created` path) |
| **Transaction detail** "Create subscription" | Yes, when 1+ saved apps | All saved apps | Closes the dialog, returns to the transaction with that link **selected**. Only this transaction. The write stays the existing manual link, and only happens on the transaction's Save. Toast: "{app} selected. Save the transaction to keep it." | Existing add form; as today (new link selected on return) |
| **Edit a link** | **No** | n/a | n/a | n/a. Edit already has a link; the dialog is the add form for that link, as today. |
| **Detected row, "Link to an app"** (Subscriptions screen) | **No** | n/a | n/a | n/a. This row exists to turn a detected charge into a link: the form is prefilled from the charge. Review D is where the user links charges to an app they already have. |
| Add subscription (Subscriptions screen, no merchant) | **No** | n/a | n/a | Add form, as today. There are no charges to move. |

## Empty state
No saved apps (or, for H, none left after excluding the current one): **no dropdown at all**. The dialog opens straight on the add form, with a one-line note "You have no saved apps yet, so this goes straight to the add form." (for H with exclusion: plus the exclusion sentence). Title becomes "Add subscription". The user is never shown a dropdown with only "+ New subscription".

## States
| State | What the user sees |
|---|---|
| Nothing chosen | Placeholder; no summary, no form; primary disabled |
| List open | Options (search above 7), pinned "+ New" at the bottom; Esc closes and returns focus to the field |
| App chosen | Field shows logo and name; summary card; consequence notice (D and H warn-coloured because they change many charges; transaction detail is info); form hidden |
| "+ New" chosen | Field shows "+ New subscription"; add form revealed below; focus moves to Name; status line "New subscription form opened. Fill the fields below." |
| Change choice | Switching from "+ New" to an app hides the form. Typed values are dropped (the form is not saved); keeps it simple |
| Search with no match | "No app matches" and the pinned "+ New" row still shown |
| Empty | See above |
| Saving / error | The existing dialog saving state and error notice. Not redesigned |

## Strings (new, EN + AR)
All go in `web/src/i18n/subscriptions.ts` (`lk_*` keys); the two toasts for D and H in `review.ts` can reuse `t_confirm_*` ("Linked {n} charges to {app}"), so only the transaction toast and the dialog strings are new. Exact text is in `prototype.js` (`S.en`, `S.ar`).
| Key | EN | AR |
|---|---|---|
| Field label | App | التطبيق |
| Placeholder | Choose an app or add a new one | اختر تطبيقًا أو أضف اشتراكًا جديدًا |
| Help | Pick an app you already track, or add a new subscription. | اختر تطبيقًا تتابعه بالفعل، أو أضف اشتراكًا جديدًا. |
| New row | + New subscription | + اشتراك جديد |
| Search label | Search apps | ابحث في التطبيقات |
| Per month / year | month / year | شهر / سنة |
| H excluded note | {cur} is not offered: these charges are not {cur}. | {cur} غير معروض: هذه الخصومات ليست {cur}. |
| D consequence | Links the {n} automatic charges of {m} that have no app to {app}. Charges you linked yourself stay as they are, and {app} keeps its own merchant. | يربط {n} خصومات تلقائية من {m} بلا تطبيق بـ {app}. الخصومات التي ربطتها بنفسك تبقى كما هي، ويحتفظ {app} بتاجره. |
| H consequence | Moves these {n} charges of {m} from {cur} to {app}. {cur} keeps its other charges. | ينقل هذه الخصومات ({n}) من {m} من {cur} إلى {app}. يحتفظ {cur} ببقية خصوماته. |
| Transaction consequence | Selects {app} for this transaction only. Press Save in the transaction to keep it. | يختار {app} لهذه المعاملة فقط. اضغط «حفظ» في المعاملة للإبقاء عليه. |
| Primary, many / one | Link {n} charges to {app} / Link 1 charge to {app} | ربط {n} خصومات بـ {app} / ربط خصم واحد بـ {app} |
| Primary, transaction | Use {app} | استخدم {app} |
| Toast, transaction | {app} selected. Save the transaction to keep it. | تم اختيار {app}. احفظ المعاملة للإبقاء عليه. |
| Empty note | You have no saved apps yet, so this goes straight to the add form. | ليس لديك تطبيقات محفوظة بعد، لذلك ننتقل مباشرة إلى نموذج الإضافة. |
| Form revealed (status) | New subscription form opened. Fill the fields below. | فُتح نموذج الاشتراك الجديد. املأ الحقول أدناه. |
| H title | Which app is it? | أي تطبيق هو؟ |
Plurals for the primary button and notices follow the existing `_one/_two/_few/_many/_other` pattern in `review.ts` (Arabic has all six forms); `{app}`, `{m}`, `{cur}` are isolated with bidi marks.

## RTL
`dir="rtl"` from the bar. Logical properties only. Chevron and logo sit at the inline ends; amounts are LTR inside Arabic text (`bdi`), app and merchant names `dir="auto"` and wrapped in bidi isolates inside sentences so a Latin name does not scramble the Arabic.

## Accessibility
- The field is the shared Combobox (`role="combobox"`, `aria-expanded`, `aria-controls`, listbox of `option`s, Arrow keys, Enter, Esc). The prototype implements Arrow/Enter/Esc only as a stand-in.
- Each option's accessible name includes the price and cycle. The pinned row reads "New subscription".
- Choosing an app: focus stays on the field; the summary and notice are `role="note"` and the choice is announced by the field's value. Choosing "+ New": focus moves to Name and a polite status line announces the form (toast `role="status"`).
- Targets 44px+ (options 48px). Focus ring from tokens. The D and H notices use icon-free warn border plus text, never colour alone.
- Reduced motion respected (toast has no transition).
- Not tested in a real screen reader; the verifier should check with VoiceOver.

## Shared components (no fork)
| Part | Component |
|---|---|
| Dropdown | `Combobox` (adds the `pinned` option; nothing else changes) |
| Dialog, notices, avatar | `AppDialog`, `Notice`, `Avatar` (as today) |
| Add form | the existing form inside `SubLinkDialog`, unchanged; only shown when "+ New" is chosen or there are no apps |

## Open questions for the owner
1. **Transaction detail button:** keep the label "Create subscription" even though it now also picks an existing app? Suggested: rename to "Link to a subscription" when the user has saved apps; keep "Create subscription" when none.
2. **H exclusion:** exclude only the suggested app (designed). Should apps already linked to this same merchant also be hidden? Designed: no, only the current one.
3. **Detected-row "Link to an app":** designed with no picker. Say if you want it there too.
4. **Transaction detail across merchants:** the picker lists every saved app, including those of other merchants. Designed as yes. Say if only this merchant's apps should show.
