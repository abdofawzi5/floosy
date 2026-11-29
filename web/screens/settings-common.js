// Shared by the Categories and Tags tabs (settings-categories.js, settings-tags.js): dialog shell, field, list row, enable/disable.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { cairoToday } from '../format.js';
import { toast, switchControl, dataChanged } from '../ui.js';
import { name, palVar } from '../data.js';

const T = {
  en: { edit: 'Edit',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    n_en: 'Name in English',
    n_ar: 'Name in Arabic',
    e_en: 'Enter the English name (up to 40 characters).',
    e_ar: 'Enter the Arabic name (up to 40 characters).',
    f_color: 'Colour',
    off: '“{n}” disabled. Hidden from pickers; old transactions keep it.',
    on: '“{n}” enabled.',
    disabled: 'Disabled',
    fail: 'Couldn’t save: {m}' },
  ar: { edit: 'تعديل',
    cancel: 'إلغاء',
    save: 'حفظ',
    close: 'إغلاق',
    n_en: 'الاسم بالإنجليزية',
    n_ar: 'الاسم بالعربية',
    e_en: 'أدخل الاسم بالإنجليزية (حتى 40 حرفًا).',
    e_ar: 'أدخل الاسم بالعربية (حتى 40 حرفًا).',
    f_color: 'اللون',
    off: 'تم تعطيل «{n}». اختفى من القوائم وتحتفظ به المعاملات القديمة.',
    on: 'تم تفعيل «{n}».',
    disabled: 'معطّل',
    fail: 'تعذّر الحفظ: {m}' },
};
export const tr = (k, v) => t(T, k, v);

export const dlg = () => document.getElementById('dlg');
export const colored = (el, c, hex) => (el.style.setProperty('--c', palVar(c, hex)), el);
export const cut = (rows, key, id) => rows.filter(r => r[key] === id);
// A link is active today unless it ended on or before today. Cairo dates compare as strings.
export const activeLinks = (links, today = cairoToday()) => links.filter(l => !l.until || l.until > today);

export const must = ({ error }) => { if (error) throw new Error(error.message); };
export const failToast = (e, key = 'fail') => { console.error(e); toast(tr(key, { m: e.message })); };

export function shell(title, ...body) {
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, ...body));
}

// A labelled field with an inline error (warning icon + text). check() returns an error message or ''.
export function field(id, label, control, { help } = {}) {
  const err = h('span', { class: 'err', id: `${id}-e`, role: 'alert', hidden: true }, ico('warn'), h('span'));
  const describe = [help && `${id}-h`].filter(Boolean).join(' ');
  if (describe) control.setAttribute('aria-describedby', describe);
  const show = msg => {
    control.setAttribute('aria-invalid', String(!!msg));
    control.setAttribute('aria-describedby', [describe, msg && `${id}-e`].filter(Boolean).join(' '));
    err.hidden = !msg; err.lastChild.textContent = msg || '';
  };
  return { show, node: h('div', { class: 'field' }, h('label', { for: id, text: label }), control, help && h('span', { class: 'help', id: `${id}-h`, text: help }), err) };
}

export const nameBlock = (item, l = lang()) => {
  const other = l === 'ar' ? item.name : item.name_ar;
  return h('span', { class: 'nm' }, h('strong', { text: name(item, l) }), other && other !== name(item, l) && h('span', { class: 'small muted', text: other, lang: l === 'ar' ? 'en' : 'ar' }));
};

export async function setDisabled(table, item, enabled) {
  const { data, error } = await db.from(table).update({ disabled: !enabled }).eq('id', item.id).select('id');
  if (error || !data?.length) { failToast(new Error(error?.message || 'No row changed.')); throw new Error('failed'); }
  toast(tr(enabled ? 'on' : 'off', { n: name(item, lang()) }));
  dataChanged();
}

export const row = (lead, info, item, table, onEdit) => h('li', { class: 'srow' }, lead, info,
  h('div', { class: 'ctl' }, switchControl({ name: name(item, lang()), on: !item.disabled, onChange: next => setDisabled(table, item, next) }),
    h('button', { class: 'btn btn-secondary', type: 'button', 'aria-label': `${tr('edit')} · ${name(item, lang())}`, on: { click: onEdit } }, ico('edit'), tr('edit'))));

export const byDisabled = (a, b) => Number(a.disabled) - Number(b.disabled);
