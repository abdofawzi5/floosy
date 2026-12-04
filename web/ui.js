// Shared controls. Data goes in only as text nodes (dom.js h()). Colour goes through style.setProperty (CSP blocks style=).
import { h, ico, kids } from './dom.js';
import { lang, t } from './i18n.js';
import { palVar } from './data.js';
import { money, rate, monthLabel, date } from './format.js';
import { combobox } from './combobox.js';
import { rangeError } from './day-check.js';
import { categoryIcon, inheritedIcon, tagIcon } from './icons.js';

const S = {
  en: { manual: 'Manual', declined: 'Declined', not_exp: 'Not an expense', rate_pending: 'Rate pending', disabled: 'Disabled', enabled: 'Enabled',
    src_api: 'Online rate', src_manual: 'By hand', over_by: 'Over budget by {a}', retry: 'Try again', loading: 'Loading', close: 'Close',
    prev: 'Previous month', next: 'Next month', month: 'Month', err_title: 'Couldn’t load this screen', err_body: 'Check your connection and try again.',
    tag_from: 'From category {c}', tag_from_acc: 'From account {a}', tag_from_both: 'From category {c} and account {a}', uncat: 'Uncategorised', sw: '{n}: {s}',
    edited: 'Edited', hidden: 'Hidden', on: 'On', off: 'Off', cancel: 'Cancel', unsaved: 'You have unsaved changes. Save, or press Cancel to discard them.',
    remove: 'Remove {f}', latest: 'Latest bank SMS: {d}', bank_said: 'Bank said:', reset: 'Reset', reset_f: 'Reset {f} to what the bank said' },
  ar: { manual: 'يدوي', declined: 'مرفوضة', not_exp: 'ليست مصروفًا', rate_pending: 'السعر قيد الانتظار', disabled: 'معطّل', enabled: 'مفعّل',
    src_api: 'سعر إلكتروني', src_manual: 'يدوي', over_by: 'تجاوز الميزانية بمقدار {a}', retry: 'حاول مرة أخرى', loading: 'جارٍ التحميل', close: 'إغلاق',
    prev: 'الشهر السابق', next: 'الشهر التالي', month: 'الشهر', err_title: 'تعذّر تحميل هذه الشاشة', err_body: 'تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.',
    tag_from: 'من تصنيف {c}', tag_from_acc: 'من حساب {a}', tag_from_both: 'من تصنيف {c} ومن حساب {a}', uncat: 'بدون تصنيف', sw: '{n}: {s}',
    edited: 'معدّل', hidden: 'مخفية', on: 'تشغيل', off: 'إيقاف', cancel: 'إلغاء', unsaved: 'لديك تغييرات غير محفوظة. احفظ أو اضغط إلغاء للتخلي عنها.',
    remove: 'إزالة {f}', latest: 'آخر رسالة من البنك: {d}', bank_said: 'قال البنك:', reset: 'استعادة', reset_f: 'استعادة {f} إلى ما قاله البنك' },
};
const tr = (k, v) => t(S, k, v);
const withColor = (el, c, hex) => (el.style.setProperty('--c', palVar(c, hex)), el);

// Isolates Latin text, digits and amounts inside Arabic lines.
export const bidi = text => h('span', { dir: 'ltr', text });

// One always-present role=status node. 6s; hover or focus pauses it. action: { label, onClick } adds a button (e.g. Undo).
let toastTimer;
const toastHide = el => { el.classList.remove('show'); el.replaceChildren(); };
export function toast(msg, { action } = {}) {
  const el = document.getElementById('toast');
  const arm = () => { clearTimeout(toastTimer); toastTimer = setTimeout(() => toastHide(el), 6000); };
  if (!el.dataset.bound) {
    el.dataset.bound = '1';
    for (const ev of ['mouseenter', 'focusin']) el.addEventListener(ev, () => clearTimeout(toastTimer));
    for (const ev of ['mouseleave', 'focusout']) el.addEventListener(ev, () => el.classList.contains('show') && arm());
  }
  el.replaceChildren(...kids(ico('check'), h('span', { text: msg }),
    action && h('button', { class: 'btn btn-ghost', type: 'button', text: action.label, on: { click: () => { toastHide(el); action.onClick(); } } })));
  el.classList.add('show');
  arm();
}

