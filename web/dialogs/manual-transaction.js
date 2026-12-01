// Add, edit and delete a manual transaction of any kind in the shared #dlg. open({ id }) edits; no id adds (cash expense by default).
// An SMS row opens in bank mode: amount, date, currency locked; "Bank said" + reset per edited field; merchant rename; hide / unhide.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, cairoToday, cairoNoon, date, rate as fmtRate } from '../format.js';
import { bidi, openDialog, dialogShell, field, errorBanner, toast, dataChanged, segmented, tagToggles, chip } from '../ui.js';
import { combobox } from '../combobox.js';
import { confirmDelete } from './confirm-delete.js';
import { open as openMerchant } from './merchant-edit.js';
import { bankRecord } from './edit-calc.js';
import { load, pickable, userCategories, merchantName, category, rowLabel } from '../data.js';

const T = {
  en: { add: 'Add transaction', edit: 'Edit transaction', kind: 'Type', acct: 'Account', cash: 'Cash', cur: 'Currency', other: 'Other', code: 'Currency code (3 letters)',
    amount: 'Amount ({c})', date: 'Date', rate: 'EGP per 1 {c}', what: 'Where or what', what_h: 'For example, Corner shop or Taxi.',
    merch: 'Merchant (optional)', no_merch: 'No merchant', merch_h: 'Pick a saved merchant. Its name is the title unless you add a description. New merchants are not created here.',
    cat: 'Category', cat_opt: 'Category (optional)', cat_def: 'Default for this type', tags: 'Tags (optional)', note: 'Note (optional)',
    k_charge: 'Expense', k_refund: 'Refund', k_cash_expense: 'Cash expense', k_salary: 'Salary', k_xfer_in: 'Transfer in', k_xfer_out: 'Transfer out', k_atm: 'ATM withdrawal', k_card_payment: 'Card repayment',
    h_charge: 'Counts as an expense.', h_refund: 'Reduces your expenses.', h_cash_expense: 'Paid in cash. Counts as an expense.', h_salary: 'Money in. Counts as salary.',
    h_xfer_in: 'Money moving in. Not an expense.', h_xfer_out: 'Money moving out. Not an expense.', h_atm: 'Cash taken out. Not an expense.', h_card_payment: 'Paying off a card. Not an expense.',
    p_cash: 'Account set to Cash, because cash expenses are paid in cash.', p_kind: 'Type set to Cash expense, because the account is Cash.',
    p_clear: 'Account cleared. Pick a bank account for this type.', p_exp: 'Type changed to Expense, because the account is a bank account.',
    e_kind: 'Choose a type.', e_acct: 'Choose an account.', e_amount: 'Enter an amount above zero, with up to 2 decimals.',
    e_code: 'Enter a 3-letter currency code, like EUR. EGP is the default, so pick EGP above for that.', e_rate: 'Enter a rate above zero, or leave it empty.',
    e_date: 'Pick a date, not in the future.', e_what: 'Say where or what (up to 120 characters).', e_cat: 'Choose a category.',
    by_hand: 'By hand', online: 'Online rate', pending: 'Rate pending',
    hp_usd: 'Leave empty and the Mac sync adds the online rate for that day.', hp_other: 'There is no online rate for {c}. Type the rate to count this in your totals.',
    np_usd: 'Waiting for the online rate. It is not in your totals until the next Mac sync adds it. You can also type a rate now.',
    np_other: 'Waiting for a rate. It is not in your totals until you type one. {c} rates are never filled in automatically.',
    choose: 'Choose…', save: 'Save', save_tags: 'Save tags', cancel: 'Cancel', delete: 'Delete',
    added: 'Added. {t} {a}.', added_p: 'Added. {t} {a}. Waiting for a rate.', updated: 'Updated.', tags_saved: 'Tags saved.',
    del_q: 'Delete this transaction?', del_b: 'It will no longer count in your totals. This can’t be undone.', del_yes: 'Delete transaction', deleted: 'Deleted. {t} {a}.',
    fail: 'Couldn’t save. Nothing was changed. Try again.', fail_del: 'Couldn’t delete. Nothing was changed. Try again.', gone: 'This transaction can’t be changed any more.',
    tag_fail: 'Saved, but the tags were not saved. The transaction is in your list. Try the tags again.',
    k_declined: 'Declined', h_declined: 'Declined by the bank. Not an expense.', no_acct: 'No account', desc_n: 'Description', rate_n: 'Rate', amt_l: 'Amount',
    bank_h: 'From your bank SMS. Amount, date and currency can’t be changed.', desc_row: 'Description (this row only)',
    desc_h: 'Shown as the title of this row instead of the merchant name. Leave empty to use the merchant name.', merch_all: 'Merchant (all its rows)', no_merch_line: 'No merchant',
    rename: 'Rename', rename_x: 'Rename merchant {n}', merch_count: 'Transactions of this merchant: {n}', merch_desc: 'The list shows your description for this row.',
    merch_none_h: 'No merchant matched this message. Use the description to name this row.', hide: 'Hide', unhide: 'Unhide',
    hidden_n: 'This transaction is hidden. It is not in any list or total.', hide_q: 'Hide this transaction?',
    hide_b: 'It leaves every list, chart and total. It is not deleted, and a new sync will not bring it back. Find it under Transactions, Hidden.',
    hide_yes: 'Hide transaction', hidden_t: 'Hidden. Find it under Transactions, Hidden.', unhidden: 'Unhidden. It counts again.', fail_hide: 'Couldn’t hide. Nothing was changed. Try again.', fail_unhide: 'Couldn’t unhide. Nothing was changed. Try again.' },
  ar: { add: 'إضافة معاملة', edit: 'تعديل معاملة', kind: 'النوع', acct: 'الحساب', cash: 'نقدي', cur: 'العملة', other: 'أخرى', code: 'رمز العملة (3 أحرف)',
    amount: 'المبلغ ({c})', date: 'التاريخ', rate: 'جنيه لكل 1 {c}', what: 'أين أو ماذا', what_h: 'مثلًا: بقالة الحي أو تاكسي.',
    merch: 'التاجر (اختياري)', no_merch: 'بدون تاجر', merch_h: 'اختر تاجرًا محفوظًا. اسمه هو العنوان ما لم تضف وصفًا. لا تُنشأ تجار جدد هنا.',
    cat: 'التصنيف', cat_opt: 'التصنيف (اختياري)', cat_def: 'الافتراضي لهذا النوع', tags: 'الوسوم (اختياري)', note: 'ملاحظة (اختياري)',
    k_charge: 'مصروف', k_refund: 'استرداد', k_cash_expense: 'مصروف نقدي', k_salary: 'راتب', k_xfer_in: 'تحويل وارد', k_xfer_out: 'تحويل صادر', k_atm: 'سحب من ATM', k_card_payment: 'سداد بطاقة',
    h_charge: 'يُحسب كمصروف.', h_refund: 'يقلل مصروفاتك.', h_cash_expense: 'مدفوع نقدًا. يُحسب كمصروف.', h_salary: 'مال وارد. يُحسب كراتب.',
    h_xfer_in: 'مال يدخل. ليس مصروفًا.', h_xfer_out: 'مال يخرج. ليس مصروفًا.', h_atm: 'نقود مسحوبة. ليست مصروفًا.', h_card_payment: 'سداد بطاقة. ليس مصروفًا.',
    p_cash: 'تم ضبط الحساب على نقدي، لأن المصروف النقدي يُدفع نقدًا.', p_kind: 'تم ضبط النوع على مصروف نقدي، لأن الحساب نقدي.',
    p_clear: 'تم مسح الحساب. اختر حسابًا بنكيًا لهذا النوع.', p_exp: 'تم تغيير النوع إلى مصروف، لأن الحساب بنكي.',
    e_kind: 'اختر نوعًا.', e_acct: 'اختر حسابًا.', e_amount: 'أدخل مبلغًا أكبر من صفر، بحد أقصى خانتان عشريتان.',
    e_code: 'أدخل رمز عملة من 3 أحرف، مثل EUR. الجنيه هو الافتراضي، فاختر ج.م أعلاه.', e_rate: 'أدخل سعرًا أكبر من صفر، أو اتركه فارغًا.',
    e_date: 'اختر تاريخًا لا يكون في المستقبل.', e_what: 'اكتب أين أو ماذا (حتى 120 حرفًا).', e_cat: 'اختر تصنيفًا.',
    by_hand: 'يدوي', online: 'سعر إلكتروني', pending: 'السعر معلّق',
    hp_usd: 'اتركه فارغًا وستضيف مزامنة الماك السعر الإلكتروني لذلك اليوم.', hp_other: 'لا يوجد سعر إلكتروني لـ {c}. اكتب السعر ليُحسب ضمن إجمالياتك.',
    np_usd: 'بانتظار السعر الإلكتروني. لا يدخل في إجمالياتك حتى تضيفه مزامنة الماك التالية. ويمكنك أيضًا كتابة سعر الآن.',
    np_other: 'بانتظار سعر. لا يدخل في إجمالياتك حتى تكتب واحدًا. أسعار {c} لا تُملأ تلقائيًا أبدًا.',
    choose: 'اختر…', save: 'حفظ', save_tags: 'حفظ الوسوم', cancel: 'إلغاء', delete: 'حذف',
    added: 'تمت الإضافة. {t} {a}.', added_p: 'تمت الإضافة. {t} {a}. بانتظار السعر.', updated: 'تم التحديث.', tags_saved: 'تم حفظ الوسوم.',
    del_q: 'حذف هذه المعاملة؟', del_b: 'لن تُحسب بعد الآن ضمن إجمالياتك. لا يمكن التراجع عن ذلك.', del_yes: 'حذف المعاملة', deleted: 'تم الحذف. {t} {a}.',
    fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', fail_del: 'تعذّر الحذف. لم يتغير شيء. حاول مرة أخرى.', gone: 'لم يعد بالإمكان تعديل هذه المعاملة.',
    tag_fail: 'تم الحفظ، لكن لم تُحفظ الوسوم. المعاملة موجودة في قائمتك. جرّب حفظ الوسوم مرة أخرى.',
    k_declined: 'مرفوضة', h_declined: 'رفضها البنك. ليست مصروفًا.', no_acct: 'بدون حساب', desc_n: 'الوصف', rate_n: 'السعر', amt_l: 'المبلغ',
    bank_h: 'من رسالة البنك. لا يمكن تغيير المبلغ والتاريخ والعملة.', desc_row: 'الوصف (هذه المعاملة فقط)',
    desc_h: 'يظهر كعنوان لهذا الصف بدل اسم التاجر. اتركه فارغًا لاستخدام اسم التاجر.', merch_all: 'التاجر (كل معاملاته)', no_merch_line: 'بدون تاجر',
    rename: 'إعادة تسمية', rename_x: 'إعادة تسمية التاجر {n}', merch_count: 'معاملات هذا التاجر: {n}', merch_desc: 'تعرض القائمة وصفك لهذا الصف.',
    merch_none_h: 'لم يُطابق أي تاجر هذه الرسالة. استخدم الوصف لتسمية هذا الصف.', hide: 'إخفاء', unhide: 'إظهار',
    hidden_n: 'هذه المعاملة مخفية. ليست في أي قائمة أو إجمالي.', hide_q: 'إخفاء هذه المعاملة؟',
    hide_b: 'ستختفي من كل القوائم والرسوم والإجماليات. لن تُحذف، ولن تعيدها مزامنة جديدة. ستجدها في المعاملات، ثم المخفية.',
    hide_yes: 'إخفاء المعاملة', hidden_t: 'تم الإخفاء. ستجدها في المعاملات، ثم المخفية.', unhidden: 'تم الإظهار. تُحسب مرة أخرى.', fail_hide: 'تعذّر الإخفاء. لم يتغير شيء. حاول مرة أخرى.', fail_unhide: 'تعذّر الإظهار. لم يتغير شيء. حاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const dlg = () => document.getElementById('dlg');
const cairoDate = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
const AMOUNT = /^\d+(\.\d{1,2})?$/, RATE = /^\d+(\.\d{1,8})?$/;
const KINDS = ['charge', 'refund', 'cash_expense', 'salary', 'xfer_in', 'xfer_out', 'atm', 'card_payment'];
const SPENDING = ['charge', 'refund', 'cash_expense'];
const BANK_KINDS = [...KINDS.filter(k => k !== 'cash_expense'), 'declined']; // an SMS row is never a cash expense
const clean = s => s.replace(/,/g, '').trim();
const catOpt = c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex });

