// The one merchant dialog (rename, plus app domain when the caller asks), in the shared #dlg. Used by Subscriptions and the transaction form.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { t } from '../i18n.js';
import { dialogShell, field, errorBanner, openDialog, toast, dataChanged } from '../ui.js';
import { merchantName } from '../data.js';

const T = {
  en: { title: 'Rename merchant', name: 'Name', name_h: 'The new name applies to every transaction of this merchant.', count: 'Transactions of this merchant: {n}',
    bank: 'Bank name:', reset: 'Reset to bank name', dom: 'App domain', dom_h: 'For example example.com. Leave empty for no logo.',
    logo_h: 'The logo appears after the next Mac sync. Until then the category icon shows.', save: 'Save name', cancel: 'Cancel',
    done: 'Renamed. Every transaction of this merchant shows the new name.', e_name: 'Enter a name up to 80 characters, or leave it empty to use the bank name.',
    e_dom: 'Enter a domain such as example.com, without https:// or a path.', e_dom_len: 'Domain can be at most 253 characters.', fail: 'Couldn’t save. Nothing was changed. Try again.' },
  ar: { title: 'إعادة تسمية التاجر', name: 'الاسم', name_h: 'يسري الاسم الجديد على كل معاملات هذا التاجر.', count: 'معاملات هذا التاجر: {n}',
    bank: 'اسم البنك:', reset: 'استعادة اسم البنك', dom: 'نطاق التطبيق', dom_h: 'مثل example.com. اتركه فارغًا لعدم عرض شعار.',
    logo_h: 'يظهر الشعار بعد المزامنة التالية على الماك. حتى ذلك الحين تظهر أيقونة الفئة.', save: 'حفظ الاسم', cancel: 'إلغاء',
    done: 'تمت إعادة التسمية. كل معاملات هذا التاجر تعرض الاسم الجديد.', e_name: 'أدخل اسمًا حتى 80 حرفًا، أو اتركه فارغًا لاستخدام اسم البنك.',
    e_dom: 'أدخل نطاقًا مثل example.com، بدون https:// أو مسار.', e_dom_len: 'النطاق لا يزيد على 253 حرفًا.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/; // same as migration 010
const dlg = () => document.getElementById('dlg');

// merchantId is also the bank descriptor. opts: { domain: show the app-domain field, appDomain: its current value, count: number of rows,
// title / toast: override the texts, back(): called on Cancel and after Save instead of closing the dialog }.
export function open(merchantId, { domain = false, appDomain = '', count, title, toast: doneText, back } = {}) {
  const orig = merchantName(merchantId) !== merchantId ? merchantName(merchantId) : '';
  const done = () => back ? back() : dlg().close();
  const text = (id, label, help, attrs, val) => {
    const input = h('input', { class: 'input', id, type: 'text', value: val || '', 'aria-describedby': `${id}-h`, ...attrs });
    return { input, ...field(id, label, input, { help }) };
  };
  const fn = text('me-name', tr('name'), tr('name_h'), { maxlength: 400, placeholder: merchantId }, orig);
  const fd = domain && text('me-dom', tr('dom'), tr('dom_h'), { maxlength: 400, dir: 'ltr', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' }, appDomain);
  const status = h('div');
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    for (const f of [fn, fd]) f && f.show('');
    status.replaceChildren();
    const display_name = fn.input.value.trim() || null;
    if (display_name && ([...display_name].length > 80 || /[\u0000-\u001F\u007F-\u009F]/.test(display_name))) return (fn.show(tr('e_name')), fn.input.focus());
    const patch = { display_name };
    if (fd) {
      const app_domain = fd.input.value.trim().toLowerCase() || null;
      if (app_domain && app_domain.length > 253) return (fd.show(tr('e_dom_len')), fd.input.focus());
      if (app_domain && !DOMAIN.test(app_domain)) return (fd.show(tr('e_dom')), fd.input.focus());
      patch.app_domain = app_domain;
    }
    save.disabled = true;
    const { error } = await db.from('merchants').update(patch).eq('id', merchantId);
    save.disabled = false;
    if (error) return status.replaceChildren(errorBanner(error.message || tr('fail')));
    done(); toast(doneText || tr('done')); dataChanged();
  } } },
  fn.node,
  count != null && h('p', { class: 'help', text: tr('count', { n: count }) }),
  h('p', { class: 'raw' }, tr('bank'), ' ', h('span', { dir: 'ltr', text: merchantId }),
    h('button', { class: 'btn btn-ghost', type: 'button', text: tr('reset'), on: { click: () => { fn.input.value = ''; fn.show(''); fn.input.focus(); } } })),
  fd && fd.node, fd && h('p', { class: 'hint' }, ico('info'), h('span', { text: tr('logo_h') })), status,
  h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: done } }), save));
  dialogShell(dlg(), title || tr('title'), form);
  openDialog(dlg());
}