const backdropBound = new WeakSet(), dirty = new WeakSet();
// Native <dialog>: Esc closes (browser), focus returns to the opener (or to main if it is gone). CSS makes it a bottom sheet under 900px.
// A backdrop click closes only if nothing was typed; otherwise an inline "unsaved changes" line shows.
export function openDialog(dlg) {
  const opener = document.activeElement;
  dirty.delete(dlg); dlg.querySelector('.dlg-dirty')?.remove();
  if (!backdropBound.has(dlg)) {
    backdropBound.add(dlg);
    const mark = e => { if (!e.target.closest?.('.cb-panel')) dirty.add(dlg); }; // the combobox search box is not an edit
    dlg.addEventListener('input', mark); dlg.addEventListener('change', mark);
    dlg.addEventListener('click', e => {
      if (e.target !== dlg) return;
      if (!dirty.has(dlg)) return dlg.close();
      if (!dlg.querySelector('.dlg-dirty')) dlg.querySelector('.dlg-h')?.after(h('p', { class: 'dlg-dirty', role: 'status' }, ico('warn'), tr('unsaved')));
    });
  }
  dlg.addEventListener('close', () => (opener?.isConnected ? opener : document.getElementById('main'))?.focus(), { once: true });
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('input:not([type=hidden]),textarea,.cb-trigger')?.focus();
  return dlg;
}

// The one dialog header: title + close button. Dialogs go through dialogShell.
export const dialogHead = (dlg, title, { titleId = 'dlg-title' } = {}) =>
  h('div', { class: 'dlg-h' }, h('h2', { id: titleId, text: title }),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg.close() } }, ico('x')));

export const dialogShell = (dlg, title, ...body) => dlg.replaceChildren(dialogHead(dlg, title), h('div', { class: 'dlg-b' }, ...body));

// The one dialog footer: optional leading text action (Delete), Cancel, one primary. primary: a button node.
export const dialogFooter = (dlg, { primary, lead, cancel = true } = {}) => h('div', { class: 'dlg-f' }, lead && h('span', { class: 'dlg-lead' }, lead),
  cancel && h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => dlg.close() } }), primary);

// The one banner. kind: info|warn|err|ok (default plain). actions: nodes shown under the text. err defaults to role=alert.
const NOTICE_ICON = { info: 'info', warn: 'warn', err: 'warn', ok: 'check' };
export const notice = ({ kind = '', icon, title, body, actions, role } = {}) =>
  h('div', { class: `notice ${kind}`.trim(), role: role ?? (kind === 'err' ? 'alert' : null) }, (icon || NOTICE_ICON[kind]) && ico(icon || NOTICE_ICON[kind]),
    h('div', { class: 'grow' }, title && h('h3', { text: title }), body && h('p', { text: body }),
      actions?.length && h('div', { class: 'acts' }, ...actions)));

// Error banner. action: an optional node (e.g. a retry button) shown under the message.
export const errorBanner = (msg, { action } = {}) => notice({ kind: 'err', body: msg, actions: action && [action] });

