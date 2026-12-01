// The account dialog (name + tags, one Save), in the shared #dlg. Used by the Accounts screen.
import { h } from '../dom.js';
import { db } from '../api.js';
import { t } from '../i18n.js';
import { dialogShell, dialogFooter, field, errorBanner, openDialog, toast, dataChanged, tagToggles, bidi } from '../ui.js';
import { accountName } from '../data.js';

const T = {
  en: { title: 'Edit account', name: 'Name', name_h: 'Leave empty to use the default name.', reset: 'Reset to default name',
    tags: 'Tags', tags_h: 'These tags apply to every past and future transaction of this account.', applies: 'Applies to {n} transactions now, and to every new one.',
    no_tags: 'You have no tags yet. Create them in Settings.', facts: 'From your bank messages. These cannot be changed.', bank: 'Bank', type: 'Type',
    num: 'Account number', none: 'Not in the messages', cash: 'Cash', card: 'Card', account: 'Account', save: 'Save', saving: 'Saving…',
    e_name: 'Enter a name up to 60 characters, or leave it empty to use the default name.', done: 'Saved {a}.', fail: 'Couldn’t save. Nothing was changed. Try again.' },
  ar: { title: 'تعديل الحساب', name: 'الاسم', name_h: 'اتركه فارغًا لاستخدام الاسم الافتراضي.', reset: 'العودة إلى الاسم الافتراضي',
    tags: 'الوسوم', tags_h: 'تنطبق هذه الوسوم على كل معاملة سابقة ومستقبلية لهذا الحساب.', applies: 'تنطبق الآن على {n} معاملات، وعلى كل معاملة جديدة.',
    no_tags: 'ليس لديك وسوم بعد. أنشئها من الإعدادات.', facts: 'من رسائل البنك. لا يمكن تغييرها.', bank: 'البنك', type: 'النوع',
    num: 'رقم الحساب', none: 'غير موجود في الرسائل', cash: 'نقدي', card: 'بطاقة', account: 'حساب', save: 'حفظ', saving: 'جارٍ الحفظ…',
    e_name: 'أدخل اسمًا حتى 60 حرفًا، أو اتركه فارغًا لاستخدام الاسم الافتراضي.', done: 'تم حفظ {a}.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const dlg = () => document.getElementById('dlg');

// account: a row of `accounts`. opts: { tags: all tags, tagIds: ids now on the account, count: its transactions, onDone(): after a save }.
export function open(account, { tags = [], tagIds = [], count = 0, onDone } = {}) {
  const isCash = account.id === 'cash';
  const defName = accountName({ id: account.id });
  const on = new Set(tagIds), start = new Set(tagIds);
  let cur = account.label?.trim() || '';
  const input = h('input', { class: 'input', id: 'ae-name', type: 'text', value: account.label?.trim() || '', maxlength: 400, placeholder: defName, 'aria-describedby': 'ae-name-h' });
  const fn = field('ae-name', tr('name'), input, { help: tr('name_h') });
  const status = h('div');
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    fn.show(''); status.replaceChildren();
    let label = input.value.trim();
    if ([...label].length > 60 || /[\u0000-\u001F\u007F-\u009F]/.test(label)) return (fn.show(tr('e_name')), input.focus());
    if (label === defName) label = '';
    save.disabled = true; save.textContent = tr('saving'); save.setAttribute('aria-busy', 'true');
    let error = null, wrote = false;
    const ok = r => { error = r.error; wrote ||= !r.error; return !r.error; };
    if (label !== cur && ok(await db.from('accounts').update({ label: label || null }).eq('id', account.id))) cur = label;
    const add = [...on].filter(x => !start.has(x)), del = [...start].filter(x => !on.has(x));
    // Move the baseline after each write, so a retry sends only what is still different.
    if (!error && add.length && ok(await db.from('account_tags').insert(add.map(tag_id => ({ account_id: account.id, tag_id }))))) add.forEach(x => start.add(x));
    for (const tag_id of del) if (!error && ok(await db.from('account_tags').delete().eq('account_id', account.id).eq('tag_id', tag_id))) start.delete(tag_id);
    save.disabled = false; save.textContent = tr('save'); save.removeAttribute('aria-busy');
    if (error) { if (wrote) dataChanged(); status.replaceChildren(errorBanner(tr('fail'))); save.focus(); return; }
    dlg().close(); toast(tr('done', { a: label || defName })); dataChanged(); onDone?.();
  } } },
  fn.node,
  h('button', { class: 'btn btn-ghost', type: 'button', text: tr('reset'), on: { click: () => { input.value = ''; fn.show(''); input.focus(); } } }),
  h('div', { class: 'stack' }, h('h3', { text: tr('tags') }), h('p', { class: 'help', text: tr('tags_h') }),
    tags.length ? tagToggles(tags.filter(g => !g.disabled || on.has(g.id)), on, next => { on.clear(); next.forEach(x => on.add(x)); }, { label: tr('tags') })
      : h('p', { class: 'help', text: tr('no_tags') }),
    h('p', { class: 'help', text: tr('applies', { n: count }) })),
  h('div', { class: 'stack' }, h('p', { class: 'help', text: tr('facts') }), h('dl', { class: 'dl' },
    h('dt', { text: tr('bank') }), h('dd', { text: isCash ? tr('cash') : account.bank }),
    h('dt', { text: tr('type') }), h('dd', { text: isCash ? tr('cash') : tr(/card/i.test(account.type || '') ? 'card' : 'account') }),
    !isCash && h('dt', { text: tr('num') }),
    !isCash && h('dd', {}, /^\w+:\d{4}$/.test(account.id) ? bidi(`•••• ${account.id.split(':')[1]}`) : tr('none')))),
  status, dialogFooter(dlg(), { primary: save }));
  dialogShell(dlg(), tr('title'), form);
  openDialog(dlg());
  input.focus();
}
