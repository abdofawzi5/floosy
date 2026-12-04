// The one "ask one question" dialog, in the shared #dlg. The caller passes the texts, data and writes; this holds none.
import { h } from '../dom.js';
import { t } from '../i18n.js';
import { dialogShell, dialogFooter, field, errorBanner, openDialog, segmented } from '../ui.js';
import { combobox } from '../combobox.js';

const T = {
  en: { save: 'Save', skip: 'Skip', e_dom: 'Type only the website name, like example.com. No https://, no slashes, no spaces.',
    e_dom_len: 'The website name is too long (253 characters at most).', fail: 'Could not save. Nothing was changed. Try again.' },
  ar: { save: 'حفظ', skip: 'تخطي', e_dom: 'اكتب اسم الموقع فقط، مثل example.com. بدون https:// أو شرطات مائلة أو مسافات.',
    e_dom_len: 'اسم الموقع طويل جدًا (253 حرفًا كحد أقصى).', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.' },
};
const tr = k => t(T, k);
const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/; // same as migration 010
const dlg = () => document.getElementById('dlg');

// Domain rule: returns { value } (trimmed, lowercased) or { error }. Empty is left to the caller's validate.
export function checkDomain(raw) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value.length > 253) return { error: tr('e_dom_len') };
  return value && !DOMAIN.test(value) ? { error: tr('e_dom') } : { value };
}

// cfg: { question, hint?, progress?, saveLabel?, control: 'category'|'domain'|'yesno'|'choice'|'number', value, options,
//   label? (field label), suggest? { line, use, value } (category control: a hint line and a button that picks value), skipLabel? (text of the secondary button, default Skip), validate?(value) -> error text or '', onSave(value) (awaited; throw or return { error } to fail),
//   onSkip?(), next?() -> the next cfg, or nothing to close }.
// category/choice options: [{ value, label, ... }]. yesno shows no control, only the question and the buttons.
export function open(cfg) {
  render(cfg);
  openDialog(dlg());
  focusControl();
}

const focusControl = () => dlg().querySelector('input,textarea,.cb-trigger,.seg button[aria-pressed=true],.seg button')?.focus();

function render({ question, hint, progress, saveLabel, control = 'yesno', value = '', options = [], label = '', suggest, skipLabel, validate, onSave, onSkip, next }) {
  let cur = value;
  const advance = () => { const n = next?.(); if (n) { render(n); focusControl(); } else dlg().close(); };
  const id = 'ask-v';
  let el, shown = () => {};
  if (control === 'category') {
    el = combobox({ label, options, value: value || null, searchMin: 0, onChange: v => { cur = v; shown(''); } });
  } else if (control === 'choice') {
    el = segmented(options, value, v => { cur = v; shown(''); }, { label });
  } else if (control !== 'yesno') {
    const dom = control === 'domain';
    el = h('input', { class: 'input', id, type: 'text', value: String(value ?? ''), ...(dom
      ? { dir: 'ltr', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', maxlength: 400 } : { inputmode: 'decimal', dir: 'ltr' }) });
    el.addEventListener('input', () => { cur = el.value; });
  }
  const fld = el && field(id, label, el, { help: hint });
  if (fld) shown = (m) => fld.show(m, el.trigger ?? (el.matches?.('.seg') ? el.querySelector('button') : el));
  const status = h('div');
  const skip = onSkip && h('button', { class: 'btn btn-secondary', type: 'button', text: skipLabel || tr('skip'), on: { click: async () => { await onSkip(); advance(); } } });
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: saveLabel || tr('save') });
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault(); shown(''); status.replaceChildren();
    let v = cur;
    if (control === 'domain') { const c = checkDomain(cur); if (c.error) return (shown(c.error), el.focus()); v = c.value; }
    const bad = validate?.(v);
    if (bad) return (shown(bad), (el?.trigger ?? el?.querySelector?.('button') ?? el)?.focus());
    save.disabled = true; save.setAttribute('aria-busy', 'true');
    let err;
    try { err = (await onSave(control === 'number' ? Number(v) : v))?.error; } catch (x) { err = x || true; }
    save.disabled = false; save.removeAttribute('aria-busy');
    if (err) return status.replaceChildren(errorBanner(err.message || tr('fail')));
    advance();
  } } },
  progress && h('p', { class: 'help', text: progress }),
  fld ? fld.node : hint && h('p', { class: 'help', text: hint }),
  suggest && h('p', { class: 'help row' }, h('span', {}, suggest.line), h('button', { class: 'btn btn-ghost', type: 'button', text: suggest.use,
    on: { click: () => { el.value = suggest.value; cur = suggest.value; shown(''); } } })), status,
  dialogFooter(dlg(), { primary: save, lead: skip, cancel: false }));
  dialogShell(dlg(), question, form);
}