async function fetchRow(id) {
  const { data, error } = await db.from('transactions')
    .select('id, source, occurred_at, amount, description, category_override, note, kind, currency, account_id, merchant_id, fx_rate, fx_source, bank_values, hidden').eq('id', id).maybeSingle();
  if (error || !data || !['manual', 'sms'].includes(data.source)) throw new Error(error?.message || tr('gone'));
  const { data: tg, error: e2 } = await db.from('transaction_tags').select('tag_id').eq('transaction_id', id);
  if (e2) throw new Error(e2.message);
  return { ...data, tag_ids: tg.map(x => x.tag_id) };
}

// Writes only the difference between the saved and wanted tag ids. Returns true when it all worked.
async function syncTags(id, have, want) {
  const add = [...want].filter(x => !have.has(x)), del = [...have].filter(x => !want.has(x));
  if (add.length) { const { error } = await db.from('transaction_tags').insert(add.map(tag_id => ({ transaction_id: id, tag_id }))); if (error) return false; }
  for (const tag_id of del) { const { data, error } = await db.from('transaction_tags').delete().eq('transaction_id', id).eq('tag_id', tag_id).select('tag_id'); if (error || !data?.length) return false; }
  return true;
}

// retry (internal): { tags: Set } after a row was saved but its tags were not; the form then only saves tags.
// prefill (add only): { amount: number, date: 'YYYY-MM-DD', what: string } fills those fields.
export async function open({ id, retry, prefill } = {}) {
  let row = null, tagsAll;
  try {
    ({ tags: tagsAll } = await load());
    if (id) row = await fetchRow(id);
  } catch (e) {
    console.error(e);
    dialogShell(dlg(), tr(id ? 'edit' : 'add'), errorBanner(tr('fail')));
    openDialog(dlg());
    return;
  }
  const { accounts, categories, merchants } = await load();
  const l = lang(), today = cairoToday();
  const bank = row?.source === 'sms', bv = (bank && row.bank_values) || {};
  let count = null; // rows of this merchant, for the Rename help line; a failed read just hides it
  if (bank && row.merchant_id) ({ count } = await db.from('transactions').select('id', { count: 'exact', head: true }).eq('merchant_id', row.merchant_id));
  const saved = new Set(row?.tag_ids ?? []);
  let want = new Set(retry?.tags ?? saved);

  // ----- type and account (paired) -----
  const note1 = h('div', { class: 'help', role: 'status', 'aria-live': 'polite' });
  const kindHelp = h('span', { class: 'help' });
  const kind = combobox({ label: tr('kind'), placeholder: tr('choose'), value: row?.kind ?? 'cash_expense',
    options: (bank ? BANK_KINDS : KINDS).map(k => ({ value: k, label: tr(`k_${k}`), labelAr: tr(`k_${k}`) })),
    onChange: k => {
      kind.trigger.removeAttribute('aria-invalid'); paintKind(); paintCat();
      if (k === 'cash_expense' && acct.value !== 'cash') { acct.value = 'cash'; note1.textContent = tr('p_cash'); }
      else if (k !== 'cash_expense' && acct.value === 'cash') { acct.value = null; note1.textContent = tr('p_clear'); }
      else note1.textContent = '';
    } });
  kind.trigger.id = 'c-kind';
  const acct = combobox({ label: tr('acct'), placeholder: tr('choose'),
    value: row ? (row.account_id ?? (bank ? null : 'cash')) : 'cash',
    options: [...accounts.map(a => ({ value: a.id, label: a.label || a.id, labelAr: a.label || a.id })), ...(bank ? [] : [{ value: 'cash', label: tr('cash'), labelAr: tr('cash') }])],
    onChange: a => {
      acct.trigger.removeAttribute('aria-invalid');
      if (a === 'cash' && kind.value !== 'cash_expense') { kind.value = 'cash_expense'; note1.textContent = tr('p_kind'); paintKind(); paintCat(); }
      else if (a !== 'cash' && kind.value === 'cash_expense') { kind.value = 'charge'; note1.textContent = tr('p_exp'); paintKind(); paintCat(); }
      else note1.textContent = '';
    } });
  acct.trigger.id = 'c-acct';
  const paintKind = () => { kindHelp.textContent = tr(`h_${kind.value}`); };
  paintKind();
  const acctName = id => (id ? accounts.find(a => a.id === id)?.label || id : tr('no_acct'));
  const fKind = field('c-kind', '', kind, { extra: kindHelp, bankSaid: 'kind' in bv && { value: tr(`k_${bv.kind}`), name: tr('kind'), same: () => kind.value === bv.kind, onReset: () => { kind.value = bv.kind; paintKind(); paintCat(); } } });
  const fAcct = field('c-acct', '', acct, { bankSaid: 'account_id' in bv && { value: acctName(bv.account_id), name: tr('acct'), same: () => (acct.value ?? null) === (bv.account_id ?? null), onReset: () => { acct.value = bv.account_id; } } });

  // ----- currency, amount, rate -----
  const startCur = row?.currency ?? 'EGP';
  let curSel = startCur === 'EGP' || startCur === 'USD' ? startCur : 'OTHER';
  const code = h('input', { id: 'c-code', class: 'input', autocomplete: 'off', maxlength: 3, dir: 'ltr', placeholder: 'EUR', value: curSel === 'OTHER' ? startCur : '',
    on: { blur: () => { code.value = code.value.trim().toUpperCase(); }, input: () => paintCur() } });
  const fCode = field('c-code', tr('code'), code);
  const curCode = () => (curSel === 'OTHER' ? code.value.trim().toUpperCase() : curSel);
  const asUsd = () => curSel === 'OTHER' && code.value.trim().toUpperCase() === 'USD'; // typing USD under Other takes the USD path
  const curSeg = segmented([{ value: 'EGP', label: 'EGP' }, { value: 'USD', label: 'USD' }, { value: 'OTHER', label: tr('other') }], curSel,
    v => { curSel = v; paintCur(); }, { label: tr('cur') });
  const fCur = h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('cur') }), curSeg);
  const amtLabel = h('label', { for: 'c-amt' });
  const amt = h('input', { id: 'c-amt', class: 'input', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr', placeholder: '0.00', value: row ? Number(row.amount).toFixed(2) : prefill ? Number(prefill.amount).toFixed(2) : '', on: { input: () => paintRate() } });
  const fAmt = field('c-amt', '', amt); fAmt.node.prepend(amtLabel);
  const day = h('input', { id: 'c-date', class: 'input', type: 'date', max: today, value: row ? cairoDate(row.occurred_at) : prefill?.date ?? today });
  const fDay = field('c-date', tr('date'), day);
  const rate = h('input', { id: 'c-rate', class: 'input', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr', placeholder: '0.00', value: row?.fx_rate != null ? String(Number(row.fx_rate)) : '', on: { input: () => paintRate() } });
  const rateLabel = h('label', { for: 'c-rate' });
  const rateLive = h('div', { class: 'stack', 'aria-live': 'polite' });
  const rateHelp = h('span', { class: 'help' });
  const rateNote = h('div');
  const fRate = field('c-rate', '', rate, { extra: rateLive,
    bankSaid: 'fx_rate' in bv && { value: `@ ${fmtRate(bv.fx_rate)} · ${tr(bv.fx_source === 'manual' ? 'by_hand' : 'online')}`, name: tr('rate_n'), same: () => Number(clean(rate.value)) === Number(bv.fx_rate), onReset: () => { rate.value = String(Number(bv.fx_rate)); paintRate(); } } }); fRate.node.prepend(rateLabel); fRate.node.append(rateHelp, rateNote);
  const rateOk = () => { const v = clean(rate.value); return v === '' || (RATE.test(v) && Number(v) > 0); };
  function paintCur() {
    const c = curCode(), foreign = curSel !== 'EGP';
    fCode.node.hidden = curSel !== 'OTHER';
    amtLabel.textContent = tr('amount', { c: c || '…' });
    fRate.node.hidden = !foreign;
    rateLabel.textContent = tr('rate', { c: c || '…' });
    paintRate();
  }
  function paintRate() {
    if (curSel === 'EGP') return;
    const c = curCode() || '…', v = clean(rate.value), a = clean(amt.value), usd = curSel === 'USD' || asUsd();
    const typed = v !== '' && rateOk(), online = typed && row?.fx_source === 'api' && Number(v) === Number(row.fx_rate) && c === row.currency;
    const prev = typed && AMOUNT.test(a) ? h('span', { class: 'help' }, '= ', bidi(money(Math.round(Number(a) * Number(v) * 100) / 100, 'EGP', l))) : null;
    rateLive.replaceChildren(h('span', { class: typed ? 'chip' : 'chip warn', text: tr(online ? 'online' : typed ? 'by_hand' : 'pending') }), prev);
    rateHelp.textContent = typed ? '' : tr(usd ? 'hp_usd' : 'hp_other', { c });
    rateNote.replaceChildren(...(typed ? [] : [h('div', { class: `notice ${usd ? 'info' : 'warn'}`, role: 'note' }, ico(usd ? 'info' : 'warn'), h('p', { class: 'grow', text: tr(usd ? 'np_usd' : 'np_other', { c }) }))]));
  }

  // Bank rows may leave the category on Automatic whatever their type.
  const spendKind = () => !bank && SPENDING.includes(kind.value);

  // ----- what, merchant, category, tags, note -----
  const what = h('input', { id: 'c-what', class: 'input', autocomplete: 'off', maxlength: 120, value: row?.description ?? prefill?.what ?? '', 'aria-describedby': 'c-what-h', ...(bank && { placeholder: merchantName(row.merchant_id) }) });
  const bankDesc = 'description' in bv && (bv.description ?? merchantName(row.merchant_id));
  const fWhat = field('c-what', tr(bank ? 'desc_row' : 'what'), what, { help: tr(bank ? 'desc_h' : 'what_h'),
    bankSaid: bankDesc && { value: bankDesc, name: tr('desc_n'), same: () => (what.value.trim() || null) === (bv.description ?? null), onReset: () => { what.value = bv.description ?? ''; } } });
  const merch = combobox({ label: tr('merch'), value: row?.merchant_id ?? '', placeholder: tr('no_merch'),
    options: [{ value: '', label: tr('no_merch'), labelAr: tr('no_merch') }, ...merchants.map(m => ({ value: m.id, label: merchantName(m.id), labelAr: merchantName(m.id) }))] });
  const fMerch = field('c-merch', '', merch, { help: tr('merch_h') });
  const catSlot = h('div');
  let cat;
  const fCat = field('c-cat', '', catSlot);
  // Spending kinds need a spending category; flow kinds may leave it empty (the kind's default applies) or take any category.
  function paintCat() {
    const spend = spendKind(), keep = cat ? cat.value : row?.category_override || '';
    const list = spend || bank ? pickable(userCategories(), row?.category_override) : pickable(categories, row?.category_override);
    const cur = keep && category(keep) && (list.some(c => c.id === keep) || row?.category_override === keep) ? keep : '';
    const extra = cur && !list.some(c => c.id === cur) ? [category(cur)] : [];
    cat = combobox({ label: tr(spend ? 'cat' : 'cat_opt'), value: spend ? cur || null : cur,
      placeholder: spend ? tr('choose') : tr('cat_def'),
      options: [...(spend ? [] : [{ value: '', label: tr('cat_def'), labelAr: tr('cat_def') }]), ...[...list, ...extra].map(catOpt)],
      onChange: () => cat.trigger.removeAttribute('aria-invalid') });
    cat.trigger.id = 'c-cat';
    catSlot.replaceChildren(cat);
  }
  const tagList = tagsAll.filter(g => !g.disabled || saved.has(g.id) || want.has(g.id));
  const tagStatus = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  const tagsNode = tagList.length ? h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('tags') }),
    tagToggles(tagList, want, next => { want = next; }, { label: tr('tags') }), tagStatus) : null;
  const note = h('textarea', { id: 'c-note', class: 'input', text: row?.note ?? '' });
  const fNote = field('c-note', tr('note'), note);

  paintCat(); paintCur();
  const status = h('div', {}, retry && errorBanner(tr('tag_fail')));
  // Bank mode extras: title + Edited chip, hidden notice, the locked amount/date/currency block, the merchant line with Rename.
  const kv = ([k, v]) => h('div', {}, h('span', { text: k }), v);
  const bankHead = bank && h('div', { class: 'stack' },
    h('p', {}, h('strong', { dir: 'auto', text: rowLabel(row) }), ' ', Object.keys(bv).length > 0 && chip.edited()),
    row.hidden && h('div', { class: 'notice info', role: 'note' }, ico('info'), h('p', { class: 'grow', text: tr('hidden_n') })),
    h('div', { class: 'kv' }, ...[[tr('amt_l'), bidi(money(Number(row.amount), row.currency, l))], [tr('date'), bidi(date(row.occurred_at, l, { day: 'numeric', month: 'short', year: 'numeric' }))], [tr('cur'), bidi(row.currency)]].map(kv)),
    h('p', { class: 'hint' }, ico('info'), h('span', { text: tr('bank_h') })));
  const merchLine = bank && h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('merch_all') }),
    row.merchant_id ? h('div', { class: 'row' }, h('div', { class: 'grow' }, h('strong', { dir: 'auto', text: merchantName(row.merchant_id) }), h('div', { class: 'raw', text: row.merchant_id })),
      h('button', { class: 'btn btn-secondary', type: 'button', text: tr('rename'), 'aria-label': tr('rename_x', { n: merchantName(row.merchant_id) }),
        on: { click: () => openMerchant(row.merchant_id, { count, back: () => queueMicrotask(() => open({ id })) }) } }))
      : h('span', { class: 'muted', text: tr('no_merch_line') }),
    h('span', { class: 'help', text: row.merchant_id ? (count != null ? tr('merch_count', { n: count }) : '') : tr('merch_none_h') }),
    row.merchant_id && row.description && h('span', { class: 'help', text: tr('merch_desc') }));
  const unhide = async () => {
    const { data, error } = await db.from('transactions').update({ hidden: false }).eq('id', id).select('id');
    if (error || !data?.length) { status.replaceChildren(errorBanner(tr('fail_unhide'))); return; }
    dlg().close(); toast(tr('unhidden')); dataChanged();
  };
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr(retry ? 'save_tags' : 'save') });

  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    const doTags = async rid => {
      if (await syncTags(rid, saved, want)) return true;
      dataChanged(); open({ id: rid, retry: { tags: want } }); return false;
    };
    if (retry) {
      status.replaceChildren(); save.disabled = true;
      const ok = await syncTags(id, saved, want);
      save.disabled = false;
      if (!ok) { status.replaceChildren(errorBanner(tr('tag_fail'))); return; }
      dlg().close(); toast(tr('tags_saved')); dataChanged(); return;
    }
    const c = curCode(), a = clean(amt.value);
    const checks = [[kind.trigger, fKind, !!kind.value, 'e_kind'], [acct.trigger, fAcct, bank || !!acct.value, 'e_acct'],
      ...(bank ? [] : [
        ...(curSel === 'OTHER' ? [[code, fCode, /^[A-Z]{3}$/.test(c) && c !== 'EGP', 'e_code']] : []),
        [amt, fAmt, AMOUNT.test(a) && Number(a) > 0, 'e_amount'],
        [day, fDay, /^\d{4}-\d{2}-\d{2}$/.test(day.value) && day.value <= today, 'e_date']]),
      ...(curSel !== 'EGP' ? [[rate, fRate, rateOk(), 'e_rate']] : []),
      [what, fWhat, what.value.trim().length <= 120 && (bank || what.value.trim().length > 0), 'e_what'],
      [cat.trigger, fCat, !spendKind() || !!cat.value, 'e_cat']];
    const bad = checks.filter(([inp, f, ok, k]) => (f.show(ok ? '' : tr(k), inp), !ok));
    if (bad.length) { bad[0][0].focus(); return; }

    const full = { kind: kind.value, account_id: acct.value === 'cash' ? null : acct.value, currency: c, amount: Number(a).toFixed(2),
      description: what.value.trim() || null, merchant_id: merch.value || null, category_override: cat.value || null, note: note.value.trim() || null };
    const rv = clean(rate.value), ratePart = c === 'EGP' || !rv ? { fx_rate: null, fx_source: null } : { fx_rate: Number(rv), fx_source: 'manual' };
    const dateChanged = !row || day.value !== cairoDate(row.occurred_at);
    const rateSame = row && c === row.currency && (ratePart.fx_rate ?? null) === (row.fx_rate == null ? null : Number(row.fx_rate));
    let rec;
    if (!row) {
      rec = { source: 'manual', ...full, occurred_at: cairoNoon(day.value), ...(ratePart.fx_rate != null ? ratePart : {}) };
    } else if (bank) {
      rec = bankRecord(full, row, ratePart, rateSame);
    } else {
      rec = Object.fromEntries(Object.entries(full).filter(([k, v]) => (k === 'amount' ? Number(v) !== Number(row.amount) : v !== (row[k] ?? null))));
      if (dateChanged) rec.occurred_at = cairoNoon(day.value);
      if (!rateSame) Object.assign(rec, ratePart);
    }
    status.replaceChildren(); save.disabled = true;
    let rid = id;
    if (!row || Object.keys(rec).length) {
      const { data, error } = await (row ? db.from('transactions').update(rec).eq('id', id).select('id') : db.from('transactions').insert(rec).select('id'));
      if (error || !data?.length) { if (error) console.error(error); save.disabled = false; status.replaceChildren(errorBanner(tr('fail'))); return; }
      rid = data[0].id;
    }
    dataChanged();
    if (!(await doTags(rid))) return; // the retry reopen rebuilds the form, so Save stays disabled here
    dlg().close();
    const label = tr(`k_${full.kind}`), pend = c !== 'EGP' && !rv;
    toast(row ? tr('updated') : tr(pend ? 'added_p' : 'added', { t: label, a: money(Number(full.amount), c, l) }));
  } } },
  bank && !retry && bankHead, retry ? null : note1, retry ? null : fKind.node, retry ? null : fAcct.node,
  retry || bank ? null : fCur, retry || bank ? null : fCode.node,
  retry || bank ? null : fAmt.node, retry || bank ? null : fDay.node, retry ? null : fRate.node, retry ? null : fWhat.node, retry ? null : bank ? merchLine : fMerch.node, retry ? null : fCat.node,
  tagsNode, retry ? null : fNote.node, status,
  h('div', { class: 'dlg-f' },
    bank && !retry && (row.hidden ? h('button', { class: 'btn btn-secondary', type: 'button', text: tr('unhide'), on: { click: unhide } })
      : h('button', { class: 'btn btn-secondary', type: 'button', text: tr('hide'), on: { click: () => askHide(id, row, l) } })),
    id && !retry && !bank && h('button', { class: 'btn btn-danger', type: 'button', on: { click: () => askDelete(id, row, l) } }, ico('trash'), tr('delete')),
    h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => dlg().close() }, text: tr('cancel') }), save));

  dialogShell(dlg(), tr(id ? 'edit' : 'add'), form);
  openDialog(dlg());
}

function askDelete(id, row, l) {
  const L = { title: tr('del_q'), body: tr('del_b'), yes: tr('del_yes'), cancel: tr('cancel'), fail: tr('fail_del'),
    done: tr('deleted', { t: tr(`k_${row.kind}`), a: money(Number(row.amount), row.currency, l) }) };
  confirmDelete(id, { L, back: () => open({ id }),
    detail: h('p', { class: 'muted' }, bidi(money(Number(row.amount), row.currency, l)), ` · ${row.description}`) });
}

function askHide(id, row, l) {
  const L = { title: tr('hide_q'), body: tr('hide_b'), yes: tr('hide_yes'), cancel: tr('cancel'), fail: tr('fail_hide'), done: tr('hidden_t') };
  confirmDelete(id, { L, back: () => open({ id }), yesClass: 'btn-primary', act: () => db.from('transactions').update({ hidden: true }).eq('id', id).select('id'),
    detail: h('p', { class: 'muted' }, bidi(money(Number(row.amount), row.currency, l)), ` · ${rowLabel(row)}`) });
}
