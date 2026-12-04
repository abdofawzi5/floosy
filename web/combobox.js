// Shared searchable dropdown (063/064). One component for every <select>: call sites pass options, labels and onChange.
// Options: label (accessible name; hidden when chip), chip: compact row trigger (no visible label).
// Option = { value, label, labelAr?, icon?, color?, colorHex?, logo?, sub?, chip?, disabled? }.
// logo: data: URI or null (null draws the first letter); sub: muted text after the label. Panel is a native popover (top layer),
// so a surrounding <dialog> cannot clip it. Desktop: popover under the field; under 900px: bottom sheet.
import { h, ico } from './dom.js';
import { lang, t } from './i18n.js';
import { palVar } from './data.js';
import { categoryIcon } from './icons.js';
import { avatar, chipOf } from './ui.js';

const S = {
  en: { none: 'No matches', none2: 'Try another word.', one: '1 option', many: '{n} options', unavail: 'Unavailable',
    search: 'Search {l}', clear: 'Clear search', close: 'Close', choose: 'Choose' },
  ar: { none: 'لا توجد نتائج', none2: 'جرّب كلمة أخرى.', one: 'خيار واحد', many: '{n} خيارات', unavail: 'غير متاح',
    search: 'بحث في {l}', clear: 'مسح البحث', close: 'إغلاق', choose: 'اختر' },
};
const tr = (k, v) => t(S, k, v);

// Lower-case; Arabic: drop diacritics and tatweel, fold alef variants.
export const normalize = s => String(s ?? '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا');
export const optLabel = (o, l = lang()) => (l === 'ar' ? o.labelAr || o.label : o.label || o.labelAr) ?? '';
export const filterOptions = (options, q) => {
  const n = normalize(q).trim();
  return n ? options.filter(o => normalize(`${o.label ?? ''} ${o.labelAr ?? ''}`).includes(n)) : options;
};
// Multiple mode: add v to the array, or drop it when present.
export const toggleValue = (arr, v) => (arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);
// Next enabled index from `from` in direction dir (+1/-1), no wrap; -1 if none. from=-1 + dir=1 gives the first.
export function nextEnabled(items, from, dir) {
  for (let i = from + dir; i >= 0 && i < items.length; i += dir) if (!items[i].disabled) return i;
  return -1;
}

let uidN = 0;
const MOBILE = '(max-width:899.98px)';

