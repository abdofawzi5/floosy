// Add, edit and delete a manual transaction of any kind in the shared #dlg. open({ id }) edits; no id adds (cash expense by default).
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, cairoToday, cairoNoon } from '../format.js';
import { bidi, openDialog, toast, dataChanged, segmented, tagToggles } from '../ui.js';
import { combobox } from '../combobox.js';
import { confirmDelete } from './confirm-delete.js';
import { load, pickable, userCategories, merchantName, category } from '../data.js';

const T = {
  en: { add: 'Add transaction', edit: 'Edit transaction', kind: 'Type', acct: 'Account', cash: 'Cash', cur: 'Currency', other: 'Other', code: 'Currency code (3 letters)',
    amount: 'Amount ({c})', date: 'Date', rate: 'EGP per 1 {c}', what: 'Where or what', what_h: 'For example, Corner shop or Taxi.',
    merch: 'Merchant (optional)', no_merch: 'No merchant', merch_h: 'Pick a saved merchant to use its name as the title. New merchants are not created here.',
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
    choose: 'Choose…', save: 'Save', save_tags: 'Save tags', cancel: 'Cancel', close: 'Close', delete: 'Delete',
    added: 'Added. {t} {a}.', added_p: 'Added. {t} {a}. Waiting for a rate.', updated: 'Updated.', tags_saved: 'Tags saved.',
    del_q: 'Delete this transaction?', del_b: 'It will no longer count in your totals. This can’t be undone.', del_yes: 'Delete transaction', deleted: 'Deleted. {t} {a}.',
    fail: 'Couldn’t save. Nothing was changed. Try again.', fail_del: 'Couldn’t delete. Nothing was changed. Try again.', gone: 'This transaction can’t be changed any more.',
    tag_fail: 'Saved, but the tags were not saved. The transaction is in your list. Try the tags again.' },
  ar: { add: 'إضافة معاملة', edit: 'تعديل معاملة', kind: 'النوع', acct: 'الحساب', cash: 'نقدي', cur: 'العملة', other: 'أخرى', code: 'رمز العملة (3 أحرف)',
    amount: 'المبلغ ({c})', date: 'التاريخ', rate: 'جنيه لكل 1 {c}', what: 'أين أو ماذا', what_h: 'مثلًا: بقالة الحي أو تاكسي.',
    merch: 'التاجر (اختياري)', no_merch: 'بدون تاجر', merch_h: 'اختر تاجرًا محفوظًا ليصبح اسمه العنوان. لا تُنشأ تجار جدد هنا.',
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
    choose: 'اختر…', save: 'حفظ', save_tags: 'حفظ الوسوم', cancel: 'إلغاء', close: 'إغلاق', delete: 'حذف',
    added: 'تمت الإضافة. {t} {a}.', added_p: 'تمت الإضافة. {t} {a}. بانتظار السعر.', updated: 'تم التحديث.', tags_saved: 'تم حفظ الوسوم.',
    del_q: 'حذف هذه المعاملة؟', del_b: 'لن تُحسب بعد الآن ضمن إجمالياتك. لا يمكن التراجع عن ذلك.', del_yes: 'حذف المعاملة', deleted: 'تم الحذف. {t} {a}.',
    fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', fail_del: 'تعذّر الحذف. لم يتغير شيء. حاول مرة أخرى.', gone: 'لم يعد بالإمكان تعديل هذه المعاملة.',
    tag_fail: 'تم الحفظ، لكن لم تُحفظ الوسوم. المعاملة موجودة في قائمتك. جرّب حفظ الوسوم مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const dlg = () => document.getElementById('dlg');
const cairoDate = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
const AMOUNT = /^\d+(\.\d{1,2})?$/, RATE = /^\d+(\.\d{1,8})?$/;
const KINDS = ['charge', 'refund', 'cash_expense', 'salary', 'xfer_in', 'xfer_out', 'atm', 'card_payment'];
const SPENDING = ['charge', 'refund', 'cash_expense'];
const clean = s => s.replace(/,/g, '').trim();
const catOpt = c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex });

function shell(title, ...body) {
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, ...body));
}