// The one labelled field with an inline error (warning icon + text). show(msg, target) marks target (default: control)
// invalid and links the error; show('') clears it. Other aria-describedby ids on target are kept.
// bankSaid: { value, name, onReset, same } adds "Bank said: value" + Reset under the field (value keeps its own direction; name is the field's name).
// same() says whether the control equals the bank value; the hint hides then and shows again when the user edits away from it.
// extra: nodes after the control, before help and error. after: nodes after the error (e.g. a button and panel that sit below it).
export function field(id, label, control, { help, extra, after, bankSaid } = {}) {
  const err = h('span', { class: 'err', id: `${id}-e`, role: 'alert', hidden: true }, ico('warn'), h('span'));
  const show = (msg, target = control) => {
    target.setAttribute('aria-invalid', String(!!msg));
    const base = (target.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== `${id}-e`);
    const ids = (msg ? [...base, `${id}-e`] : base).join(' ');
    if (ids) target.setAttribute('aria-describedby', ids); else target.removeAttribute('aria-describedby');
    err.hidden = !msg; err.lastChild.textContent = msg || '';
  };
  const said = bankSaid && h('div', { class: 'hint', id: `${id}-bs` }, ico('info'),
    h('span', {}, tr('bank_said'), ' ', h('span', { dir: 'ltr', text: bankSaid.value })),
    h('button', { class: 'btn btn-ghost', type: 'button', text: tr('reset'), 'aria-label': tr('reset_f', { f: bankSaid.name }),
      on: { click: () => { bankSaid.onReset(); paint(); } } }));
  const paint = () => { said.hidden = bankSaid.same(); };
  if (said) { paint(); control.addEventListener('input', paint); control.addEventListener('change', paint); }
  if (said) { const c = control.trigger ?? control; c.setAttribute('aria-describedby', [c.getAttribute('aria-describedby'), said.id].filter(Boolean).join(' ')); }
  return { err, show, node: h('div', { class: 'field' }, label && h('label', { for: id, text: label }), control, extra, help && h('span', { class: 'help', id: `${id}-h`, text: help }), said, err, after) };
}

// shape: rows (default) | hero (one tall block) | cards (two side by side). Static blocks, read out as "Loading".
export const stateLoading = (container, { rows = 3, shape = 'rows' } = {}) =>
  container.replaceChildren(h('div', { class: `stack sk-${shape}`, role: 'status' }, h('span', { class: 'sr', text: tr('loading') }),
    ...Array.from({ length: shape === 'rows' ? rows : shape === 'cards' ? 2 : 1 }, () => h('div', { class: 'skel' }))));

// opts: { title, body, icon = 'check', action: Node, compact: inside a card (no card chrome) }
export const stateEmpty = (container, { title, body, icon = 'check', action, compact = false } = {}) =>
  container.replaceChildren(h('div', { class: compact ? 'empty compact' : 'card empty' }, h('div', { class: 'ill' }, ico(icon)),
    h('h2', { text: title }), body && h('p', { class: 'muted', text: body }), action));

// opts: { onRetry, title, body, stale: true puts the message above the last good data instead of replacing it }
export function stateError(container, { onRetry, title, body, stale = false } = {}) {
  const n = notice({ kind: 'err', title: title ?? tr('err_title'), body: body ?? tr('err_body'),
    actions: [h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => onRetry?.() }, text: tr('retry') })] });
  if (!stale) return container.replaceChildren(n);
  n.dataset.stale = '1'; container.querySelector(':scope > [data-stale]')?.remove(); container.prepend(n);
}

// months: ascending 'YYYY-MM' list. Returns the picker; it updates itself and calls onChange(month).
export function monthPicker(months, current, onChange) {
  let i = Math.max(months.indexOf(current), 0);
  const opts = [...months].reverse().map(m => ({ value: m, label: monthLabel(m, 'en'), labelAr: monthLabel(m, 'ar') }));
  const live = h('span', { class: 'sr', 'aria-live': 'polite' });
  const cb = combobox({ label: tr('month'), options: opts, value: months[i], searchMin: Infinity,
    onChange: m => { i = months.indexOf(m); sync(); onChange(m); } });
  const prev = h('button', { class: 'icon-btn bordered', type: 'button', 'aria-label': tr('prev') }, ico('chev', 'pv'));
  const next = h('button', { class: 'icon-btn bordered', type: 'button', 'aria-label': tr('next') }, ico('chev', 'flip'));
  const sync = () => { cb.value = months[i]; live.textContent = monthLabel(months[i], lang()); prev.disabled = i === 0; next.disabled = i === months.length - 1; };
  const go = d => () => { i += d; sync(); onChange(months[i]); };
  prev.addEventListener('click', go(-1)); next.addEventListener('click', go(1));
  sync();
  return h('div', { class: 'month', role: 'group', 'aria-label': tr('month') }, prev, cb, next, live);
}

