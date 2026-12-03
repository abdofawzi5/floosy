'use strict';
// Made-up data only. The Subscription control is a native select standing in for the shared combobox (the real build uses combobox()).
const T = {
  en: { h1: 'Transactions', lead: 'Press "Open transaction".', open: 'Open transaction', t: 'Transaction', close: 'Close', amount: 'Amount', merchant: 'Merchant',
    sub: 'Subscription', auto: 'Automatic ({v})', none: 'None', not: 'Not a subscription', help: 'Automatic links a charge to the only subscription of its merchant.',
    cta: 'Create subscription for {m}', ctaH: 'Opens a form with the merchant and amount filled in.',
    lt: 'Link to a subscription', name: 'Name', price: 'Price', cycle: 'Billing cycle', c_det: 'Detected', cur: 'Currency', Monthly: 'Monthly', Yearly: 'Yearly', Weekly: 'Weekly',
    src_det: 'Filled from the detected subscription: price {p}, cycle detected. You can change them.', src_none: 'No subscription was detected for {m}. Name filled from the merchant; enter the price and pick the cycle.',
    save: 'Save', cancel: 'Cancel', e_cycle: 'Choose a billing cycle.', e_price: 'Enter a price above 0.', saved: 'Subscription {n} created and selected.',
    tx: 'Transaction saved with the link only when you press Save here.', note: 'Note' },
  ar: { h1: 'المعاملات', lead: 'اضغط «فتح المعاملة».', open: 'فتح المعاملة', t: 'معاملة', close: 'إغلاق', amount: 'المبلغ', merchant: 'التاجر',
    sub: 'الاشتراك', auto: 'تلقائي ({v})', none: 'لا شيء', not: 'ليست اشتراكًا', help: 'التلقائي يربط الدفعة بالاشتراك الوحيد لتاجرها.',
    cta: 'إنشاء اشتراك لـ {m}', ctaH: 'يفتح نموذجًا بالتاجر والمبلغ معبّأين.',
    lt: 'ربط باشتراك', name: 'الاسم', price: 'السعر', cycle: 'دورة الفوترة', c_det: 'محددة تلقائيًا', cur: 'العملة', Monthly: 'شهري', Yearly: 'سنوي', Weekly: 'أسبوعي',
    src_det: 'عُبّئ من الاشتراك المكتشف: السعر {p}، والدورة محددة تلقائيًا. يمكنك تغييرها.', src_none: 'لم يُكتشف اشتراك لـ {m}. عُبّئ الاسم من التاجر؛ أدخل السعر واختر الدورة.',
    save: 'حفظ', cancel: 'إلغاء', e_cycle: 'اختر دورة الفوترة.', e_price: 'أدخل سعرًا أكبر من 0.', saved: 'أُنشئ الاشتراك {n} وتم اختياره.',
    tx: '', note: 'ملاحظة' },
};
const CASES = {
  det: { m: 'Streamy', links: 0, kind: 'charge', det: { price: '129.00', cycle: 'Monthly' } },
  none: { m: 'Cairo Gym', links: 0, kind: 'charge', det: null },
  one: { m: 'Streamy', links: 1, kind: 'charge', det: { price: '129.00', cycle: 'Monthly' } },
  long: { m: 'Al Nahda Premium Fitness and Wellness Club International Branch 14', links: 0, kind: 'charge', det: null },
  manual: { m: 'Streamy', links: 0, kind: 'charge', manual: true },
  fee: { m: 'Bank', links: 0, kind: 'fee' },
};
const $ = id => document.getElementById(id), dlg = $('dlg');
let lang = 'en', links = [], picked = '';
const tr = (k, v = {}) => T[lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const cs = () => CASES[$('p-case').value];
const el = (tag, a = {}, ...kids) => { const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) k === 'on' ? Object.entries(v).forEach(([n, f]) => e.addEventListener(n, f)) : k === 'text' ? (e.textContent = v) : v === false || v == null || e.setAttribute(k, v);
  e.append(...kids.filter(Boolean)); return e; };