function field(id, label, control, { help, extra } = {}) {
  const err = h('span', { class: 'err', id: `${id}-e`, hidden: true }, ico('warn'), h('span'));
  return { err, node: h('div', { class: 'field' }, label && h('label', { for: id, text: label }), control, extra, help && h('span', { class: 'help', id: `${id}-h`, text: help }), err) };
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
    .select('id, source, occurred_at, amount, description, category_override, note, kind, currency, account_id, merchant_id, fx_rate, fx_source').eq('id', id).maybeSingle();
  if (error || !data || data.source !== 'manual') throw new Error(error?.message || tr('gone'));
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
    shell(tr(id ? 'edit' : 'add'), banner(tr('fail')));
    openDialog(dlg());
    return;
  }
  const { accounts, categories, merchants } = await load();
  const l = lang(), today = cairoToday();
  const saved = new Set(row?.tag_ids ?? []);
  let want = new Set(retry?.tags ?? saved);

  // ----- type and account (paired) -----
  const note1 = h('div', { class: 'help', role: 'status', 'aria-live': 'polite' });
  const kindHelp = h('span', { class: 'help' });
  const kind = combobox({ label: tr('kind'), placeholder: tr('choose'), value: row?.kind ?? 'cash_expense',
    options: KINDS.map(k => ({ value: k, label: tr(`k_${k}`), labelAr: tr(`k_${k}`) })),
    onChange: k => {
      kind.trigger.removeAttribute('aria-invalid'); paintKind(); paintCat();
      if (k === 'cash_expense' && acct.value !== 'cash') { acct.value = 'cash'; note1.textContent = tr('p_cash'); }
      else if (k !== 'cash_expense' && acct.value === 'cash') { acct.value = null; note1.textContent = tr('p_clear'); }
      else note1.textContent = '';
    } });
  kind.trigger.id = 'c-kind';
  const acct = combobox({ label: tr('acct'), placeholder: tr('choose'),
    value: row ? (row.account_id ?? 'cash') : 'cash',
    options: [...accounts.map(a => ({ value: a.id, label: a.label || a.id, labelAr: a.label || a.id })), { value: 'cash', label: tr('cash'), labelAr: tr('cash') }],
    onChange: a => {
      acct.trigger.removeAttribute('aria-invalid');
      if (a === 'cash' && kind.value !== 'cash_expense') { kind.value = 'cash_expense'; note1.textContent = tr('p_kind'); paintKind(); paintCat(); }
      else if (a !== 'cash' && kind.value === 'cash_expense') { kind.value = 'charge'; note1.textContent = tr('p_exp'); paintKind(); paintCat(); }
      else note1.textContent = '';
    } });
  acct.trigger.id = 'c-acct';
  const paintKind = () => { kindHelp.textContent = tr(`h_${kind.value}`); };
  paintKind();
  const fKind = field('c-kind', '', kind, { extra: kindHelp }), fAcct = field('c-acct', '', acct);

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
  const fRate = field('c-rate', '', rate, { extra: rateLive }); fRate.node.prepend(rateLabel); fRate.node.append(rateHelp, rateNote);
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

  // ----- what, merchant, category, tags, note -----
  const what = h('input', { id: 'c-what', class: 'input', autocomplete: 'off', maxlength: 120, value: row?.description ?? prefill?.what ?? '', 'aria-describedby': 'c-what-h' });
  const fWhat = field('c-what', tr('what'), what, { help: tr('what_h') });
  const merch = combobox({ label: tr('merch'), value: row?.merchant_id ?? '', placeholder: tr('no_merch'),
    options: [{ value: '', label: tr('no_merch'), labelAr: tr('no_merch') }, ...merchants.map(m => ({ value: m.id, label: merchantName(m.id), labelAr: merchantName(m.id) }))] });
  const fMerch = field('c-merch', '', merch, { help: tr('merch_h') });
  const catSlot = h('div');
  let cat;
  const fCat = field('c-cat', '', catSlot);
  // Spending kinds need a spending category; flow kinds may leave it empty (the kind's default applies) or take any category.
  function paintCat() {
    const spend = SPENDING.includes(kind.value), keep = cat ? cat.value : row?.category_override || '';
    const list = spend ? pickable(userCategories(), row?.category_override) : pickable(categories, row?.category_override);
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
  const status = h('div', {}, retry && banner(tr('tag_fail')));
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr(retry ? 'save_tags' : 'save') });
  const spendKind = () => SPENDING.includes(kind.value);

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
      if (!ok) { status.replaceChildren(banner(tr('tag_fail'))); return; }
      dlg().close(); toast(tr('tags_saved')); dataChanged(); return;
    }
    const c = curCode(), a = clean(amt.value);
    const checks = [[kind.trigger, fKind.err, !!kind.value, 'e_kind'], [acct.trigger, fAcct.err, !!acct.value, 'e_acct'],
      ...(curSel === 'OTHER' ? [[code, fCode.err, /^[A-Z]{3}$/.test(c) && c !== 'EGP', 'e_code']] : []),
      [amt, fAmt.err, AMOUNT.test(a) && Number(a) > 0, 'e_amount'],
      [day, fDay.err, /^\d{4}-\d{2}-\d{2}$/.test(day.value) && day.value <= today, 'e_date'],
      ...(curSel !== 'EGP' ? [[rate, fRate.err, rateOk(), 'e_rate']] : []),
      [what, fWhat.err, what.value.trim().length > 0 && what.value.trim().length <= 120, 'e_what'],
      [cat.trigger, fCat.err, !spendKind() || !!cat.value, 'e_cat']];
    const bad = checks.filter(([inp, err, ok, k]) => (setErr(inp, err, ok ? '' : tr(k)), !ok));
    if (bad.length) { bad[0][0].focus(); return; }

    const full = { kind: kind.value, account_id: acct.value === 'cash' ? null : acct.value, currency: c, amount: Number(a).toFixed(2),
      description: what.value.trim(), merchant_id: merch.value || null, category_override: cat.value || null, note: note.value.trim() || null };
    const rv = clean(rate.value), ratePart = c === 'EGP' || !rv ? { fx_rate: null, fx_source: null } : { fx_rate: Number(rv), fx_source: 'manual' };
    const dateChanged = !row || day.value !== cairoDate(row.occurred_at);
    let rec;
    if (!row) {
      rec = { source: 'manual', ...full, occurred_at: cairoNoon(day.value), ...(ratePart.fx_rate != null ? ratePart : {}) };
    } else {
      rec = Object.fromEntries(Object.entries(full).filter(([k, v]) => (k === 'amount' ? Number(v) !== Number(row.amount) : v !== (row[k] ?? null))));
      if (dateChanged) rec.occurred_at = cairoNoon(day.value);
      const rateSame = c === row.currency && (ratePart.fx_rate ?? null) === (row.fx_rate == null ? null : Number(row.fx_rate));
      if (!rateSame) Object.assign(rec, ratePart);
    }
    status.replaceChildren(); save.disabled = true;
    let rid = id;
    if (!row || Object.keys(rec).length) {
      const { data, error } = await (row ? db.from('transactions').update(rec).eq('id', id).select('id') : db.from('transactions').insert(rec).select('id'));
      if (error || !data?.length) { if (error) console.error(error); save.disabled = false; status.replaceChildren(banner(tr('fail'))); return; }
      rid = data[0].id;
    }
    dataChanged();
    if (!(await doTags(rid))) return; // the retry reopen rebuilds the form, so Save stays disabled here
    dlg().close();
    const label = tr(`k_${full.kind}`), pend = c !== 'EGP' && !rv;
    toast(row ? tr('updated') : tr(pend ? 'added_p' : 'added', { t: label, a: money(Number(full.amount), c, l) }));
  } } },
  retry ? null : note1, retry ? null : fKind.node, retry ? null : fAcct.node,
  retry ? null : fCur, retry ? null : fCode.node,
  retry ? null : fAmt.node, retry ? null : fDay.node, retry ? null : fRate.node, retry ? null : fWhat.node, retry ? null : fMerch.node, retry ? null : fCat.node,
  tagsNode, retry ? null : fNote.node, status,
  h('div', { class: 'dlg-f' },
    id && !retry && h('button', { class: 'btn btn-danger', type: 'button', on: { click: () => askDelete(id, row, l) } }, ico('trash'), tr('delete')),
    h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => dlg().close() }, text: tr('cancel') }), save));

  shell(tr(id ? 'edit' : 'add'), form);
  openDialog(dlg());
}

function askDelete(id, row, l) {
  const L = { title: tr('del_q'), body: tr('del_b'), yes: tr('del_yes'), cancel: tr('cancel'), close: tr('close'), fail: tr('fail_del'),
    done: tr('deleted', { t: tr(`k_${row.kind}`), a: money(Number(row.amount), row.currency, l) }) };
  confirmDelete(id, { L, back: () => open({ id }),
    detail: h('p', { class: 'muted' }, bidi(money(Number(row.amount), row.currency, l)), ` · ${row.description}`) });
}