// The one generic chip: neutral fill, coloured icon. kind: '' | ok | warn | err | info | gold | tint. onRemove adds a 44px remove button (name: what it removes).
export function chipOf(kind, icon, text, { onRemove, name = text, removeLabel = tr('remove', { f: name }) } = {}) {
  return h('span', { class: `chip ${kind} ${onRemove ? 'rm' : ''}`.trim() }, icon && ico(icon), text,
    onRemove && h('button', { class: 'chip-x', type: 'button', 'aria-label': removeLabel, on: { click: onRemove } }, ico('x')));
}
const chipEl = (cls, ...kids) => h('span', { class: `chip ${cls}`.trim() }, ...kids);
export const chip = {
  manual: () => chipEl('gold', tr('manual')),
  edited: () => chipEl('gold', tr('edited')),
  hidden: () => chipEl('', ico('eye-off'), tr('hidden')),
  declined: () => chipEl('err', tr('declined')),
  notExpense: () => chipEl('', tr('not_exp')),
  usd: (amount, cur = 'USD') => chipEl('info', bidi(money(amount, cur, lang()))), // original amount of a foreign row
  rate: (r, source) => chipEl('', '@ ', bidi(rate(r)), ` · ${tr(source === 'manual' ? 'src_manual' : 'src_api')}`),
  ratePending: () => chipEl('warn', ico('info'), tr('rate_pending')),
  disabled: () => chipEl('', tr('disabled')),
  overBudget: amountEgp => chipEl('err', ico('warn'), tr('over_by', { a: money(amountEgp, 'EGP', lang()) })),
};

// cat: { name, name_ar, icon, color, disabled } or null for Uncategorised. lang is explicit so lists can force it.
export function categoryChip(cat, l = lang()) {
  const name = cat ? (l === 'ar' ? (cat.name_ar || cat.name) : cat.name) : S[l].uncat;
  const dot = withColor(h('span', { class: 'cico sm' }, categoryIcon(cat?.icon)), cat?.color, cat?.color_hex);
  return h('span', { class: 'catchip' }, dot, h('span', { text: name }), cat?.disabled && chip.disabled());
}

// tag: { name, name_ar, color, disabled }. Hand-added: filled, solid, tag icon. Inherited: outline, dashed, arrow icon + "From category X" / "From account Y" / both.
export const tagFromText = (fromCategory, fromAccount) => tr(fromCategory && fromAccount ? 'tag_from_both' : fromAccount ? 'tag_from_acc' : 'tag_from', { c: fromCategory, a: fromAccount });
export function tagChip(tag, { inherited = false, fromCategory = '', fromAccount = '', ranged = false, outside = '' } = {}) {
  const from = inherited ? tagFromText(fromCategory, fromAccount) : '';
  return withColor(h('span', { class: inherited ? 'tg inh' : outside ? 'tg out' : 'tg', title: from || null },
    inherited ? inheritedIcon() : tagIcon(),
    h('span', { class: 'tn', text: lang() === 'ar' ? (tag.name_ar || tag.name) : tag.name }),
    ranged && !outside && ico('calendar'), outside && ico('warn'), outside && h('span', { class: 'sr', text: outside }),
    tag.disabled && h('span', { class: 'off', text: tr('disabled') }),
    inherited && h('span', { class: 'sr', text: from })), tag.color, tag.color_hex);
}

// onChange(next) may return a promise; a rejection puts the switch back.
export function switchControl({ name, on = false, onChange }) {
  const label = h('span', { class: 'swl' });
  const btn = h('button', { type: 'button', class: 'sw', role: 'switch' }, h('span', { class: 'trk2', 'aria-hidden': 'true' }, h('i')), label);
  const set = v => {
    on = v; btn.setAttribute('aria-checked', String(v));
    const s = tr(v ? 'on' : 'off');
    label.textContent = s; btn.setAttribute('aria-label', tr('sw', { n: name, s }));
  };
  set(on);
  btn.addEventListener('click', async () => {
    const prev = on; set(!prev);
    try { await onChange?.(!prev); } catch { set(prev); }
  });
  return btn;
}

