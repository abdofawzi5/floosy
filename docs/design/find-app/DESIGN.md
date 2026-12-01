# Find app by name in the subscription-link dialog (task 286)

**Approved:** 2026-12-02 by the owner, as designed, with the three defaults (no Brandfetch credit, Try again enabled after 429, picking overwrites Name and App website).

Prototype: `prototype.html` (with `prototype.css`, `prototype.js`; CSP meta tag, no inline script or style, no network: the "search" is a timer, made-up data, tokens from `web/tokens.css`). The dashed bar at the top is not part of the app. Style, palette and type are unchanged (calm redesign, `docs/design/redesign/DESIGN.md`); no new design system.

## Decisions
- **Where:** a secondary "Find app" button directly **under the Name input**, then the privacy text, then (when open) the results panel, all inside the Name field. Not beside the input: that would change `field()` and squeeze the input on a phone. The button goes in `field(...{ extra })`, which already exists.
- **Nothing is sent** on open or while typing. Only pressing the button sends the name.
- **Results are an inline panel**, not a popover: the user keeps seeing Name, Plan and App website, and can type them at any time. It pushes the fields below down; the dialog body already scrolls.
- **Pick** fills Name and App website (both overwritten, both stay editable), clears their errors, closes the panel, returns focus to Name, and says what happened (toast + live region). No logo is saved; the letter preview follows the new Name through the existing `input` listener (the executor dispatches an `input` event after setting Name).
- **Typing in Name** while a list is open closes it and cancels a search in flight (the list would be stale).
- **Empty Name:** the button stays enabled (a disabled button with no reason is worse). Pressing it shows the field error "Type the app name first, then press Find app." and focuses Name. Nothing is sent.
- **Max results shown:** 6 (the client should slice). Rows are not scrollable.
- **No client ID set:** the button, the privacy text and the panel are not rendered. The dialog is exactly as today.
- **Icon:** the button uses the existing `globe` icon (no `search` icon in the sprite, and `web/index.html` is not touched).

## Flow
1. Owner types a name (for example "netflix") in Name.
2. Presses **Find app**. Button shows "Searching..." and is disabled; panel shows 3 skeleton rows.
3. Results arrive: panel lists apps (letter avatar, brand name, domain). Focus stays on the button; the live region says "N apps found. Press Tab to open the list."
4. Owner picks one: Name and website filled, panel closed, focus on Name. Or presses Close / Esc: panel closes, focus on the button. Or ignores the panel and types.
5. Owner saves with the existing Save.