// multiple: true -> value is an array, onChange(values[]), panel stays open, selected shown as removable chips under the trigger;
// countLabel(n), removeLabel(label), clearLabel, doneLabel are passed by the caller (no text of its own in this mode).
export function combobox({ label = '', options = [], value = null, placeholder, onChange, searchMin = 7, chip = false,
  multiple = false, countLabel, removeLabel, clearLabel, doneLabel } = {}) {
  if (multiple && [countLabel, removeLabel, clearLabel, doneLabel].some(x => !x)) throw new Error('combobox multiple: countLabel, removeLabel, clearLabel and doneLabel are required');
  const uid = `cb${++uidN}`, searchable = options.length > searchMin;
  let cur = multiple ? [...(value ?? [])] : value, isOpen = false, items = options, hi = -1;
  const byValue = v => options.find(o => o.value === v);
  const isSel = o => (multiple ? cur.includes(o.value) : o.value === cur);

  const lead = o => {
    if (o && 'logo' in o) return avatar({ linkLogo: o.logo, name: optLabel(o) }, { size: 'sm' });
    if (!o || (o.icon == null && o.color == null && !o.colorHex)) return null;
    const el = o.icon != null ? h('span', { class: 'cico sm' }, categoryIcon(o.icon)) : h('span', { class: 'cb-dot' });
    el.style.setProperty('--c', palVar(o.color, o.colorHex));
    return el;
  };

  const labelEl = label && h('span', { class: 'cb-label', id: `${uid}-l`, text: label });
  const valEl = h('span', { class: 'cb-val', id: `${uid}-v` });
  const leadSlot = h('span', { class: 'cb-lead' });
  const trigger = h('button', { type: 'button', class: 'cb-trigger', role: 'combobox', 'aria-haspopup': 'listbox',
    'aria-expanded': 'false', 'aria-controls': `${uid}-list`, 'aria-labelledby': label ? `${uid}-l ${uid}-v` : `${uid}-v` },
    leadSlot, valEl, ico('chev', 'cb-chev'));

  const search = searchable ? h('input', { type: 'text', class: 'cb-q', role: 'combobox', autocomplete: 'off', spellcheck: 'false',
    'aria-autocomplete': 'list', 'aria-expanded': 'true', 'aria-controls': `${uid}-list`, 'aria-label': tr('search', { l: label }) }) : null; // null, not false: ?. below only skips null/undefined
  const clear = searchable ? h('button', { type: 'button', class: 'cb-clear', hidden: true, 'aria-label': tr('clear') }, ico('x')) : null;
  const closeBtn = h('button', { type: 'button', class: 'cb-x', 'aria-label': tr('close') }, ico('x'));
  const list = h('ul', { class: 'cb-list', id: `${uid}-list`, role: 'listbox', 'aria-labelledby': label ? `${uid}-l` : null, 'aria-multiselectable': multiple ? 'true' : null,
    'aria-label': label ? null : placeholder || tr('choose') });
  const live = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  const empty = h('div', { class: 'cb-none' }); // attached only when empty, outside the listbox
  const clearAll = multiple ? h('button', { type: 'button', class: 'btn ghost', text: clearLabel }) : null;
  const done = multiple ? h('button', { type: 'button', class: 'btn primary', text: doneLabel }) : null;
  const foot = multiple ? h('div', { class: 'cb-foot' }, clearAll, done) : null;
  const chips = multiple ? h('div', { class: 'cb-chips' }) : null;
  const panel = h('div', { class: 'cb-panel', popover: 'manual' },
    h('div', { class: 'cb-sheet-head' }, h('span', { class: 'cb-grab' }), h('span', { class: 'cb-title', text: label }), closeBtn),
    searchable && h('div', { class: 'cb-search' }, search, clear), list, foot, live);
  const root = h('div', { class: chip ? 'cb cb-chip' : 'cb' }, labelEl, trigger, chips, panel);

  function paintTrigger() {
    if (multiple) {
      const sel = cur.map(byValue).filter(Boolean);
      valEl.textContent = sel.length > 1 ? countLabel(sel.length) : sel.length ? optLabel(sel[0]) : placeholder ?? tr('choose');
      valEl.classList.toggle('ph', !sel.length);
      leadSlot.replaceChildren(...[sel.length === 1 && lead(sel[0])].filter(Boolean));
      chips.replaceChildren(...sel.map(o => chipOf('', null, optLabel(o), { name: optLabel(o), removeLabel: removeLabel(optLabel(o)), onRemove: () => { pick(o); trigger.focus(); } })));
      clearAll.disabled = !sel.length;
      return;
    }
    const o = byValue(cur);
    valEl.textContent = o ? optLabel(o) : placeholder ?? tr('choose');
    valEl.classList.toggle('ph', !o);
    leadSlot.replaceChildren(...[lead(o)].filter(Boolean));
  }

  const optId = i => `${uid}-o${i}`;
  function paintHi() {
    list.querySelectorAll('.hl').forEach(el => el.classList.remove('hl'));
    const id = hi >= 0 ? optId(hi) : null, el = id && document.getElementById(id);
    el?.classList.add('hl'); el?.scrollIntoView?.({ block: 'nearest' });
    for (const f of [trigger, search]) if (f) id ? f.setAttribute('aria-activedescendant', id) : f.removeAttribute('aria-activedescendant');
  }
  function paintList() {
    if (!items.length) {
      list.hidden = true; list.after(empty);
      empty.replaceChildren(h('strong', { text: tr('none') }), h('span', { text: tr('none2') }));
      live.textContent = tr('none'); return;
    }
    list.hidden = false; empty.remove();
    list.replaceChildren(...items.map((o, i) => h('li', { class: 'cb-opt', id: optId(i), role: 'option',
      'aria-selected': String(isSel(o)), 'aria-disabled': o.disabled ? 'true' : null,
      on: { mousedown: e => e.preventDefault(), mousemove: () => { if (!o.disabled && hi !== i) { hi = i; paintHi(); } }, click: () => pick(o) } },
      lead(o), h('span', { class: 'cb-ol', text: optLabel(o) }), o.sub && h('span', { class: 'muted', text: o.sub }),
      o.chip && h('span', { class: 'chip', text: o.chip }), o.disabled && h('span', { class: 'chip', text: tr('unavail') }),
      ico('check', 'cb-check'))));
    live.textContent = items.length === 1 ? tr('one') : tr('many', { n: items.length });
  }
  function refilter(q) {
    items = filterOptions(options, q);
    const k = items.findIndex(o => isSel(o) && !o.disabled);
    hi = q.trim() || k < 0 ? nextEnabled(items, -1, 1) : k;
    paintList(); paintHi();
    if (clear) clear.hidden = !q;
  }

  function place() {
    if (matchMedia(MOBILE).matches) return;
    const r = trigger.getBoundingClientRect(), w = panel.offsetWidth, ph = panel.offsetHeight, gap = 4;
    const up = innerHeight - r.bottom < ph + gap && r.top > innerHeight - r.bottom;
    const x = lang() === 'ar' ? r.right - w : r.left;
    panel.style.setProperty('--cb-x', `${Math.max(8, Math.min(x, innerWidth - w - 8))}px`);
    panel.style.setProperty('--cb-y', `${Math.max(8, up ? r.top - ph - gap : r.bottom + gap)}px`);
    panel.style.setProperty('--cb-w', `${r.width}px`);
  }
  const onOutside = e => {
    const p = panel.getBoundingClientRect();
    const inPanel = e.clientX >= p.left && e.clientX <= p.right && e.clientY >= p.top && e.clientY <= p.bottom;
    if (!inPanel && !trigger.contains(e.target)) close(false);
  };
  // The sheet stays open on mobile: the on-screen keyboard fires resize/scroll.
  const onScroll = e => { if (!matchMedia(MOBILE).matches && !panel.contains(e.target)) close(false); };
  const onResize = () => { if (!matchMedia(MOBILE).matches) close(false); };

  function open(seed = '') {
    if (isOpen || trigger.disabled) return;
    isOpen = true;
    trigger.setAttribute('aria-expanded', 'true');
    panel.showPopover();
    if (matchMedia(MOBILE).matches) document.documentElement.classList.add('cb-lock');
    if (search) search.value = seed;
    refilter(seed);
    place();
    document.addEventListener('pointerdown', onOutside, true);
    addEventListener('scroll', onScroll, true); addEventListener('resize', onResize);
    (search || trigger).focus();
  }
  function close(refocus = true) {
    if (!isOpen) return;
    isOpen = false;
    trigger.setAttribute('aria-expanded', 'false'); trigger.removeAttribute('aria-activedescendant');
    panel.hidePopover();
    document.documentElement.classList.remove('cb-lock');
    document.removeEventListener('pointerdown', onOutside, true);
    removeEventListener('scroll', onScroll, true); removeEventListener('resize', onResize);
    if (refocus) trigger.focus();
  }
  function pick(o) {
    if (o.disabled) return;
    if (multiple) {
      cur = toggleValue(cur, o.value); paintTrigger(); if (isOpen) paintList();
      onChange?.([...cur]); trigger.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    const changed = o.value !== cur;
    cur = o.value; paintTrigger(); close(true);
    if (changed) { onChange?.(cur); trigger.dispatchEvent(new Event('change', { bubbles: true })); } // lets a wrapping field (bank-said hint) follow the value
  }
  const move = i => { if (i >= 0) { hi = i; paintHi(); } };

  function onKey(e) {
    const { key } = e, mod = e.ctrlKey || e.metaKey;
    if (!isOpen) {
      if (e.target !== trigger) return;
      if (key === 'ArrowDown' || key === 'ArrowUp') { e.preventDefault(); open(); }
      else if (key.length === 1 && !mod && !e.altKey && key !== ' ') { e.preventDefault(); open(searchable ? key : ''); if (!searchable) typeAhead(key); }
      return;
    }
    if (key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (key === 'Tab') close(true);
    else if (multiple && key === 'Backspace' && e.target === search && !search.value && cur.length) { e.preventDefault(); pick(byValue(cur[cur.length - 1])); }
    else if (key === ' ' && !searchable) { e.preventDefault(); if (items[hi]) pick(items[hi]); }
    else if (key === 'ArrowDown') { e.preventDefault(); move(nextEnabled(items, hi, 1)); }
    else if (key === 'ArrowUp') { e.preventDefault(); move(nextEnabled(items, hi < 0 ? items.length : hi, -1)); }
    else if ((key === 'Home' || key === 'End') && (!searchable || mod)) {
      e.preventDefault(); move(key === 'Home' ? nextEnabled(items, -1, 1) : nextEnabled(items, items.length, -1));
    } else if (key === 'Enter') { e.preventDefault(); if (items[hi]) pick(items[hi]); }
    else if (!searchable && key.length === 1 && !mod && key !== ' ') { e.preventDefault(); typeAhead(key); }
  }
  function typeAhead(ch) {
    const n = normalize(ch), start = hi < 0 ? -1 : hi;
    const hit = [...items.keys()].filter(i => !items[i].disabled && normalize(optLabel(items[i])).startsWith(n));
    move(hit.find(i => i > start) ?? hit[0] ?? -1);
  }

  trigger.addEventListener('click', () => (isOpen ? close(true) : open()));
  trigger.addEventListener('keydown', onKey);
  search?.addEventListener('keydown', onKey);
  search?.addEventListener('input', () => refilter(search.value));
  clear?.addEventListener('click', () => { search.value = ''; refilter(''); search.focus(); });
  closeBtn.addEventListener('click', () => close(true));
  done?.addEventListener('click', () => close(true));
  clearAll?.addEventListener('click', () => {
    if (!cur.length) return;
    cur = []; paintTrigger(); paintList(); onChange?.([]); trigger.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const onLang = () => {
    if (!root.isConnected) { window.removeEventListener('floosy:lang', onLang); return; } // re-rendered away
    paintTrigger();
    closeBtn.setAttribute('aria-label', tr('close')); clear?.setAttribute('aria-label', tr('clear'));
    search?.setAttribute('aria-label', tr('search', { l: label }));
    if (!label) list.setAttribute('aria-label', placeholder || tr('choose'));
    if (isOpen) refilter(search?.value ?? '');
  };
  window.addEventListener('floosy:lang', onLang);

  paintTrigger();
  Object.defineProperty(root, 'value', { get: () => cur, set: v => { cur = multiple ? [...(v ?? [])] : v; paintTrigger(); } });
  root.trigger = trigger; // call sites focus it / mark aria-invalid
  return root;
}
