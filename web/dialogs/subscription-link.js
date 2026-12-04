// The one subscription-link dialog (link a detected charge, edit a link, or add one with no charge yet), in the shared #dlg.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money } from '../format.js';
import { dialogShell, dialogFooter, field, notice, errorBanner, segmented, avatar, listRow, stateLoading, stateEmpty, openDialog, toast, dataChanged, bidi } from '../ui.js';
import { merchantName, merchants, category, name as catName, categoryOptions } from '../data.js';
import { combobox } from '../combobox.js';
import { DOMAIN, findBrands, searchQuery } from '../brand-search.js';
import { BRANDFETCH_CLIENT_ID } from '../config.js';

const T = {
  en: { find: 'Find app', finding: 'Searching...', privacy: 'The name you typed is sent to Brandfetch only when you press Find app. Nothing is sent while you type.', e_find: 'Type the app name first, then press Find app.',
    f_many: '{n} apps found for "{q}"', f_one: '1 app found for "{q}"', f_live: '{n} apps found. Press Tab to open the list.', f_busy: 'Searching for "{q}"', f_close: 'Close the list', f_use: 'Use {name}, {domain}',
    f_picked: 'Filled the name and website from {name}. You can edit both.', f_none: 'No app found for "{q}"', f_none_b: 'Check the spelling, or type the name and website yourself.',
    f_net: 'Could not search', f_net_b: 'Check your connection. You can still type the name and website yourself.', f_rate: 'Too many searches', f_rate_b: 'Brandfetch asked us to slow down. Wait a minute, then try again, or type the website yourself.',
    f_time: 'The search took too long', f_time_b: 'Try again, or type the website yourself.', f_retry: 'Try again',
    txn_t: 'Link to a subscription',
    src_det: 'Filled from the detected subscription: price {p}, cycle detected. You can change them.', src_none: 'No subscription was detected for {m}. Name filled from the merchant; enter the price and pick the cycle.',
    link_t: 'Link to an app', edit_t: 'Edit subscription', add_t: 'Add subscription', show: 'Showing:', s_link: 'App logo from the link', s_merchant: 'Merchant logo',
    s_letter: 'First letter (no logo yet)', way: 'Logo is on its way. It appears after the next Mac sync.', n_unlinked: 'Not linked to an app yet', n_unlinked_b: 'Give it the name and plan you know it by.',
    n_wait: 'No charge seen yet', n_wait_b: 'This shows the details you entered until a bank message arrives.', n_diff: 'Price differs from plan', n_diff_b: 'The last charge was {a}. Your plan says {b}.', use: 'Use {a}',
    bank: 'Bank charge name', last: 'Last charge', name: 'Name', plan: 'Plan (optional)', price: 'Price', cur: 'Currency', cycle: 'Billing cycle', c_det: 'Use the detected cycle', c_det_x: 'Use the detected cycle ({c})',
    Weekly: 'Weekly', Monthly: 'Monthly', Quarterly: 'Quarterly', 'Half-yearly': 'Half-yearly', Yearly: 'Yearly', renew: 'Next renewal (optional)', hint_one: 'Every charge from {m} is linked to this subscription, at any price. Open a charge to mark one that is not.', warn_t: '{m} already has a subscription',
    same_w: '{app} on this bill already charges {a}. The bank bill cannot tell the two apart, so future charges at this price will not be suggested. You can still create it.',
    warn_b: 'With two, charges are no longer linked automatically. Open each charge and pick its subscription. Charges you set by hand stay as they are.',
    rm_h: 'Charges linked to it go back to Automatic. Ones you set by hand lose that link.', cat: 'Category', c_none: 'Uncategorised', cat_same: 'Same as merchant ({c})', cat_h: 'Its charges count under this category everywhere.', renew_h: 'Empty uses the date worked out from charges.',
    dom: 'App website (optional)', dom_h: 'Example: example.com. Only this website name leaves your Mac, to fetch the logo. Nothing about your spending is sent.', note: 'Note (optional)',
    save: 'Save', remove: 'Remove link', removed: 'Link removed', undo: 'Undo', restore_fail: 'Couldn’t restore the link.', saved: 'Saved',
    e_name: 'Enter a name up to 80 characters.', e_plan: 'Plan can be at most 80 characters.', e_price: 'Enter a price above 0.', e_cycle: 'Choose how often it is billed.', e_dom: 'Enter a website such as example.com, without https:// or a path.',
    e_dom_len: 'Website can be at most 253 characters.', e_note: 'Note can be at most 500 characters.', fail: 'Couldn’t save. Nothing was changed. Try again.', rm_fail: 'Couldn’t remove the link. Try again.' },
  ar: { find: 'ابحث عن التطبيق', finding: 'جارٍ البحث...', privacy: 'يُرسل الاسم الذي كتبته إلى Brandfetch فقط عند الضغط على «ابحث عن التطبيق». لا يُرسل شيء أثناء الكتابة.', e_find: 'اكتب اسم التطبيق أولًا ثم اضغط «ابحث عن التطبيق».',
    f_many: '{n} تطبيقات لـ «{q}»', f_one: 'تطبيق واحد لـ «{q}»', f_live: '{n} تطبيقات. اضغط Tab لفتح القائمة.', f_busy: 'جارٍ البحث عن «{q}»', f_close: 'إغلاق القائمة', f_use: 'استخدم {name}، {domain}',
    f_picked: 'تمت تعبئة الاسم والموقع من {name}. يمكنك تعديلهما.', f_none: 'لم يُعثر على تطبيق باسم «{q}»', f_none_b: 'راجع الإملاء، أو اكتب الاسم والموقع بنفسك.',
    f_net: 'تعذّر البحث', f_net_b: 'تحقق من الاتصال. ما زال بإمكانك كتابة الاسم والموقع بنفسك.', f_rate: 'عدد كبير من عمليات البحث', f_rate_b: 'طلبت Brandfetch التمهّل. انتظر دقيقة ثم حاول مرة أخرى، أو اكتب الموقع بنفسك.',
    f_time: 'استغرق البحث وقتًا طويلًا', f_time_b: 'حاول مرة أخرى، أو اكتب الموقع بنفسك.', f_retry: 'حاول مرة أخرى',
    txn_t: 'ربط باشتراك',
    src_det: 'عُبّئ من الاشتراك المكتشف: السعر {p}، والدورة محددة تلقائيًا. يمكنك تغييرها.', src_none: 'لم يُكتشف اشتراك لـ {m}. عُبّئ الاسم من التاجر؛ أدخل السعر واختر الدورة.',
    link_t: 'ربط بتطبيق', edit_t: 'تعديل الاشتراك', add_t: 'إضافة اشتراك', show: 'المعروض:', s_link: 'شعار التطبيق من الرابط', s_merchant: 'شعار التاجر',
    s_letter: 'الحرف الأول (لا يوجد شعار بعد)', way: 'الشعار في الطريق. يظهر بعد المزامنة التالية على الماك.', n_unlinked: 'غير مرتبط بتطبيق بعد', n_unlinked_b: 'أعطه الاسم والخطة التي تعرفه بها.',
    n_wait: 'لم تُرصد أي عملية خصم بعد', n_wait_b: 'تظهر التفاصيل التي أدخلتها إلى أن تصل رسالة من البنك.', n_diff: 'السعر يختلف عن الخطة', n_diff_b: 'آخر خصم كان {a}. خطتك تقول {b}.', use: 'استخدم {a}',
    bank: 'اسم الخصم في البنك', last: 'آخر خصم', name: 'الاسم', plan: 'الخطة (اختياري)', price: 'السعر', cur: 'العملة', cycle: 'دورة الفوترة', c_det: 'استخدم الدورة المكتشفة', c_det_x: 'استخدم الدورة المكتشفة ({c})',
    Weekly: 'أسبوعي', Monthly: 'شهري', Quarterly: 'ربع سنوي', 'Half-yearly': 'نصف سنوي', Yearly: 'سنوي', renew: 'التجديد القادم (اختياري)', hint_one: 'كل خصم من {m} مرتبط بهذا الاشتراك مهما كان السعر. افتح الخصم لتستثني ما ليس منه.', warn_t: 'لدى {m} اشتراك بالفعل',
    same_w: '{app} على هذه الفاتورة يخصم {a} بالفعل. فاتورة البنك لا تفرّق بين الاثنين، لذلك لن تُقترح الخصومات المستقبلية بهذا السعر. يمكنك الإنشاء رغم ذلك.',
    warn_b: 'مع اشتراكين لا تُربط الخصومات تلقائيًا. افتح كل خصم واختر اشتراكه. الخصومات التي ربطتها بيدك تبقى كما هي.',
    rm_h: 'الخصومات المرتبطة به ترجع إلى تلقائي. التي ربطتها بيدك تفقد هذا الربط.', cat: 'التصنيف', c_none: 'بدون تصنيف', cat_same: 'مثل التاجر ({c})', cat_h: 'تُحسب خصومات هذا الاشتراك تحت هذا التصنيف في كل مكان.', renew_h: 'إن تُرك فارغًا يُستخدم التاريخ المحسوب من الخصومات.',
    dom: 'موقع التطبيق (اختياري)', dom_h: 'مثل example.com. اسم الموقع فقط يغادر جهازك لجلب الشعار. لا يُرسل شيء عن إنفاقك.', note: 'ملاحظة (اختياري)',
    save: 'حفظ', remove: 'إزالة الرابط', removed: 'أُزيل الرابط', undo: 'تراجع', restore_fail: 'تعذّرت استعادة الرابط.', saved: 'تم الحفظ',
    e_name: 'أدخل اسمًا حتى 80 حرفًا.', e_plan: 'الخطة لا تزيد على 80 حرفًا.', e_price: 'أدخل سعرًا أكبر من 0.', e_cycle: 'اختر دورة الفوترة.', e_dom: 'أدخل موقعًا مثل example.com، بدون https:// أو مسار.',
    e_dom_len: 'الموقع لا يزيد على 253 حرفًا.', e_note: 'الملاحظة لا تزيد على 500 حرف.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', rm_fail: 'تعذّرت إزالة الرابط. حاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly'];
const len = s => [...s].length, CTRL = /[\u0000-\u001F\u007F-\u009F]/;
const dlg = () => document.getElementById('dlg');

// row: a screen row ({ link, differs, shared, merchant_id, currency, amount, orphan }) or null to add one with no charge.
// linkCount: how many links the merchant already has (D7 hint at 1, D8 notice when adding to >= 1).
// merchantLogo: the merchant's logo data (used only when the merchant is not shared by several links).
// merchantId + currency: add a link for that merchant with no detected row (name from the merchant, price and cycle empty).
// fromTxn: opened from a transaction (shows where the prefill came from). onClose(newLinkId|null, newLinkName|null): runs after the dialog closes; id only when a link was created.
export function open({ row = null, merchantLogo = null, linkCount = 0, merchantId = null, currency: curIn = null, fromTxn = false, onClose } = {}) {
  const link = row?.link ?? null, detected = !!row && !row.orphan, mid = row ? (row.merchant_id ?? row.id) : merchantId;
  const cur = link?.currency ?? row?.currency ?? curIn ?? 'EGP';
  let createdId = null, createdName = null;
  const text = (id, label, val, { help, extra, after, ...attrs } = {}) => {
    const input = h(attrs.rows ? 'textarea' : 'input', { class: attrs.rows ? 'input textarea' : 'input', id, ...(attrs.rows ? {} : { type: 'text' }), ...attrs });
    input.value = val ?? '';
    if (help) input.setAttribute('aria-describedby', `${id}-h`);
    return { input, ...field(id, label, input, { help, extra, after }) };
  };
  // Find app: only the button sends anything. `run` counts searches so a stale reply is dropped.
  const live = h('p', { class: 'sr', role: 'status', 'aria-live': 'polite' }), panel = h('div', { class: 'findpanel', hidden: true });
  let run = 0;
  const findBtn = BRANDFETCH_CLIENT_ID && h('button', { class: 'btn btn-secondary', type: 'button', 'aria-describedby': 'sl-find-h', on: { click: () => search() } }, ico('globe'), h('span', { text: tr('find') }));
  const fName = text('sl-name', tr('name'), link?.name ?? (mid ? merchantName(mid) : ''), { autocomplete: 'off', dir: 'auto',
    after: findBtn && [findBtn, h('p', { class: 'hint', id: 'sl-find-h' }, ico('info'), h('span', { text: tr('privacy') })), panel, live] });
  const fPlan = text('sl-plan', tr('plan'), link?.plan, { autocomplete: 'off', dir: 'auto' });
  const fPrice = text('sl-price', tr('price'), link?.amount ?? row?.amount ?? '', { inputmode: 'decimal', dir: 'ltr', autocomplete: 'off' });
  const fRenew = h('input', { class: 'input', id: 'sl-renew', type: 'date', value: link?.next_renewal ?? '' });
  const renew = field('sl-renew', tr('renew'), fRenew, { help: tr('renew_h') });
  const fDom = text('sl-dom', tr('dom'), link?.app_domain, { help: tr('dom_h'), dir: 'ltr', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const fNote = text('sl-note', tr('note'), link?.note, { rows: 3, dir: 'auto' });
  const merchCat = category(merchants().find(m => m.id === mid)?.category_id), merchCatName = merchCat ? catName(merchCat, lang()) : tr('c_none');
  let categoryId = link?.category_id ?? '';
  const fCat = combobox({ label: tr('cat'), chip: true, searchMin: 7, value: categoryId, onChange: v => { categoryId = v; },
    options: [{ value: '', label: tr('cat_same', { c: merchCatName }), labelAr: tr('cat_same', { c: merchCatName }) }, ...categoryOptions(categoryId || null)] });
  // Soft warning (never blocks): another link of this merchant already has this currency and price. Create mode only.
  const same = h('div', { role: 'status' });
  let peers = [];
  const samePrice = () => {
    const p = Number(String(fPrice.input.value).trim().replace(',', '.')), hit = !link && p > 0 && peers.find(l => l.currency === currency && Number(l.amount) === p);
    same.replaceChildren(...(hit ? [notice({ kind: 'warn', body: tr('same_w', { app: hit.name, a: money(p, currency, lang()) }) })] : []));
  };
  fPrice.input.addEventListener('input', () => samePrice());
  if (!link && mid) db.from('subscription_links').select('name,currency,amount').eq('merchant_id', mid).then(r => { if (!r.error) { peers = r.data; samePrice(); } });
  let currency = cur, cycle = link?.cycle ?? '';
  const curCtl = detected || link ? h('p', { class: 'raw', dir: 'ltr', text: cur })
    : segmented(['EGP', 'USD', 'EUR'].map(c => ({ value: c, label: c })), cur, v => { currency = v; samePrice(); }, { label: tr('cur') });
  // With no matching charge there is nothing to detect the cycle from, so the user must pick one.
  const cycleCtl = segmented([...(detected ? [{ value: '', label: CYCLES.includes(row.cycle) ? tr('c_det_x', { c: tr(row.cycle) }) : tr('c_det') }] : []), ...CYCLES.map(c => ({ value: c, label: tr(c) }))], cycle, v => { cycle = v; }, { label: tr('cycle') });

  // Logo preview and the line that says which level shows. The letter follows the name as it is typed.
  const level = () => link?.logo_data ? 'link' : merchantLogo && !row?.shared ? 'merchant' : 'letter';
  const preview = h('div', { class: 'dlgsrc' });
  const paint = () => preview.replaceChildren(
    avatar({ linkLogo: link?.logo_data, merchantLogo: row?.shared ? null : merchantLogo, name: fName.input.value || fName.input.placeholder }, { size: 'lg' }),
    h('p', { class: 'muted' }, tr('show'), ' ', tr(`s_${level()}`), level() === 'letter' && link?.app_domain && h('span', {}, ' ', tr('way'))));
  fName.input.addEventListener('input', paint); paint();

  const stop = (focus) => { run++; panel.hidden = true; panel.replaceChildren(); findBtn.disabled = false; findBtn.removeAttribute('aria-busy'); findBtn.lastChild.textContent = tr('find'); if (focus) findBtn.focus(); };
  const head = (title, id) => h('div', { class: 'findpanel-h' }, h('h3', { id, text: title }),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('f_close'), on: { click: () => stop(true) } }, ico('x')));
  const msg = (kind, title, body) => notice({ kind, title, body, actions: [
    h('button', { class: 'btn btn-secondary', type: 'button', text: tr('f_retry'), on: { click: () => search() } }),
    h('button', { class: 'btn btn-ghost', type: 'button', text: tr('f_close'), on: { click: () => stop(true) } })] });
  const pick = r => {
    fName.input.value = r.name; fDom.input.value = r.domain; fName.show(''); fDom.show('');
    fName.input.dispatchEvent(new Event('input')); // runs paint() and closes the list
    live.textContent = tr('f_picked', { name: r.name }); toast(tr('f_picked', { name: r.name })); fName.input.focus();
  };
  async function search() {
    const q = searchQuery(fName.input.value);
    if (!q) { fName.show(tr('e_find')); fName.input.focus(); return; }
    fName.show('');
    const me = ++run;
    findBtn.disabled = true; findBtn.setAttribute('aria-busy', 'true'); findBtn.lastChild.textContent = tr('finding');
    panel.hidden = false; panel.setAttribute('role', 'group'); panel.setAttribute('aria-labelledby', 'sl-find-t');
    live.textContent = tr('f_busy', { q });
    const body = h('div'); stateLoading(body, { rows: 3 });
    panel.replaceChildren(head(tr('f_busy', { q }), 'sl-find-t'), body);
    const res = await findBrands(fName.input.value);
    if (me !== run) return;
    findBtn.disabled = false; findBtn.removeAttribute('aria-busy'); findBtn.lastChild.textContent = tr('find');
    if (res.results) {
      const rows = res.results.slice(0, 6), title = tr(rows.length === 1 ? 'f_one' : 'f_many', { n: rows.length, q });
      panel.replaceChildren(head(title, 'sl-find-t'), h('ul', { class: 'findlist' }, ...rows.map(r => h('li', {}, listRow({
        lead: avatar({ name: r.name }), title: h('span', { dir: 'auto', text: r.name }), meta: h('span', { dir: 'ltr', text: r.domain }),
        onClick: () => pick(r), label: tr('f_use', { name: r.name, domain: r.domain }) })))));
      live.textContent = tr('f_live', { n: rows.length });
      return;
    }
    const e = res.error, [kind, tk] = e === 'rate' ? ['warn', 'f_rate'] : e === 'timeout' ? ['warn', 'f_time'] : ['err', 'f_net'];
    if (e === 'none') { const b = h('div'); stateEmpty(b, { compact: true, icon: 'globe', title: tr('f_none', { q }), body: tr('f_none_b'),
      action: h('button', { class: 'btn btn-ghost', type: 'button', text: tr('f_close'), on: { click: () => stop(true) } }) });
      panel.replaceChildren(b); live.textContent = tr('f_none', { q }) + '. ' + tr('f_none_b'); return; }
    panel.replaceChildren(msg(kind, tr(tk), tr(`${tk}_b`)));
    live.textContent = kind === 'err' ? '' : tr(tk) + '. ' + tr(`${tk}_b`);
  }
  if (findBtn) {
    fName.input.addEventListener('input', () => { if (!panel.hidden) stop(false); });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(true); } });
  }

  const note = fromTxn && !link ? notice({ kind: 'info', body: detected ? tr('src_det', { p: money(row.amount, row.currency, lang()) }) : tr('src_none', { m: merchantName(mid) }) })
    : !row ? null : row.differs
    ? notice({ kind: 'warn', title: tr('n_diff'), body: tr('n_diff_b', { a: money(row.amount, row.currency, lang()), b: money(link.amount, link.currency, lang()) }),
      actions: [h('button', { class: 'btn btn-secondary', type: 'button', text: tr('use', { a: money(row.amount, row.currency, lang()) }), on: { click: () => { fPrice.input.value = String(row.amount); fPrice.show(''); } } })] })
    : row.orphan ? notice({ kind: 'info', title: tr('n_wait'), body: tr('n_wait_b') })
    : !link && linkCount >= 1 ? notice({ kind: 'warn', title: tr('warn_t', { m: merchantName(mid) }), body: tr('warn_b') })
    : !link ? notice({ kind: 'info', title: tr('n_unlinked'), body: tr('n_unlinked_b') }) : null;

  const status = h('div');
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  const remove = link && h('button', { class: 'btn btn-ghost', type: 'button', text: tr('remove'), on: { click: async () => {
    const { id, ...rec } = link; delete rec.logo_data; delete rec.logo_checked_at; delete rec.updated_at;
    const { error } = await db.from('subscription_links').delete().eq('id', id);
    if (error) return status.replaceChildren(errorBanner(error.message || tr('rm_fail')));
    dlg().close(); dataChanged();
    toast(tr('removed'), { action: { label: tr('undo'), onClick: async () => {
      const r = await db.from('subscription_links').insert(rec);
      if (r.error) toast(tr('restore_fail')); else dataChanged();
    } } });
  } } });

  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    for (const f of [fName, fPlan, fPrice, fDom, fNote]) f.show('');
    status.replaceChildren();
    const name = fName.input.value.trim(), plan = fPlan.input.value.trim(), price = Number(fPrice.input.value.trim().replace(',', '.'));
    const dom = fDom.input.value.trim().toLowerCase(), memo = fNote.input.value.trim();
    const bad = !name || len(name) > 80 || CTRL.test(name) ? [fName, 'e_name']
      : len(plan) > 80 || CTRL.test(plan) ? [fPlan, 'e_plan']
      : !(price > 0) || price >= 1e12 ? [fPrice, 'e_price']
      : dom.length > 253 ? [fDom, 'e_dom_len'] : dom && !DOMAIN.test(dom) ? [fDom, 'e_dom']
      : len(memo) > 500 ? [fNote, 'e_note'] : null;
    if (!bad && !detected && !cycle) { status.replaceChildren(errorBanner(tr('e_cycle'))); return; }
    if (bad) return (bad[0].show(tr(bad[1])), bad[0].input.focus());
    const rec = { name, plan: plan || null, amount: Math.round(price * 100) / 100, cycle: cycle || null, category_id: categoryId || null, next_renewal: fRenew.value || null, app_domain: dom || null, note: memo || null };
    save.disabled = true;
    const q = db.from('subscription_links');
    const { data, error } = link ? await q.update(rec).eq('id', link.id) : await q.insert({ ...rec, currency, merchant_id: mid }).select('id').single();
    save.disabled = false;
    if (error) return status.replaceChildren(errorBanner(error.message || tr('fail')));
    createdId = data?.id ?? null; createdName = name;
    dlg().close(); toast(tr('saved')); dataChanged();
  } } },
  preview, note, same,
  link && linkCount === 1 && mid && h('p', { class: 'hint' }, ico('info'), h('span', { text: tr('hint_one', { m: merchantName(mid) }) })),
  detected && h('p', { class: 'raw' }, tr('bank'), ': ', bidi(mid), ' · ', tr('last'), ': ', bidi(money(row.amount, row.currency, lang()))),
  fName.node, fPlan.node,
  h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('cat') }), fCat, h('span', { class: 'help', text: tr('cat_h') })), fPrice.node, h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('cur') }), curCtl),
  h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('cycle') }), cycleCtl), renew.node, fDom.node, fNote.node, link && h('p', { class: 'hint' }, ico('info'), h('span', { text: tr('rm_h') })), status,
  dialogFooter(dlg(), { primary: save, lead: remove }));
  dialogShell(dlg(), tr(link ? 'edit_t' : fromTxn ? 'txn_t' : detected ? 'link_t' : 'add_t'), form);
  openDialog(dlg());
  if (onClose) dlg().addEventListener('close', () => onClose(createdId, createdName), { once: true }); // after openDialog's own focus-restore listener
}
