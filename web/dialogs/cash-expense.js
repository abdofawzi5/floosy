// Add, edit and delete a manual cash expense in the shared #dlg. open({ id }) edits; no id adds.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, cairoToday, cairoNoon } from '../format.js';
import { bidi, openDialog, toast, categoryChip, dataChanged } from '../ui.js';
import { load, category, name, pickable, userCategories } from '../data.js';

const T = {
  en: { add: 'Add cash expense', edit: 'Edit cash expense', help: 'Money you paid in cash. It counts as an expense.',
    amount: 'Amount (EGP)', date: 'Date', what: 'Where or what', what_h: 'For example, Corner shop or Taxi.', cat: 'Category', note: 'Note (optional)',
    e_amount: 'Enter an amount above zero, with up to 2 decimals.', e_date: 'Pick a date, not in the future.', e_what: 'Say where or what you paid for (up to 120 characters).',
    e_cat: 'Choose a category.', choose: 'Choose…', save: 'Save', cancel: 'Cancel', close: 'Close', delete: 'Delete',
    added: 'Added. Cash expense {a}.', updated: 'Updated.', deleted: 'Deleted. Cash expense {a}.',
    del_q: 'Delete this cash expense?', del_b: 'It will no longer count in your expenses. This can’t be undone.', del_yes: 'Delete expense',
    fail: 'Couldn’t save. Nothing was changed. Try again.', fail_del: 'Couldn’t delete. Nothing was changed. Try again.', gone: 'This expense can’t be changed any more.' },
  ar: { add: 'إضافة مصروف نقدي', edit: 'تعديل مصروف نقدي', help: 'مبلغ دفعته نقدًا. يُحسب كمصروف.',
    amount: 'المبلغ (ج.م)', date: 'التاريخ', what: 'أين أو ماذا', what_h: 'مثلًا: بقالة الحي أو تاكسي.', cat: 'التصنيف', note: 'ملاحظة (اختياري)',
    e_amount: 'أدخل مبلغًا أكبر من صفر، بحد أقصى خانتان عشريتان.', e_date: 'اختر تاريخًا لا يكون في المستقبل.', e_what: 'اكتب أين أو على ماذا دفعت (حتى 120 حرفًا).',
    e_cat: 'اختر تصنيفًا.', choose: 'اختر…', save: 'حفظ', cancel: 'إلغاء', close: 'إغلاق', delete: 'حذف',
    added: 'تمت الإضافة. مصروف نقدي {a}.', updated: 'تم التحديث.', deleted: 'تم الحذف. مصروف نقدي {a}.',
    del_q: 'حذف هذا المصروف النقدي؟', del_b: 'لن يُحسب بعد الآن ضمن مصروفاتك. لا يمكن التراجع عن ذلك.', del_yes: 'حذف المصروف',
    fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', fail_del: 'تعذّر الحذف. لم يتغير شيء. حاول مرة أخرى.', gone: 'لم يعد بالإمكان تعديل هذا المصروف.' },
};
const tr = (k, v) => t(T, k, v);
const dlg = () => document.getElementById('dlg');
const cairoDate = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
const AMOUNT = /^\d+(\.\d{1,2})?$/;

function shell(title, ...body) {
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, ...body));
}

function field(id, label, control, { help, extra } = {}) {
  const err = h('span', { class: 'err', id: `${id}-e`, hidden: true }, ico('warn'), h('span'));
  return { err, node: h('div', { class: 'field' }, h('label', { for: id, text: label }), control, extra, help && h('span', { class: 'help', id: `${id}-h`, text: help }), err) };
}

function setErr(input, err, msg) {
  const id = input.id;
  input.setAttribute('aria-invalid', String(!!msg));
  const base = (input.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== `${id}-e`);
  input.setAttribute('aria-describedby', (msg ? [...base, `${id}-e`] : base).join(' '));
  if (!input.getAttribute('aria-describedby')) input.removeAttribute('aria-describedby');
  err.hidden = !msg; err.lastChild.textContent = msg || '';
}

const banner = msg => h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: msg }));

async function fetchRow(id) {
  const { data, error } = await db.from('transactions')
    .select('id, source, occurred_at, amount, description, category_override, note').eq('id', id).maybeSingle();
  if (error || !data || data.source !== 'manual') throw new Error(error?.message || tr('gone'));
  return data;
}

