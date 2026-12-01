// Shared controls. Data goes in only as text nodes (dom.js h()). Colour goes through style.setProperty (CSP blocks style=).
import { h, ico } from './dom.js';
import { lang, t } from './i18n.js';
import { palVar } from './data.js';
import { money, rate, monthLabel } from './format.js';
import { combobox } from './combobox.js';
import { categoryIcon, inheritedIcon, tagIcon } from './icons.js';

const S = {
  en: { manual: 'Manual', declined: 'Declined', not_exp: 'Not an expense', rate_pending: 'Rate pending', disabled: 'Disabled', enabled: 'Enabled',
    src_api: 'Online rate', src_manual: 'By hand', over_by: 'Over budget by {a}', retry: 'Try again', loading: 'Loading', close: 'Close',
    prev: 'Previous month', next: 'Next month', month: 'Month', err_title: 'Couldn’t load this screen', err_body: 'Check your connection and try again.',
    tag_from: 'From category {c}', uncat: 'Uncategorised', sw: '{n}: {s}',
    edited: 'Edited', hidden: 'Hidden', bank_said: 'Bank said:', reset: 'Reset', reset_f: 'Reset {f} to what the bank said' },
  ar: { manual: 'يدوي', declined: 'مرفوضة', not_exp: 'ليست مصروفًا', rate_pending: 'السعر قيد الانتظار', disabled: 'معطّل', enabled: 'مفعّل',
    src_api: 'سعر إلكتروني', src_manual: 'يدوي', over_by: 'تجاوز الميزانية بمقدار {a}', retry: 'حاول مرة أخرى', loading: 'جارٍ التحميل', close: 'إغلاق',
    prev: 'الشهر السابق', next: 'الشهر التالي', month: 'الشهر', err_title: 'تعذّر تحميل هذه الشاشة', err_body: 'تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.',
    tag_from: 'من تصنيف {c}', uncat: 'بدون تصنيف', sw: '{n}: {s}',
    edited: 'معدّل', hidden: 'مخفية', bank_said: 'قال البنك:', reset: 'استعادة', reset_f: 'استعادة {f} إلى ما قاله البنك' },
};
const tr = (k, v) => t(S, k, v);
const withColor = (el, c, hex) => (el.style.setProperty('--c', palVar(c, hex)), el);

// Isolates Latin text, digits and amounts inside Arabic lines.
export const bidi = text => h('span', { dir: 'ltr', text });

let toastTimer;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.replaceChildren(ico('check'), h('span', { text: msg }));
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
}

const backdropBound = new WeakSet();
// Native <dialog>: Esc closes (browser), focus returns to the opener. CSS makes it a bottom sheet under 900px.
export function openDialog(dlg) {
  const opener = document.activeElement;
  if (!backdropBound.has(dlg)) {
    backdropBound.add(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
  dlg.addEventListener('close', () => { if (opener?.isConnected) opener.focus(); }, { once: true });
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('input:not([type=hidden]),select,textarea')?.focus();
  return dlg;
}

// The one dialog header: title + close button. The icon picker uses it alone; every other dialog goes through dialogShell.
export const dialogHead = (dlg, title, { titleId = 'dlg-title' } = {}) =>
  h('div', { class: 'dlg-h' }, h('h2', { id: titleId, text: title }),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg.close() } }, ico('x')));

export const dialogShell = (dlg, title, ...body) => dlg.replaceChildren(dialogHead(dlg, title), h('div', { class: 'dlg-b' }, ...body));

// The one error banner. action: an optional node (e.g. a retry button) shown under the message.
export const errorBanner = (msg, { action } = {}) => h('div', { class: 'notice err', role: 'alert' }, ico('warn'),
  action ? h('div', { class: 'grow' }, h('p', { text: msg }), action) : h('p', { class: 'grow', text: msg }));

// The one labelled field with an inline error (warning icon + text). show(msg, target) marks target (default: control)
// invalid and links the error; show('') clears it. Other aria-describedby ids on target are kept.
// bankSaid: { value, name, onReset, same } adds "Bank said: value" + Reset under the field (value keeps its own direction; name is the field's name).
// same() says whether the control equals the bank value; the hint hides then and shows again when the user edits away from it.
export function field(id, label, control, { help, extra, bankSaid } = {}) {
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
  return { err, show, node: h('div', { class: 'field' }, label && h('label', { for: id, text: label }), control, extra, help && h('span', { class: 'help', id: `${id}-h`, text: help }), said, err) };
}

export const stateLoading = (container, { rows = 3 } = {}) =>
  container.replaceChildren(h('div', { class: 'stack', role: 'status', 'aria-label': tr('loading') },
    ...Array.from({ length: rows }, () => h('div', { class: 'skel' }))));

// opts: { title, body, icon = 'check', action: Node }
export const stateEmpty = (container, { title, body, icon = 'check', action } = {}) =>
  container.replaceChildren(h('div', { class: 'card empty' }, h('div', { class: 'ill' }, ico(icon)),
    h('h2', { text: title }), body && h('p', { class: 'muted', text: body }), action));

// opts: { onRetry, title, body }
export const stateError = (container, { onRetry, title, body } = {}) =>
  container.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'),
    h('div', { class: 'grow' }, h('h2', { text: title ?? tr('err_title') }), h('p', { text: body ?? tr('err_body') }),
      h('div', { class: 'acts' }, h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => onRetry?.() }, text: tr('retry') })))));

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

// tag: { name, name_ar, color, disabled }. Hand-added: filled, solid, tag icon. Inherited: outline, dashed, arrow icon + "From category X".
export function tagChip(tag, { inherited = false, fromCategory = '', ranged = false, outside = '' } = {}) {
  const from = inherited ? tr('tag_from', { c: fromCategory }) : '';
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
    const s = tr(v ? 'enabled' : 'disabled');
    label.textContent = s; btn.setAttribute('aria-label', tr('sw', { n: name, s }));
  };
  set(on);
  btn.addEventListener('click', async () => {
    const prev = on; set(!prev);
    try { await onChange?.(!prev); } catch { set(prev); }
  });
  return btn;
}

// items: [{ value, label, lang?, disabled? }]. Returns the group; onChange(value).
export function segmented(items, value, onChange, { label } = {}) {
  const btns = items.map(it => h('button', { type: 'button', 'aria-pressed': String(it.value === value), lang: it.lang || null, disabled: it.disabled || null, 'aria-disabled': it.disabled ? 'true' : null,
    on: { click: () => { btns.forEach((b, j) => b.setAttribute('aria-pressed', String(items[j].value === it.value))); onChange(it.value); } }, text: it.label }));
  return h('span', { class: 'seg', role: 'group', 'aria-label': label || null }, ...btns);
}

export const dataChanged = () => window.dispatchEvent(new Event('floosy:data-changed'));

// 078: merchant logo with category-icon fallback. src: data URI from merchants.logo_data (only raster data: URIs are shown).
const LOGO_OK = /^data:image\/(png|x-icon|gif|jpeg|webp);base64,/;
export function logoIcon(src, cat) {
  const fallback = () => withColor(h('span', { class: 'cico' }, categoryIcon(cat?.icon)), cat?.color, cat?.color_hex);
  if (!LOGO_OK.test(src || '')) return fallback();
  const img = h('img', { class: 'logo40', alt: '', src });
  img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
  return img;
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
