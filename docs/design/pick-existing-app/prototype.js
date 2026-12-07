// Pick-existing-app prototype (task 434). Made-up data only. The listbox is a stand-in for the shared Combobox.
(() => {
const S = {
  en: {
    title_link: 'Link to an app', title_which: 'Which app is it?', title_add: 'Add subscription', title_edit: 'Edit subscription',
    close: 'Close', cancel: 'Cancel', save: 'Save',
    pick_lbl: 'App', pick_ph: 'Choose an app or add a new one', pick_help: 'Pick an app you already track, or add a new subscription.',
    pick_new: '+ New subscription', pick_search: 'Search apps', pick_none: 'No app matches', pick_open: 'Open', pick_close: 'Close list',
    per_month: 'month', per_year: 'year', cat: 'Category',
    link_n: 'Link {n} charges to {app}', link_1: 'Link 1 charge to {app}', use_app: 'Use {app}',
    d_note: 'Links the {n} automatic charges of {m} that have no app to {app}. Charges you linked yourself stay as they are, and {app} keeps its own merchant.',
    h_note: 'Moves these {n} charges of {m} from {cur} to {app}. {cur} keeps its other charges.',
    t_note: 'Selects {app} for this transaction only. Press Save in the transaction to keep it.',
    toast_d: 'Linked {n} charges to {app}.', toast_h: 'Linked {n} charges to {app}.', toast_t: '{app} selected. Save the transaction to keep it.',
    f_name: 'Name', f_price: 'Price', f_cur: 'Currency', f_cycle: 'Billing cycle', f_more: 'Plan, category, next renewal, website and note stay as in the add form today.',
    cyc_m: 'Monthly', cyc_y: 'Yearly', empty_note: 'You have no saved apps yet, so this goes straight to the add form.',
    excl_note: '{cur} is not offered: these charges are not {cur}.',
    chosen_new: 'New subscription form opened. Fill the fields below.', edit_note: 'Edit mode: no picker. This subscription is already the app.',
    row_note: 'Detected charge from {m}: the form is prefilled from it. No picker here; Review and the transaction dialog offer the picker.',
    ctx_D: 'Review, card D "Not linked to an app": {n} automatic charges of {m}, no app yet.',
    ctx_H: 'Review, card H "Looks like {cur}?", answered "Not this" then "It\'s a new subscription": {n} charges of {m}, currently suggested as {cur}.',
    ctx_T: 'Transaction detail of one {m} charge, no link on the merchant yet, button "Create subscription".',
    ctx_E: 'Subscriptions screen, edit an existing link.', ctx_R: 'Subscriptions screen, "Link to an app" on a detected row.',
  },
  ar: {
    title_link: 'ربط بتطبيق', title_which: 'أي تطبيق هو؟', title_add: 'إضافة اشتراك', title_edit: 'تعديل الاشتراك',
    close: 'إغلاق', cancel: 'إلغاء', save: 'حفظ',
    pick_lbl: 'التطبيق', pick_ph: 'اختر تطبيقًا أو أضف اشتراكًا جديدًا', pick_help: 'اختر تطبيقًا تتابعه بالفعل، أو أضف اشتراكًا جديدًا.',
    pick_new: '+ اشتراك جديد', pick_search: 'ابحث في التطبيقات', pick_none: 'لا يوجد تطبيق مطابق', pick_open: 'فتح', pick_close: 'إغلاق القائمة',
    per_month: 'شهر', per_year: 'سنة', cat: 'التصنيف',
    link_n: 'ربط {n} خصومات بـ {app}', link_1: 'ربط خصم واحد بـ {app}', use_app: 'استخدم {app}',
    d_note: 'يربط {n} خصومات تلقائية من {m} بلا تطبيق بـ {app}. الخصومات التي ربطتها بنفسك تبقى كما هي، ويحتفظ {app} بتاجره.',
    h_note: 'ينقل هذه الخصومات ({n}) من {m} من {cur} إلى {app}. يحتفظ {cur} ببقية خصوماته.',
    t_note: 'يختار {app} لهذه المعاملة فقط. اضغط «حفظ» في المعاملة للإبقاء عليه.',
    toast_d: 'تم ربط {n} خصومات بـ {app}.', toast_h: 'تم ربط {n} خصومات بـ {app}.', toast_t: 'تم اختيار {app}. احفظ المعاملة للإبقاء عليه.',
    f_name: 'الاسم', f_price: 'السعر', f_cur: 'العملة', f_cycle: 'دورة الفوترة', f_more: 'الخطة والتصنيف وموعد التجديد والموقع والملاحظة كما هي في نموذج الإضافة اليوم.',
    cyc_m: 'شهري', cyc_y: 'سنوي', empty_note: 'ليس لديك تطبيقات محفوظة بعد، لذلك ننتقل مباشرة إلى نموذج الإضافة.',
    excl_note: '{cur} غير معروض: هذه الخصومات ليست {cur}.',
    chosen_new: 'فُتح نموذج الاشتراك الجديد. املأ الحقول أدناه.', edit_note: 'وضع التعديل: بلا اختيار. هذا الاشتراك هو التطبيق نفسه.',
    row_note: 'خصم مكتشف من {m}: عُبّئ النموذج منه. لا اختيار هنا؛ المراجعة ونافذة المعاملة تعرضانه.',
    ctx_D: 'المراجعة، بطاقة D «غير مرتبط بتطبيق»: {n} خصومات تلقائية من {m} بلا تطبيق.',
    ctx_H: 'المراجعة، بطاقة H «هل يشبه {cur}؟»، الجواب «ليس هذا» ثم «اشتراك جديد»: {n} خصومات من {m} مقترحة حاليًا كـ {cur}.',
    ctx_T: 'تفاصيل معاملة واحدة من {m}، بلا ربط على التاجر بعد، الزر «إنشاء اشتراك».',
    ctx_E: 'شاشة الاشتراكات، تعديل ربط موجود.', ctx_R: 'شاشة الاشتراكات، «ربط بتطبيق» على صف مكتشف.',
  },
};
const APPS = [
  ['a1', 'Streamly', 'EGP', 99, 'm', 'g'], ['a2', 'Cloudbox', 'USD', 2.99, 'm', 'b'], ['a3', 'Gym Pass', 'EGP', 1200, 'y', 'o'],
  ['a4', 'Tunebox', 'EGP', 60, 'm', 'p'], ['a5', 'Readly Plus', 'EGP', 45, 'm', 'r'], ['a6', 'Cloud Drive', 'USD', 9.99, 'y', 's'],
  ['a7', 'Pixel Pro', 'EGP', 150, 'm', 'k'], ['a8', 'Learnly', 'EGP', 250, 'm', 'g'], ['a9', 'FitPlan', 'EGP', 300, 'm', 'b'],
].map(([id, name, cur, amt, cyc, col]) => ({ id, name, cur, amt, cyc, col }));
const CUR = 'Streamly', MERCH = 'Acme Digital', N = { D: 4, H: 3, T: 1 };
const st = { entry: 'D', apps: 3, choice: null, open: false, q: '', lang: 'en' };
const $ = (id) => document.getElementById(id);
const t = (k, v = {}) => S[st.lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const bidi = (s) => `⁨${s}⁩`;
const money = (a) => `<bdi dir="ltr" class="mono">${a.cur} ${a.amt.toLocaleString('en')}</bdi> / ${t(a.cyc === 'm' ? 'per_month' : 'per_year')}`;
const X = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const CH = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const av = (a, big) => `<span class="av ${a.col}${big ? ' big' : ''}" aria-hidden="true">${a.name[0]}</span>`;

function offered() {
  let l = APPS.slice(0, st.apps);
  if (st.entry === 'H') l = l.filter((a) => a.name !== CUR);
  return l;
}
const hasPicker = () => ['D', 'H', 'T'].includes(st.entry);

function formHtml() {
  return `<div class="reveal" id="newform">
    <div class="field"><label for="f-name">${t('f_name')}</label><input class="in" id="f-name" dir="auto" autocomplete="off" value="${st.entry === 'T' || st.entry === 'D' || st.entry === 'H' ? MERCH : 'Acme Digital'}"></div>
    <div class="field"><label for="f-price">${t('f_price')}</label><input class="in mono" id="f-price" dir="ltr" inputmode="decimal" value="99"></div>
    <div class="field"><span class="lbl">${t('f_cur')} / ${t('f_cycle')}</span><span class="mono" dir="ltr">EGP</span> <span>${t('cyc_m')}</span></div>
    <p class="help m0">${t('f_more')}</p></div>`;
}

function pickerHtml(list) {
  const sel = st.choice === 'new' ? t('pick_new') : st.choice ? list.find((a) => a.id === st.choice)?.name : null;
  const selApp = list.find((a) => a.id === st.choice);
  const shown = list.filter((a) => a.name.toLowerCase().includes(st.q.toLowerCase()));
  const opts = shown.map((a) => `<li class="opt" tabindex="-1" role="option" id="o-${a.id}" data-v="${a.id}" aria-selected="${st.choice === a.id}">${av(a)}<span class="t" dir="auto">${a.name}</span><span class="sub">${money(a)}</span></li>`).join('')
    + (shown.length ? '' : `<li class="none" role="presentation">${t('pick_none')}</li>`)
    // Pinned last: always shown, never filtered out by the search text.
    + `<li class="opt new" tabindex="-1" role="option" id="o-new" data-v="new" aria-selected="${st.choice === 'new'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span class="t">${t('pick_new').replace(/^\+ /, '')}</span></li>`;
  const search = list.length > 7 ? `<input class="in srch" id="srch" role="searchbox" aria-label="${t('pick_search')}" placeholder="${t('pick_search')}" value="${st.q}">` : '';
  return `<div class="field"><span class="lbl" id="pk-l">${t('pick_lbl')}</span>
    <div class="cbx"><button type="button" class="trig" id="pk" role="combobox" aria-haspopup="listbox" aria-expanded="${st.open}" aria-labelledby="pk-l pk" aria-controls="lb" aria-describedby="pk-h">
      ${selApp ? av(selApp) : st.choice === 'new' ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' : ''}
      <span class="grow ${sel ? '' : 'ph'}" dir="auto">${sel ?? t('pick_ph')}</span>${CH}</button>
      ${st.open ? `<ul class="list" id="lb" role="listbox" aria-label="${t('pick_lbl')}">${search}${opts}</ul>` : ''}</div>
    <span class="help" id="pk-h">${t('pick_help')}${st.entry === 'H' ? ' ' + t('excl_note', { cur: bidi(CUR) }) : ''}</span></div>`;
}

function render() {
  const lang = st.lang;
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dataset.theme = $('p-theme').value;
  $('stage').dataset.w = $('p-w').value;
  const e = st.entry, list = offered(), picker = hasPicker() && list.length > 0, picked = list.find((a) => a.id === st.choice);
  const n = N[e] ?? 0;
  $('ctx').textContent = t('ctx_' + e, { n, m: MERCH, cur: CUR });
  const title = e === 'E' ? 'title_edit' : e === 'H' ? 'title_which' : !hasPicker() ? 'title_link' : picker ? 'title_link' : 'title_add';
  let body = '', label = t('save'), disabled = false;
  if (!hasPicker()) {
    body = `<p class="help m0">${t(e === 'E' ? 'edit_note' : 'row_note', { m: MERCH })}</p>${formHtml()}`;
  } else if (!picker) {
    body = `<div class="notice" role="note">${t('empty_note')}${e === 'H' && st.apps > 0 ? ' ' + t('excl_note', { cur: bidi(CUR) }) : ''}</div>${formHtml()}`;
  } else {
    body = pickerHtml(list);
    if (picked) {
      const key = e === 'D' ? 'd_note' : e === 'H' ? 'h_note' : 't_note';
      body += `<div class="card">${av(picked, true)}<div><div class="n" dir="auto">${picked.name}</div><div class="small muted">${money(picked)}</div></div></div>
        <div class="notice ${e === 'T' ? '' : 'warn'}" role="note">${t(key, { n, m: bidi(MERCH), app: bidi(picked.name), cur: bidi(CUR) })}</div>`;
      label = e === 'T' ? t('use_app', { app: bidi(picked.name) }) : n === 1 ? t('link_1', { app: bidi(picked.name) }) : t('link_n', { n, app: bidi(picked.name) });
    } else if (st.choice === 'new') body += formHtml();
    else disabled = true;
  }
  $('dlg').innerHTML = `<div class="dh"><h1 id="d-title">${t(title)}</h1><button class="btn icon" type="button" aria-label="${t('close')}">${X}</button></div>
    <div class="db">${body}</div>
    <div class="df"><button class="btn" type="button">${t('cancel')}</button><button class="btn primary" type="button" id="go" ${disabled ? 'disabled' : ''}>${label}</button></div>`;
}

function toast(msg) { const x = $('toast'); x.textContent = msg; x.classList.add('on'); setTimeout(() => x.classList.remove('on'), 3500); }
function choose(v) {
  st.choice = v; st.open = false; st.q = ''; render();
  if (v === 'new') { $('f-name')?.focus(); toast(t('chosen_new')); } else $('pk')?.focus();
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('#pk, .opt, #go');
  if (!el) { if (st.open && !ev.target.closest('.cbx')) { st.open = false; render(); } return; }
  if (el.id === 'pk') { st.open = !st.open; render(); $(st.open && list0() > 7 ? 'srch' : 'pk')?.focus(); }
  else if (el.classList.contains('opt')) choose(el.dataset.v);
  else if (el.id === 'go') {
    const a = APPS.find((x) => x.id === st.choice);
    if (a) toast(t('toast_' + st.entry.toLowerCase(), { n: N[st.entry], app: bidi(a.name) }));
  }
});
const list0 = () => offered().length;
document.addEventListener('input', (ev) => { if (ev.target.id === 'srch') { st.q = ev.target.value; render(); const s = $('srch'); s.focus(); s.setSelectionRange(st.q.length, st.q.length); } });
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && st.open) { st.open = false; render(); $('pk').focus(); ev.stopPropagation(); }
  const o = ev.target.closest?.('.opt');
  if (o) {
    const all = [...document.querySelectorAll('.opt')], i = all.indexOf(o);
    if (ev.key === 'ArrowDown') { ev.preventDefault(); all[Math.min(i + 1, all.length - 1)].focus(); }
    if (ev.key === 'ArrowUp') { ev.preventDefault(); all[Math.max(i - 1, 0)].focus(); }
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(o.dataset.v); }
  }
  if (ev.target.id === 'srch' && ev.key === 'ArrowDown') { ev.preventDefault(); document.querySelector('.opt')?.focus(); }
  if (ev.target.id === 'pk' && (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); st.open = true; render(); $(list0() > 7 ? 'srch' : 'o-' + (st.choice ?? offered()[0].id))?.focus?.(); }
});
const reset = () => { st.choice = null; st.open = false; st.q = ''; st.entry = $('p-entry').value; st.apps = +$('p-apps').value; st.lang = $('p-lang').value; render(); };
['p-entry', 'p-apps', 'p-lang'].forEach((i) => $(i).addEventListener('change', reset));
['p-theme', 'p-w'].forEach((i) => $(i).addEventListener('change', render));
$('p-reset').addEventListener('click', reset);
render();
})();