// items: [{ value, label, count?, lang?, disabled? }]. Returns the group; onChange(value).
export function segmented(items, value, onChange, { label } = {}) {
  const btns = items.map(it => h('button', { type: 'button', 'aria-pressed': String(it.value === value), lang: it.lang || null, disabled: it.disabled || null, 'aria-disabled': it.disabled ? 'true' : null,
    on: { click: () => { btns.forEach((b, j) => b.setAttribute('aria-pressed', String(items[j].value === it.value))); onChange(it.value); } } }, it.label, it.count != null && h('span', { class: 'seg-n', text: it.count })));
  return h('span', { class: 'seg', role: 'group', 'aria-label': label || null }, ...btns);
}

// Presets for dateRange from a Cairo "today" (YYYY-MM-DD); both ends inclusive. names: { month, last, three, year } (caller's text).
export function rangePresets(today, names) {
  const [y, m] = today.split('-').map(Number), iso = d => d.toISOString().slice(0, 10), first = (yy, mm) => iso(new Date(Date.UTC(yy, mm - 1, 1)));
  return [
    { value: 'month', label: names.month, range: () => ({ from: first(y, m), to: today }) },
    { value: 'last', label: names.last, range: () => ({ from: first(y, m - 1), to: iso(new Date(Date.UTC(y, m - 1, 0))) }) },
    { value: 'three', label: names.three, range: () => ({ from: first(y, m - 2), to: today }) },
    { value: 'year', label: names.year, range: () => ({ from: `${y}-01-01`, to: today }) },
  ];
}

// From/to date inputs + preset buttons. onChange({from, to}) fires only for a valid pair; the caller keeps the last valid range.
// presets: [{ value, label, range: () => ({from, to}) }]. labels: { from, to, incl, missingFrom, missingTo, reversed, invalid, group, presets, showing } (all required). summary: optional text.
export function dateRange({ from = '', to = '', onChange, presets = [], labels, summary, id = 'dr' }) {
  const inFrom = h('input', { id: `${id}-from`, class: 'input drange-in', type: 'date', dir: 'ltr', value: from });
  const inTo = h('input', { id: `${id}-to`, class: 'input drange-in', type: 'date', dir: 'ltr', value: to });
  const msg = h('div', { class: 'err', id: `${id}-e`, 'aria-live': 'polite' }), info = h('div', { class: 'hint', id: `${id}-i`, 'aria-live': 'polite' });
  const segBox = h('div');
  const error = () => (!inFrom.value ? 'missingFrom' : !inTo.value ? 'missingTo' : ({ order: 'reversed', invalid: 'invalid' })[rangeError(inFrom.value, inTo.value)] || '');
  const paintSeg = () => segBox.replaceChildren(segmented(presets.map(p => ({ value: p.value, label: p.label })), presets.find(p => { const r = p.range(); return r.from === inFrom.value && r.to === inTo.value; })?.value ?? null,
    v => { const r = presets.find(p => p.value === v).range(); inFrom.value = r.from; inTo.value = r.to; sync(false); }, { label: labels.presets }));
  function sync(seg = true, notify = true) {
    const e = error();
    for (const i of [inFrom, inTo]) { i.setAttribute('aria-invalid', String(!!e)); if (e) i.setAttribute('aria-describedby', msg.id); else i.removeAttribute('aria-describedby'); }
    msg.replaceChildren(...(e ? [ico('warn'), h('span', { text: labels[e] })] : []));
    info.replaceChildren(...(e ? [labels.showing] : [summary, labels.incl]).filter(Boolean).map(x => h('span', { text: x })));
    if (seg) paintSeg();
    if (!e && notify) onChange({ from: inFrom.value, to: inTo.value });
  }
  inFrom.addEventListener('change', () => sync()); inTo.addEventListener('change', () => sync());
  const lab = (i, k, text) => h('div', { class: 'field' }, h('label', { for: `${id}-${k}`, text }), i);
  paintSeg(); sync(false, false);
  return h('div', { class: 'drange', role: 'group', 'aria-label': labels.group }, segBox, h('div', { class: 'drange-row' }, lab(inFrom, 'from', labels.from), lab(inTo, 'to', labels.to)), msg, info);
}