## States (each is reachable from the prototype bar, "Next search returns")
| State | Panel | Live region (`role="status"`, polite) | Way out |
|---|---|---|---|
| Idle | none; button + privacy text | empty | n/a |
| Empty Name | none; field error under Name | error text is `role="alert"` (field's own) | type a name |
| Searching | header "Searching for "x"", 3 skeleton rows; button disabled, `aria-busy` | "Searching for "x"" | Close (cancels), or type |
| Results, 1 | header "1 app found for "x"", one row | "1 app found. Press Tab to open the list." | pick, Close, Esc |
| Results, many (6) | header "6 apps found for "x"", 6 rows | "6 apps found. Press Tab ..." | same |
| No results | info notice: "No app found for "x"" + "Check the spelling, or type the name and website yourself." | same text | Close |
| Network error | error notice, `role="alert"`: "Could not search" + body; Try again, Close | silent (the alert speaks) | Try again, Close |
| Rate limited (HTTP 429) | warn notice: "Too many searches. Brandfetch asked us to slow down. Wait a minute, then try again, or type the website yourself."; Try again, Close | same text | Try again, Close |
| Timeout (client gives up after 8 s) | warn notice: "The search took too long" + body; Try again, Close | same text | Try again, Close |
| No client ID | button and text not shown | n/a | n/a |

In every state Name, Plan, Price and App website are visible, enabled and editable; the panel is never modal. Try again re-runs the same search.

## Copy
| Key | EN | AR |
|---|---|---|
| Button | Find app | ابحث عن التطبيق |
| Busy | Searching... | جارٍ البحث... |
| **Privacy note** | The name you typed is sent to Brandfetch only when you press Find app. Nothing is sent while you type. | يُرسل الاسم الذي كتبته إلى Brandfetch فقط عند الضغط على «ابحث عن التطبيق». لا يُرسل شيء أثناء الكتابة. |
| Empty-name error | Type the app name first, then press Find app. | اكتب اسم التطبيق أولًا ثم اضغط «ابحث عن التطبيق». |
| Header, many / one | {n} apps found for "{q}" / 1 app found for "{q}" | {n} تطبيقات لـ «{q}» / تطبيق واحد لـ «{q}» |
| Close | Close the list | إغلاق القائمة |
| Row label | Use {name}, {domain} | استخدم {name}، {domain} |
| Picked | Filled the name and website from {name}. You can edit both. | تمت تعبئة الاسم والموقع من {name}. يمكنك تعديلهما. |
| No results | No app found for "{q}" / Check the spelling, or type the name and website yourself. | لم يُعثر على تطبيق باسم «{q}» / راجع الإملاء، أو اكتب الاسم والموقع بنفسك. |
| Network | Could not search / Check your connection. You can still type the name and website yourself. | تعذّر البحث / تحقق من الاتصال. ما زال بإمكانك كتابة الاسم والموقع بنفسك. |
| 429 | Too many searches / Brandfetch asked us to slow down. Wait a minute, then try again, or type the website yourself. | عدد كبير من عمليات البحث / طلبت Brandfetch التمهّل. انتظر دقيقة ثم حاول مرة أخرى، أو اكتب الموقع بنفسك. |
| Timeout | The search took too long / Try again, or type the website yourself. | استغرق البحث وقتًا طويلًا / حاول مرة أخرى، أو اكتب الموقع بنفسك. |
| Try again | Try again | حاول مرة أخرى |

## RTL
The prototype is switched with the bar (Language: العربية sets `dir="rtl"`). Logical properties only. Domains are `dir="ltr"` (left to right inside right to left text) and brand names `dir="auto"`. Header close button sits at the inline end. The button stays at the inline start under the input.

## Accessibility
- Button: native `<button>`, visible text label, 44px high, `aria-describedby` = the privacy text. While searching: `disabled` + `aria-busy="true"`.
- Panel: `role="group"` named by its header (`aria-labelledby`). Results are a real `<ul>` of `<li>`, each a native `<button>` with `aria-label` "Use {name}, {domain}". Not an ARIA `listbox`: rows are actions, not a selection, so Tab/Enter/Space apply and no arrow-key code is needed.
- **Live region:** one persistent `role="status"` (`aria-live="polite"`, visually hidden) in the dialog. Announces: searching, result count, no results, 429, timeout, and "filled". The network error is announced by its own `role="alert"` notice, so the region stays silent there (no double reading).
- **Focus:** after a search finishes, focus stays on the button (never stolen); the panel is next in tab order. After a pick: **Name**. After Close or Esc inside the panel: the **Find app button**. After an empty-name error: **Name**. Esc inside the panel closes only the panel (the dialog stays open); Esc elsewhere closes the dialog as today.
- Focus ring, contrast and 44px targets come from the existing tokens and styles. Error is never color-only (icon + text).
- Not tested in a real screen reader in the prototype: the verifier should check the live text with VoiceOver.

## Shared components used (no new component, no forked picker)
| Part | Component |
|---|---|
| Name field, error, button slot | `field(id, label, control, { extra })` from `web/ui.js`; error via the returned `show()` |
| Button | `btn btn-secondary` + `ico('globe')` |
| Privacy text | the existing `.hint` pattern (info icon + text) |
| Result rows | `listRow({ lead: avatar({ name }), title, meta: bidi(domain), onClick, label })` + `avatar` |
| Loading | `stateLoading(container, { rows: 3 })` |
| No results | `stateEmpty(container, { compact: true, icon: 'globe', title, body, action })` |
| Network error | `stateError(container, { onRetry, title, body })` |
| 429 and timeout | `notice({ kind: 'warn', title, body, actions })` |
| Close | the existing icon button style (`icon-btn`) with `ico('x')` |

`combobox` was not used: it owns its own trigger and its own search box, but here the search text is the Name field and the data comes from the network.

## Options to add to shared components
None required. Two small things the executor should check, not assume:
1. The `.lrow` styles inside a dialog panel need a panel container (border, radius) with no extra padding. That is a few CSS rules next to `.lrow`, not a new option.
2. `stateEmpty`/`stateError` render a `card`/`notice` block: inside the panel use `compact: true` and no outer card; if the error notice looks heavy in the panel, add a `compact` option to `stateError` rather than a copy.

## Open owner questions (defaults apply if you just approve)
1. **Brandfetch attribution.** Their terms may ask for a "Powered by Brandfetch" credit when using their search. Default: **none in the design**; check their terms before 288 ships.
2. **Rate-limit pause.** Default: Try again is enabled at once (no countdown). Alternative: disable it for 30 s with a counter.
3. **Overwrite.** Picking replaces whatever is in Name and App website, even if you typed them. Default: **yes, overwrite** (you asked to use that app). Alternative: ask first only when the website already has a different value.