const ico = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ico'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
const PLUS = 'M12 5v14M5 12h14', X = 'M18 6 6 18M6 6l12 12';
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 4000); };
const shell = (title, body, foot) => { dlg.replaceChildren(
  el('div', { class: 'dlg-h' }, el('h2', { id: 'dlg-t', text: title }), el('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg.close() } }, ico(X))),
  el('div', { class: 'dlg-b' }, ...body), el('div', { class: 'dlg-f' }, ...foot)); dlg.setAttribute('aria-labelledby', 'dlg-t'); if (!dlg.open) dlg.showModal(); };
const note = t => { $('p-note').textContent = t; };

function openTx(focusCta) {
  const c = cs(), showSub = !c.manual && ['charge', 'refund', 'declined'].includes(c.kind);
  const body = [el('p', { class: 'raw', text: `${tr('merchant')}: ${c.m}` }), el('p', { class: 'raw', dir: 'ltr', text: `${tr('amount')}: 129.00 EGP` })];
  if (showSub) {
    const only = links.length === 1 ? links[0] : null;
    const sel = el('select', { class: 'input', id: 'd-sub', 'aria-describedby': 'd-sub-h' },
      el('option', { value: '', text: tr('auto', { v: only || tr('none') }) }), el('option', { value: '-', text: tr('not') }), ...links.map(n => el('option', { value: n, text: n })));
    sel.value = picked;
    const cta = (c.links + links.length === 0) && el('button', { class: 'btn btn-ghost cta', type: 'button', id: 'd-cta', 'aria-describedby': 'd-cta-h', on: { click: openLink } }, ico(PLUS), el('span', { text: tr('cta', { m: c.m }) }));
    body.push(el('div', { class: 'field' }, el('label', { for: 'd-sub', text: tr('sub') }), sel, el('p', { class: 'help', id: 'd-sub-h', text: tr('help') }), cta,
      cta && el('p', { class: 'help', id: 'd-cta-h', text: tr('ctaH') })));
  }
  shell(`${tr('t')} · ${c.m}`, body, [el('button', { class: 'btn btn-secondary', type: 'button', text: tr('close'), on: { click: () => dlg.close() } }), el('button', { class: 'btn btn-primary', type: 'button', text: tr('save'), on: { click: () => dlg.close() } })]);
  if (focusCta) (document.getElementById(links.length ? 'd-sub' : 'd-cta') || $('d-sub'))?.focus();
  note(showSub ? (c.links + links.length ? 'Shortcut hidden: the merchant already has a link (state: hidden).' : 'Shortcut visible: merchant has 0 links (state: visible).') : 'No Subscription field, so no shortcut (state: hidden).');
}

function openLink() {
  const c = cs(); let cycle = c.det?.cycle ?? '';
  const name = el('input', { class: 'input', id: 'sl-name', type: 'text', dir: 'auto', value: c.m.slice(0, 80), autocomplete: 'off' });
  const price = el('input', { class: 'input', id: 'sl-price', type: 'text', inputmode: 'decimal', dir: 'ltr', value: c.det?.price ?? '' });
  const err = el('p', { class: 'err', role: 'alert' });
  const seg = el('div', { class: 'seg', role: 'group', 'aria-label': tr('cycle') });
  const paint = () => seg.replaceChildren(...[...(c.det ? [['', tr('c_det')]] : []), ...['Weekly', 'Monthly', 'Yearly'].map(x => [x, tr(x)])].map(([v, l]) =>
    el('button', { type: 'button', 'aria-pressed': String(cycle === v), text: l, on: { click: () => { cycle = v; paint(); } } })));
  paint();
  const save = () => {
    if (!c.det && !cycle) { err.textContent = tr('e_cycle'); seg.querySelector('button').focus(); return; }
    if (!(Number(price.value) > 0)) { err.textContent = tr('e_price'); price.focus(); return; }
    links.push(name.value); picked = name.value; toast(tr('saved', { n: name.value })); openTx(true);
    note('After Save: the transaction dialog reopens with the new link selected in Subscription, focus on that dropdown, and a toast. The shortcut is gone (the merchant now has 1 link).');
  };
  shell(tr('lt'), [
    el('p', { class: 'dlgsrc', text: c.det ? tr('src_det', { p: c.det.price + ' EGP' }) : tr('src_none', { m: c.m }) }),
    el('div', { class: 'field' }, el('label', { for: 'sl-name', text: tr('name') }), name),
    el('div', { class: 'field' }, el('label', { for: 'sl-price', text: tr('price') }), price),
    el('div', { class: 'field' }, el('span', { class: 'lbl', text: tr('cycle') }), seg), err],
    [el('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => openTx(true) } }), el('button', { class: 'btn btn-primary', type: 'button', text: tr('save'), on: { click: save } })]);
  name.focus();
  note(c.det ? 'Link dialog prefilled from the detected subscription (price, cycle). Cancel returns to the transaction dialog.' : 'Link dialog with name only (no detected subscription): price and cycle are empty and required.');
}

function paintPage() { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('h1').textContent = tr('h1'); $('lead').textContent = tr('lead'); $('p-open').textContent = tr('open'); }
const reset = () => { links = cs().links ? ['Streamy Premium'] : []; picked = ''; };
$('p-open').addEventListener('click', () => { reset(); openTx(false); });
$('p-case').addEventListener('change', () => { reset(); dlg.open && dlg.close(); openTx(false); });
$('p-lang').addEventListener('change', e => { lang = e.target.value; paintPage(); if (dlg.open) openTx(false); });
$('p-theme').addEventListener('change', e => { document.documentElement.dataset.theme = e.target.value; });
paintPage(); reset(); openTx(false);