export async function open({ id } = {}) {
  let row = null;
  try {
    await load();
    if (id) row = await fetchRow(id);
  } catch (e) {
    shell(tr(id ? 'edit' : 'add'), banner(e.message || tr('fail')));
    openDialog(dlg());
    return;
  }
  const today = cairoToday();
  const amt = h('input', { id: 'c-amt', class: 'input', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr', placeholder: '0.00', value: row ? Number(row.amount).toFixed(2) : '' });
  const day = h('input', { id: 'c-date', class: 'input', type: 'date', max: today, value: row ? cairoDate(row.occurred_at) : today });
  const what = h('input', { id: 'c-what', class: 'input', autocomplete: 'off', maxlength: 120, value: row?.description ?? '', 'aria-describedby': 'c-what-h' });
  const preview = h('span', { class: 'pv', 'aria-live': 'polite' });
  const cat = h('select', { id: 'c-cat', class: 'input' }, h('option', { value: '', text: tr('choose') }),
    ...pickable(userCategories(), row?.category_override).map(c => h('option', { value: c.id, text: name(c, lang()) })));
  // A row filed under a category outside the expense list still shows it, so editing doesn't silently drop it.
  const cur = row?.category_override;
  if (cur && !cat.querySelector(`option[value="${CSS.escape(cur)}"]`) && category(cur)) cat.append(h('option', { value: cur, text: name(category(cur), lang()) }));
  cat.value = cur ?? '';
  const showCat = () => preview.replaceChildren(...(cat.value && category(cat.value) ? [categoryChip(category(cat.value))] : []));
  cat.addEventListener('change', showCat); showCat();
  const note = h('textarea', { id: 'c-note', class: 'input', text: row?.note ?? '' });

  const fAmt = field('c-amt', tr('amount'), amt), fDay = field('c-date', tr('date'), day),
    fWhat = field('c-what', tr('what'), what, { help: tr('what_h') }), fCat = field('c-cat', tr('cat'), cat, { extra: preview }),
    fNote = field('c-note', tr('note'), note);
  const checks = [[amt, fAmt.err, () => AMOUNT.test(amt.value.replace(/,/g, '').trim()) && Number(amt.value.replace(/,/g, '')) > 0, 'e_amount'],
    [day, fDay.err, () => /^\d{4}-\d{2}-\d{2}$/.test(day.value) && day.value <= today, 'e_date'],
    [what, fWhat.err, () => what.value.trim().length > 0 && what.value.trim().length <= 120, 'e_what'],
    [cat, fCat.err, () => !!cat.value, 'e_cat']];
  const status = h('div');
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });

  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    const bad = checks.filter(([inp, err, ok, k]) => (setErr(inp, err, ok() ? '' : tr(k)), !ok()));
    if (bad.length) { bad[0][0].focus(); return; }
    const rec = { occurred_at: cairoNoon(day.value), amount: Number(amt.value.replace(/,/g, '')).toFixed(2), description: what.value.trim(),
      category_override: cat.value, note: note.value.trim() || null };
    status.replaceChildren(); save.disabled = true;
    const q = id ? db.from('transactions').update(rec).eq('id', id).select('id')
      : db.from('transactions').insert({ source: 'manual', bank: 'cash', kind: 'cash_expense', currency: 'EGP', ...rec }).select('id');
    const { data, error } = await q;
    save.disabled = false;
    if (error || !data?.length) { status.replaceChildren(banner(error?.message || tr('fail'))); return; }
    dlg().close();
    toast(id ? tr('updated') : tr('added', { a: money(Number(rec.amount), 'EGP', lang()) }));
    dataChanged();
  } } },
  fAmt.node, fDay.node, fWhat.node, fCat.node, fNote.node, status,
  h('div', { class: 'dlg-f' },
    id && h('button', { class: 'btn btn-danger', type: 'button', on: { click: () => confirmDelete(id, row, () => open({ id })) } }, ico('trash'), tr('delete')),
    h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => dlg().close() }, text: tr('cancel') }), save));

  shell(tr(id ? 'edit' : 'add'), h('p', { class: 'muted', text: tr('help') }), form);
  openDialog(dlg());
}

function confirmDelete(id, row, back) {
  const status = h('div');
  const yes = h('button', { class: 'btn btn-danger', type: 'button', text: tr('del_yes'), on: { click: async () => {
    status.replaceChildren(); yes.disabled = true;
    const { data, error } = await db.from('transactions').delete().eq('id', id).select('id');
    yes.disabled = false;
    if (error || !data?.length) { status.replaceChildren(banner(error?.message || tr('fail_del'))); return; }
    dlg().close();
    toast(tr('deleted', { a: money(Number(row.amount), 'EGP', lang()) }));
    dataChanged();
  } } });
  shell(tr('del_q'), h('p', { text: tr('del_b') }), h('p', { class: 'muted' }, bidi(money(Number(row.amount), 'EGP', lang())), ` · ${row.description}`), status,
    h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', on: { click: back }, text: tr('cancel') }), yes));
  dlg().querySelector('.dlg-f .btn')?.focus();
}