export const dataChanged = () => window.dispatchEvent(new Event('floosy:data-changed'));

// The one logo slot. parts: { linkLogo, merchantLogo, icon, color, colorHex, name }. Fallback order: link logo, merchant logo,
// picked icon, first letter of name. Only raster data: URIs are shown; a broken image falls through to the next level.
const LOGO_OK = /^data:image\/(png|x-icon|gif|jpeg|webp);base64,/;
export function avatar({ linkLogo, merchantLogo, icon, color, colorHex, name = '' } = {}, { size = '' } = {}) {
  const logos = [linkLogo, merchantLogo].filter(x => LOGO_OK.test(x || ''));
  const root = h('span', { class: `avatar ${size}`.trim() });
  const paint = i => {
    if (i < logos.length) {
      const img = h('img', { alt: '', src: logos[i] });
      img.addEventListener('error', () => paint(i + 1), { once: true });
      return root.replaceChildren(img);
    }
    if (icon) return root.replaceChildren(withColor(h('span', { class: 'av-ic' }, categoryIcon(icon)), color, colorHex));
    root.replaceChildren(h('span', { class: 'av-l', text: ([...name.trim()][0] || '?').toUpperCase() }));
  };
  paint(0);
  return root;
}

// 078: wires a button to a panel (aria-expanded, aria-controls, hidden). onToggle(open) fires on every change; the button is a native one, so keyboard works.
let discN = 0;
export function disclosure(btn, panel, { open = false, onToggle } = {}) {
  panel.id ||= `dc-${++discN}`;
  btn.setAttribute('aria-controls', panel.id);
  const set = v => { btn.setAttribute('aria-expanded', String(v)); panel.hidden = !v; onToggle?.(v); };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  set(open);
}

// 087: toggle chips for choosing tags. tags: [{ id, name, ... }], selected: ids. onChange(Set of ids, toggledTag) after each click.
export function tagToggles(tags, selected, onChange, { label, chipOpts } = {}) {
  const on = new Set(selected);
  return h('div', { class: 'chips', role: 'group', 'aria-label': label || null }, ...tags.map(g => {
    const b = h('button', { type: 'button', class: 'tgl', 'data-t': g.id, 'aria-pressed': String(on.has(g.id)), on: { click: () => {
      if (!on.delete(g.id)) on.add(g.id);
      b.setAttribute('aria-pressed', String(on.has(g.id)));
      onChange(new Set(on), g);
    } } }, tagChip(g, chipOpts?.(g)));
    return b;
  }));
}

// Money as a node: number in mono (isolated, tabular), currency code in the body font. opts: { sign }.
export function moneyNode(amount, currency = 'EGP', { sign = false } = {}) {
  const txt = money(amount, currency, lang(), { sign }), m = /([−+]?)([\d,]+\.\d{2})/.exec(txt);
  return h('span', { class: 'money', dir: 'ltr' }, m[1], txt.slice(0, m.index), h('span', { class: 'amt', text: m[2] }), txt.slice(m.index + m[0].length)); // sign first: −EGP 1,234.50
}

// Every card: heading (h2) with an optional action node on the same line. cls: extra class names.
export const card = ({ title, action, id, cls } = {}, ...children) =>
  h('section', { class: cls ? `card ${cls}` : 'card', id: id || null }, (title || action) && h('div', { class: 'card-h' }, title && h('h2', { text: title }), action), ...children);

// One KPI tile. label: translated text; value: node (moneyNode or a count); chip/hint optional; href makes the whole card one link
// (its text, label + value + hint, is its accessible name). Put several in a div.kpi-row.
export const kpiCard = ({ label, value, chip, hint, href }) =>
  h(href ? 'a' : 'div', { class: href ? 'kpi kpi-link' : 'kpi', href: href || null },
    h('span', { class: 'kpi-l' }, label), h('span', { class: 'kpi-v' }, value), chip, hint && h('span', { class: 'kpi-h' }, hint));

// Every list row. lead/end/chip: nodes. label: the one accessible name (include the amount). onClick makes it a button.
export function listRow({ lead, title, meta, end, chip: c, onClick, label } = {}) {
  const kids = [lead, h('span', { class: 'lr-mid' }, h('span', { class: 'lr-t' }, title), meta && h('span', { class: 'lr-m' }, meta), c), end && h('span', { class: 'lr-end' }, end)];
  return onClick ? h('button', { class: 'lrow', type: 'button', 'aria-label': label || null, on: { click: onClick } }, ...kids)
    : h('div', { class: 'lrow', role: label ? 'group' : null, 'aria-label': label || null }, ...kids);
}

// An app's block of rows: header (lead node, h3 title, meta text, totals nodes with a plain-text totalLabel and per text) and the rows indented under it.
// Not interactive itself; the rows hold every action. Names the group by its title for assistive tech.
let groupN = 0;
export function groupBlock({ lead, title, meta, totals = [], totalLabel, per } = {}, ...rows) {
  const id = `sg-${++groupN}`;
  return h('section', { class: 'sgroup', role: 'group', 'aria-labelledby': id, 'aria-describedby': `${id}-s` },
    h('div', { class: 'sg-h' }, lead, h('div', { class: 'mid' }, h('h3', { id }, title), h('span', { class: 'small muted', id: `${id}-s`, text: meta })),
      h('div', { class: 'tot', role: 'group', 'aria-label': totalLabel || null }, ...totals, per && h('span', { class: 'per', text: per }))),
    h('div', { class: 'sg-rows' }, ...rows));
}

// The receipt icon button that opens a merchant's charges. Sits beside a row, never inside it.
export const chargesButton = ({ label, onClick }) => h('button', { class: 'icon-btn sub2-chg', type: 'button', 'aria-label': label, title: label, on: { click: onClick } }, ico('receipt'));

// Page title, month picker (node), "Latest bank SMS" cue (updated: ISO timestamp or date) and action nodes.
export const pageHeader = ({ title, month, updated, actions } = {}) =>
  h('header', { class: 'page-h' }, h('h1', { text: title }), h('div', { class: 'page-tools' }, month, actions),
    updated && h('p', { class: 'page-upd muted', text: tr('latest', { d: date(updated, lang()) }) }));

// The one bar. value/max in the same unit; clamped to 0..100%. tick: a marker (e.g. a budget) on the same scale. decorative: hidden from assistive tech (the row carries the name).
export function meter({ value, max, label, tick, color, decorative = false } = {}) {
  const at = v => (max > 0 ? Math.min(Math.max(v / max, 0), 1) * 100 : 0), fill = h('i');
  fill.style.setProperty('width', `${at(value)}%`);
  if (color) fill.style.setProperty('background', color);
  const m = h('div', decorative ? { class: 'meter', 'aria-hidden': 'true' }
    : { class: 'meter', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': value, 'aria-label': label || null }, fill);
  if (tick > 0) { const b = h('b'); b.style.setProperty('inset-inline-start', `calc(${at(tick)}% - 1px)`); m.append(b); }
  return m;
}

// Table twin. heads: strings; rows: arrays of text or nodes; numericCols: column indexes aligned to the end.
export const dataTable = ({ caption, heads = [], rows = [], numericCols = [] } = {}) => {
  const cls = i => (numericCols.includes(i) ? 'num' : null);
  return h('table', { class: 'dt' }, caption && h('caption', { text: caption }),
    h('thead', {}, h('tr', {}, ...heads.map((x, i) => h('th', { scope: 'col', class: cls(i) }, x)))),
    h('tbody', {}, ...rows.map(r => h('tr', {}, ...r.map((c, i) => h('td', { class: cls(i) }, c))))));
};
