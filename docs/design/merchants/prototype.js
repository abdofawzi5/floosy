/* Merchants prototype (task 248). Made-up data only. No network, no inline script. */
const T = {
  en: {
    over: 'Overview', tx: 'Transactions', review: 'Review', subs: 'Subscriptions', merch: 'Merchants', checkin: 'Check-in', settings: 'Settings', main: 'Main',
    title: 'Merchants', count: '{n} merchants', hint: 'Totals are in EGP. Charges in US dollars that have no rate yet are not counted.',
    search: 'Search by name or bank name', sort: 'Sort by', s_spend: 'Most spent', s_count: 'Most transactions', s_name: 'Name, A to Z', s_last: 'Last seen',
    ntx1: '1 transaction', ntx: '{n} transactions', last: 'Last {d}', notx: 'No transactions yet', bank: 'Bank name: {m}', none: 'No category', zero: 'Nothing spent',
    open: 'Show transactions of {m}', rename: 'Rename {m}', merge: 'Merge {m} with other merchants', cat: 'Category of {m}: {c}. Change', catlbl: 'Category',
    loading: 'Loading merchants', empty_t: 'No merchants yet', empty_b: 'Merchants appear after the Mac syncs your first bank messages.',
    nores_t: 'No merchant matches “{q}”', nores_b: 'Check the spelling, or search by the bank name.', clear: 'Clear search',
    err_t: 'Couldn’t load merchants', err_b: 'Your data is safe. Check your connection and try again.', retry: 'Try again',
    lang: 'العربية', theme_d: 'Switch to dark theme', theme_l: 'Switch to light theme',
    r_title: 'Rename merchant', r_name: 'Name', r_h: 'The new name applies to every transaction of this merchant.', r_reset: 'Reset to bank name', r_save: 'Save name',
    r_done: 'Renamed. Every transaction of this merchant shows the new name.', cancel: 'Cancel', close: 'Close', back: 'Back',
    m_title: 'Merge merchants', m_intro: 'Move everything from these merchants into one. The others are deleted.', m_sel: 'Merchants to merge', m_add: 'Add a merchant', m_add_ph: 'Search merchants',
    m_keep: 'Keep this merchant', m_keep_h: 'It keeps its own name, category and logo.', m_after: 'After the merge', m_kept: 'Kept', m_total: '{keep}: {n} transactions, {s}',
    m_limit: 'If the bank later sends a message under an old bank name, that merchant comes back. Merge it again then.', m_need: 'Choose at least 2 merchants to merge.',
    m_review: 'Review merge', rm: 'Remove {m}',
    c_title: 'Merge {n} merchants into {keep}?', c_cannot: 'This cannot be undone.', c_b1: '{t} move to {keep}.', c_b2: '{k} will be deleted: {names}.',
    c_b3: '{d} subscription link will be dropped, because {keep} already has one for the same price.', c_b3n: '{d} subscription links will be dropped, because {keep} already has one for the same price.',
    c_go: 'Merge and delete {k}', c_going: 'Merging…', c_fail: 'Couldn’t merge. Nothing was changed. Try again.', c_ok: 'Merged {n} merchants into {keep}. {t} moved.',
    tx_title: 'Transactions', tx_search: 'Search merchant or note', filters: 'Filters', active: 'Active filters', rm_filter: 'Remove filter: {m}', all_months: 'All months',
    all_months_h: 'A merchant filter shows every month. Remove it to pick a month.', month: 'November 2026', tx_sum: '{t} · {s}', tx_empty_t: 'No transactions for this merchant', tx_empty_b: 'Merchants with no transactions can still be renamed or merged.',
    back_m: 'Back to Merchants',
  },
  ar: {
    over: 'نظرة عامة', tx: 'المعاملات', review: 'المراجعة', subs: 'الاشتراكات', merch: 'التجار', checkin: 'المراجعة الأسبوعية', settings: 'الإعدادات', main: 'القائمة الرئيسية',
    title: 'التجار', count: '{n} تاجرًا', hint: 'الإجماليات بالجنيه المصري. المعاملات بالدولار التي لا يوجد لها سعر صرف بعد لا تُحسب.',
    search: 'ابحث بالاسم أو باسم البنك', sort: 'ترتيب حسب', s_spend: 'الأكثر إنفاقًا', s_count: 'الأكثر معاملات', s_name: 'الاسم (أ إلى ي)', s_last: 'آخر ظهور',
    ntx1: 'معاملة واحدة', ntx: '{n} معاملات', last: 'آخر ظهور {d}', notx: 'لا توجد معاملات بعد', bank: 'اسم البنك: {m}', none: 'بدون فئة', zero: 'لا إنفاق',
    open: 'عرض معاملات {m}', rename: 'إعادة تسمية {m}', merge: 'دمج {m} مع تجار آخرين', cat: 'فئة {m}: {c}. تغيير', catlbl: 'الفئة',
    loading: 'جارٍ تحميل التجار', empty_t: 'لا يوجد تجار بعد', empty_b: 'يظهر التجار بعد أن يزامن الماك أول رسائل البنك.',
    nores_t: 'لا يوجد تاجر يطابق «{q}»', nores_b: 'تحقق من الإملاء، أو ابحث باسم البنك.', clear: 'مسح البحث',
    err_t: 'تعذّر تحميل التجار', err_b: 'بياناتك بأمان. تحقق من الاتصال وحاول مرة أخرى.', retry: 'حاول مرة أخرى',
    lang: 'EN', theme_d: 'التبديل إلى المظهر الداكن', theme_l: 'التبديل إلى المظهر الفاتح',
    r_title: 'إعادة تسمية التاجر', r_name: 'الاسم', r_h: 'يسري الاسم الجديد على كل معاملات هذا التاجر.', r_reset: 'استعادة اسم البنك', r_save: 'حفظ الاسم',
    r_done: 'تمت إعادة التسمية. كل معاملات هذا التاجر تعرض الاسم الجديد.', cancel: 'إلغاء', close: 'إغلاق', back: 'رجوع',
    m_title: 'دمج التجار', m_intro: 'انقل كل شيء من هؤلاء التجار إلى تاجر واحد. يُحذف الباقون.', m_sel: 'التجار المراد دمجهم', m_add: 'إضافة تاجر', m_add_ph: 'ابحث في التجار',
    m_keep: 'احتفظ بهذا التاجر', m_keep_h: 'يحتفظ باسمه وفئته وشعاره.', m_after: 'بعد الدمج', m_kept: 'المحتفظ به', m_total: '{keep}: {n} معاملات، {s}',
    m_limit: 'إذا أرسل البنك لاحقًا رسالة باسم بنك قديم، يعود ذلك التاجر. ادمجه مرة أخرى حينها.', m_need: 'اختر تاجرين على الأقل للدمج.',
    m_review: 'مراجعة الدمج', rm: 'إزالة {m}',
    c_title: 'دمج {n} تجار في {keep}؟', c_cannot: 'لا يمكن التراجع عن هذا.', c_b1: 'تنتقل {t} إلى {keep}.', c_b2: 'سيُحذف {k}: {names}.',
    c_b3: 'سيُحذف {d} من روابط الاشتراكات، لأن {keep} لديه رابط بنفس السعر.', c_b3n: 'ستُحذف {d} من روابط الاشتراكات، لأن {keep} لديه روابط بنفس السعر.',
    c_go: 'دمج وحذف {k}', c_going: 'جارٍ الدمج…', c_fail: 'تعذّر الدمج. لم يتغير شيء. حاول مرة أخرى.', c_ok: 'تم دمج {n} تجار في {keep}. انتقلت {t}.',
    tx_title: 'المعاملات', tx_search: 'ابحث في التاجر أو الملاحظة', filters: 'المرشحات', active: 'المرشحات النشطة', rm_filter: 'إزالة المرشح: {m}', all_months: 'كل الشهور',
    all_months_h: 'مرشح التاجر يعرض كل الشهور. أزله لاختيار شهر.', month: 'نوفمبر 2026', tx_sum: '{t} · {s}', tx_empty_t: 'لا توجد معاملات لهذا التاجر', tx_empty_b: 'يمكن إعادة تسمية التجار بلا معاملات أو دمجهم.',
    back_m: 'العودة إلى التجار',
  },
};
const CATS = [
  { id: 'groc', en: 'Groceries', ar: 'بقالة', c: 'var(--pal-1)' }, { id: 'coffee', en: 'Coffee', ar: 'مقاهي', c: 'var(--pal-2)' },
  { id: 'health', en: 'Health', ar: 'صحة', c: 'var(--pal-3)' }, { id: 'trans', en: 'Transport', ar: 'مواصلات', c: 'var(--pal-4)' },
  { id: 'subs', en: 'Subscriptions', ar: 'اشتراكات', c: 'var(--pal-5)' }, { id: 'util', en: 'Utilities', ar: 'فواتير', c: 'var(--pal-6)' },
  { id: 'shop', en: 'Shopping', ar: 'تسوق', c: 'var(--pal-7)' },
];
const LOGO = c => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${c}"/><circle cx="20" cy="20" r="9" fill="none" stroke="#fff" stroke-width="4"/></svg>`)}`;
// links = subscription links with (currency, amount); two StreamBox merchants share one, so a merge drops 1.
const DATA = [
  { id: 'NILE FRESH MKT 04', name: 'Nile Fresh Market', cat: 'groc', n: 14, spent: 4820.5, last: '2026-11-28' },
  { id: 'NILE FRESH MARKET MAADI', name: '', cat: 'groc', n: 7, spent: 2410, last: '2026-11-19' },
  { id: 'NILE FRESH 11', name: '', cat: null, n: 2, spent: 310.75, last: '2026-10-02' },
  { id: 'CAIRO COFFEE CO 22', name: 'Cairo Coffee Co', cat: 'coffee', n: 18, spent: 1980, last: '2026-11-30' },
  { id: 'DELTA PHARMACY 3', name: 'Delta Pharmacy', cat: 'health', n: 5, spent: 1275.25, last: '2026-11-14' },
  { id: 'SAMPLE RIDE EG', name: 'Sample Ride', cat: 'trans', n: 23, spent: 2655, last: '2026-11-29', logo: LOGO('#2A6F8F') },
  { id: 'STREAMBOX*SUB 8841', name: 'StreamBox', cat: 'subs', n: 12, spent: 2148, last: '2026-11-22', logo: LOGO('#8A5A0B'), link: 'EGP 179' },
  { id: 'STREAMBOX 8841 CAIRO', name: '', cat: 'subs', n: 3, spent: 537, last: '2026-09-22', link: 'EGP 179' },
  { id: 'ORBIT MOBILE TOPUP', name: '', cat: 'util', n: 9, spent: 1350, last: '2026-11-05' },
  { id: 'PALM HARDWARE 7', name: '', cat: null, n: 1, spent: 640, last: '2026-08-17' },
  { id: 'OLD GYM CLUB', name: '', cat: null, n: 0, spent: 0, last: null },
];
const S = { lang: 'en', theme: 'light', w: 'm', screen: 'merchants', state: 'normal', q: '', sort: 'spend', txM: null, result: 'ok', opener: null };
const $ = id => document.getElementById(id);
const tr = (k, v = {}) => T[S.lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const nameOf = m => m.name || m.id;
const byId = id => DATA.find(m => m.id === id);
const cat = id => CATS.find(c => c.id === id);
const catName = id => (id ? cat(id)[S.lang] : tr('none'));
const money = n => (S.lang === 'ar' ? `${n.toLocaleString('en-US', { minimumFractionDigits: 2 })} ج.م` : `EGP ${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
const date = d => new Date(`${d}T12:00:00`).toLocaleDateString(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const ntx = n => (n === 1 ? tr('ntx1') : tr('ntx', { n }));
const SORTS = ['spend', 'count', 'name', 'last'];

/* ---------- tiny DOM helpers ---------- */
const NS = 'http://www.w3.org/2000/svg';
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(x => x != null && x !== false));
  return el;
}
function ico(name, cls = '') {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', `ico ${cls}`); s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(NS, 'use'); u.setAttribute('href', `#i-${name}`); s.append(u); return s;
}
const ltr = text => h('span', { dir: 'ltr', class: 'mono', text });
const iconBtn = (name, label, onClick, cls = '') => h('button', { class: `icon-btn ${cls}`, type: 'button', 'aria-label': label, title: label, on: { click: onClick } }, ico(name));
const avatar = m => h('span', { class: 'av', 'aria-hidden': 'true' }, m.logo ? h('img', { src: m.logo, alt: '' }) : nameOf(m).trim()[0].toUpperCase());
const avColor = (el, i) => (el.style.setProperty('--c', `var(--pal-${(i % 10) + 1})`), el);

/* ---------- combobox: mimics web/combobox.js (trigger, listbox, search when searchMin is met, arrows, Enter, Esc) ---------- */
let openPanel = null;
document.addEventListener('click', e => { if (openPanel && !openPanel.wrap.contains(e.target)) openPanel.close(); });
function combo({ label, options, value, onPick, search = false, chip = false, trigger, id }) {
  const wrap = h('div', { class: 'cbw' });
  const panel = h('div', { class: 'cb-panel', hidden: true });
  const list = h('ul', { role: 'listbox', 'aria-label': label });
  const q = h('input', { class: 'input', type: 'search', 'aria-label': label, placeholder: T[S.lang].m_add_ph, autocomplete: 'off' });
  const cur = options.find(o => o.v === value);
  const btn = h('button', { class: `cb-trigger ${chip ? 'chipy' : ''}`, type: 'button', id, 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': trigger ? trigger.aria : label },
    trigger ? trigger.node(cur) : [h('span', { text: cur ? cur.t : label }), ico('down')]);
  let shown = options, hi = 0;
  const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); openPanel = null; };
  const paint = () => {
    list.replaceChildren(...(shown.length ? shown.map((o, i) => h('li', { role: 'option', class: i === hi ? 'hi' : '', 'aria-selected': String(o.v === value),
      on: { click: () => { close(); onPick(o.v); }, mousemove: () => { hi = i; } } }, o.dot && h('span', { class: 'dot', 'data-c': o.dot }), h('span', { text: o.t }))) : [h('li', { class: 'none', text: '—' })]));
    for (const d of list.querySelectorAll('.dot')) d.style.setProperty('--c', d.dataset.c);
  };
  const open = () => { openPanel?.close(); shown = options; hi = Math.max(0, options.findIndex(o => o.v === value)); paint(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); openPanel = { wrap, close }; (search ? q : list).focus?.(); };
  const key = e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(shown.length - 1, hi + 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); paint(); }
    else if (e.key === 'Enter' && shown[hi]) { e.preventDefault(); close(); onPick(shown[hi].v); }
  };
  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && panel.hidden) { e.preventDefault(); open(); } else if (!panel.hidden) key(e); });
  q.addEventListener('keydown', key); list.setAttribute('tabindex', '-1'); list.addEventListener('keydown', key);
  q.addEventListener('input', () => { const s = q.value.toLowerCase(); shown = options.filter(o => o.t.toLowerCase().includes(s)); hi = 0; paint(); });
  panel.append(...(search ? [q] : []), list); wrap.append(btn, panel); return wrap;
}

/* ---------- shell ---------- */
const NAV = [['over', 'over', 'over'], ['list', 'tx', 'transactions'], ['review', 'review', 'review'], ['sub', 'subs', 'subscriptions'], ['store', 'merch', 'merchants']];
const navItem = ([icon, key, route], tag) => h('a', { href: `#${route}`, 'aria-current': (route === 'merchants' && S.screen === 'merchants') || (route === 'transactions' && S.screen === 'tx') ? 'page' : null,
  on: { click: e => { e.preventDefault(); if (route === 'merchants' || route === 'transactions') { S.screen = route === 'merchants' ? 'merchants' : 'tx'; S.txM = route === 'merchants' ? S.txM : null; $('p-screen').value = S.screen; render(); } } } },
  ico(icon), h('span', { text: tr(key) }));
function shell(content) {
  const tools = h('div', { class: 'tools' }, iconBtn('globe', T[S.lang].lang, () => setLang(S.lang === 'en' ? 'ar' : 'en')),
    iconBtn(S.theme === 'dark' ? 'sun' : 'moon', tr(S.theme === 'dark' ? 'theme_l' : 'theme_d'), () => setTheme(S.theme === 'dark' ? 'light' : 'dark')));
  const brand = h('div', { class: 'brand', lang: S.lang, text: S.lang === 'ar' ? 'فلوسي' : 'floosy' });
  const side = h('aside', { class: 'side' }, brand, h('nav', { class: 'nav', 'aria-label': tr('main') }, ...NAV.map(n => navItem(n)),
    navItem(['sparkle', 'checkin', 'checkin']), navItem(['sliders', 'settings', 'settings'])), tools);
  const top = h('header', { class: 'top' }, brand.cloneNode(true), tools.cloneNode(true));
  for (const b of top.querySelectorAll('button')) b.addEventListener('click', () => (b.getAttribute('aria-label') === T[S.lang].lang ? setLang(S.lang === 'en' ? 'ar' : 'en') : setTheme(S.theme === 'dark' ? 'light' : 'dark')));
  const tabs = h('nav', { class: 'tabs', 'aria-label': tr('main') }, ...NAV.map(n => navItem(n)));
  return h('div', { class: `app ${S.w}` }, side, h('div', { class: 'col' }, top, h('main', { class: 'main', id: 'main', tabindex: '-1' }, ...content), tabs));
}

/* ---------- Merchants screen ---------- */
function sorted() {
  const q = S.q.trim().toLowerCase();
  const rows = DATA.filter(m => !q || nameOf(m).toLowerCase().includes(q) || m.id.toLowerCase().includes(q));
  const cmp = { spend: (a, b) => b.spent - a.spent, count: (a, b) => b.n - a.n, name: (a, b) => nameOf(a).localeCompare(nameOf(b)), last: (a, b) => (b.last || '').localeCompare(a.last || '') }[S.sort];
  return [...rows.filter(m => m.n > 0).sort(cmp), ...rows.filter(m => !m.n).sort((a, b) => nameOf(a).localeCompare(nameOf(b)))]; // 0 transactions always last
}
function row(m) {
  const i = DATA.indexOf(m), nm = nameOf(m);
  const meta = m.n ? `${ntx(m.n)} · ${tr('last', { d: date(m.last) })}` : tr('notx');
  const main = h('button', { class: 'main-btn', type: 'button', 'aria-label': `${tr('open', { m: nm })}. ${meta}. ${m.n ? money(m.spent) : tr('zero')}`, on: { click: () => openTx(m.id) } },
    avColor(avatar(m), i), h('span', { class: 'txt' }, h('span', { class: 'l1' }, h('span', { class: 'nm', text: nm }), h('span', { class: 'amt' }, m.n ? ltr(money(m.spent)) : h('span', { class: 'dim', text: '—' }))),
      m.name && h('span', { class: 'sub' }, tr('bank', { m: '' }), ltr(m.id)), h('span', { class: 'sub', text: meta })), ico('chev', 'flip'));
  const opts = [{ v: null, t: tr('none') }, ...CATS.map(c => ({ v: c.id, t: c[S.lang], dot: c.c }))];
  const c = cat(m.cat);
  const catCb = combo({ label: tr('catlbl'), options: opts, value: m.cat, chip: true, id: `cat-${i}`, onPick: v => { m.cat = v; render(`cat-${i}`); toast(S.lang === 'ar' ? `تم حفظ فئة ${nm}: ${catName(v)}.` : `Category of ${nm} saved: ${catName(v)}.`); },
    trigger: { aria: tr('cat', { m: nm, c: catName(m.cat) }), node: () => [h('span', { class: 'dot', 'data-c': c ? c.c : 'var(--color-border-strong)' }), h('span', { text: catName(m.cat) }), ico('down')] } });
  for (const d of catCb.querySelectorAll('.dot')) d.style.setProperty('--c', d.dataset.c);
  return h('li', { class: 'mrow' }, main, h('div', { class: 'act' }, catCb, iconBtn('edit', tr('rename', { m: nm }), () => renameDlg(m)), iconBtn('merge', tr('merge', { m: nm }), () => mergeDlg(m))));
}
function setHash() { history.replaceState(null, '', S.screen === 'tx' ? `#transactions${S.txM ? `?merchant=${encodeURIComponent(S.txM)}` : ''}` : `#merchants?sort=${S.sort}${S.q ? `&q=${encodeURIComponent(S.q)}` : ''}`); }
function merchantsScreen() {
  const head = h('div', { class: 'ph' }, h('h1', { text: tr('title') }), h('p', { text: tr('count', { n: S.state === 'empty' ? 0 : DATA.length }) }));
  const state = S.state === 'noresult' && !S.q ? 'normal' : S.state;
  let body;
  if (state === 'loading') body = h('div', { class: 'list', role: 'status', 'aria-label': tr('loading') }, ...[0, 1, 2, 3, 4].map(() => h('div', { class: 'skrow' }, h('span', { class: 'sk sk-av' }), h('span', { class: 'sk-col' }, h('span', { class: 'sk sk-a' }), h('span', { class: 'sk sk-b' })))));
  else if (state === 'empty') body = h('div', { class: 'state' }, ico('store'), h('h2', { text: tr('empty_t') }), h('p', { text: tr('empty_b') }));
  else if (state === 'error') body = h('div', { class: 'state', role: 'alert' }, ico('warn'), h('h2', { text: tr('err_t') }), h('p', { text: tr('err_b') }), h('button', { class: 'btn primary', type: 'button', on: { click: () => { S.state = 'normal'; $('p-state').value = 'normal'; render(); } } }, ico('retry'), tr('retry')));
  else {
    const rows = sorted();
    body = rows.length ? h('ul', { class: 'list' }, ...rows.map(row))
      : h('div', { class: 'state' }, ico('search'), h('h2', { text: tr('nores_t', { q: S.q }) }), h('p', { text: tr('nores_b') }), h('button', { class: 'btn', type: 'button', on: { click: () => { S.q = ''; render(); } } }, tr('clear')));
  }
  const live = state === 'normal' || (state === 'noresult');
  const search = h('div', { class: 'searchbox' }, ico('search'), h('input', { class: 'input', type: 'search', dir: 'auto', 'aria-label': tr('search'), placeholder: tr('search'), maxlength: 100, autocomplete: 'off', value: S.q, id: 'q',
    on: { input: e => { S.q = e.target.value; setHash(); const pos = e.target.selectionStart; render('q', pos); } } }));
  const sort = combo({ label: tr('sort'), value: S.sort, id: 'sort', options: SORTS.map(k => ({ v: k, t: `${tr('sort')}: ${tr(`s_${k}`)}` })), onPick: v => { S.sort = v; render('sort'); } });
  return [head, live && h('div', { class: 'toolbar' }, search, sort), live && h('p', { class: 'help flat', text: tr('hint') }), body];
}

/* ---------- Transactions mock with the merchant filter ---------- */
function openTx(id) { S.screen = 'tx'; S.txM = id; $('p-screen').value = 'tx'; render(); }
function txScreen() {
  const m = S.txM && byId(S.txM);
  const mk = (i, who) => ({ who, d: `2026-11-${String(28 - i * 3).padStart(2, '0')}`, a: 40 + ((i * 137) % 600) + 0.5 });
  const items = m ? Array.from({ length: Math.min(m.n, 6) }, (_, i) => mk(i, m)) : DATA.filter(x => x.n).slice(0, 6).map((x, i) => mk(i, x));
  const total = m ? m.spent : null;
  const chips = m && h('div', { class: 'chips', role: 'group', 'aria-label': tr('active') }, h('span', { class: 'chip' }, ico('store'), h('span', { text: nameOf(m) }),
    h('button', { class: 'x', type: 'button', 'aria-label': tr('rm_filter', { m: nameOf(m) }), on: { click: () => { S.txM = null; render(); } } }, ico('x'))));
  const monthCtl = m ? h('p', { class: 'help flat' }, h('b', { text: `${tr('all_months')}. ` }), tr('all_months_h'))
    : h('button', { class: 'cb-trigger auto', type: 'button', 'aria-label': tr('month') }, h('span', { text: tr('month') }), ico('down'));
  const list = items.length ? h('div', { class: 'list' }, ...items.map(t => h('div', { class: 'txrow' }, avColor(avatar(t.who), DATA.indexOf(t.who)),
    h('span', { class: 'txt' }, h('span', { class: 'nm', text: nameOf(t.who) }), h('span', { class: 'sub', text: date(t.d) })), h('span', { class: 'amt' }, ltr(money(t.a))))))
    : h('div', { class: 'state' }, ico('list'), h('h2', { text: tr('tx_empty_t') }), h('p', { text: tr('tx_empty_b') }));
  const back = m && h('button', { class: 'btn start', type: 'button', on: { click: () => { S.screen = 'merchants'; $('p-screen').value = 'merchants'; render(); } } }, ico('chev', 'bk'), tr('back_m'));
  return [back, h('div', { class: 'ph' }, h('h1', { text: tr('tx_title') }), m && h('p', {}, tr('tx_sum', { t: ntx(m.n), s: '' }).replace(/ · $/, ''), ' · ', total ? ltr(money(total)) : '—')),
    h('div', { class: 'toolbar' }, h('div', { class: 'searchbox' }, ico('search'), h('input', { class: 'input', type: 'search', 'aria-label': tr('tx_search'), placeholder: tr('tx_search') })), h('button', { class: 'btn', type: 'button' }, ico('filter'), tr('filters'))),
    chips, monthCtl, list];
}

/* ---------- dialogs ---------- */
const dlg = $('dlg');
function showDlg(title, body, footer, opts = {}) {
  S.opener = document.activeElement;
  const head = h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }), iconBtn('x', tr('close'), () => dlg.close()));
  dlg.replaceChildren(head, h('div', { class: 'dlg-b' }, ...body, footer));
  if (!dlg.open) dlg.showModal();
  if (opts.focus) dlg.querySelector(opts.focus)?.focus();
}
dlg.addEventListener('close', () => { (S.opener && S.opener.isConnected ? S.opener : $('main'))?.focus(); });
const notice = (kind, icon, ...kids) => h('div', { class: `notice ${kind}`, role: kind === 'err' ? 'alert' : null }, ico(icon), h('div', {}, ...kids));
const field = (id, label, control, help) => h('div', { class: 'field' }, h('label', { for: id, text: label }), control, help && h('span', { class: 'help', id: `${id}-h`, text: help }));

function renameDlg(m) {
  const input = h('input', { class: 'input', id: 'rn', value: m.name, placeholder: m.id, maxlength: 80, 'aria-describedby': 'rn-h' });
  const f = h('div', { class: 'dlg-f' }, h('button', { class: 'btn', type: 'button', on: { click: () => dlg.close() } }, tr('cancel')),
    h('button', { class: 'btn primary', type: 'button', on: { click: () => { m.name = input.value.trim(); dlg.close(); render(); toast(tr('r_done')); } } }, tr('r_save')));
  showDlg(tr('r_title'), [field('rn', tr('r_name'), input, tr('r_h')), h('p', { class: 'help flat' }, tr('bank', { m: '' }), ltr(m.id), ' ',
    h('button', { class: 'btn gap', type: 'button', on: { click: () => { input.value = ''; input.focus(); } } }, tr('r_reset')))], f, { focus: '#rn' });
}

function mergeDlg(start) {
  const M = { sel: [start.id], keep: start.id };
  const draw = focus => {
    const sel = M.sel.map(byId), keep = byId(M.keep);
    const addable = DATA.filter(x => !M.sel.includes(x.id)).map(x => ({ v: x.id, t: nameOf(x) }));
    const chips = h('div', { class: 'chips' }, ...sel.map(x => h('span', { class: 'chip' }, h('span', { text: nameOf(x) }),
      sel.length > 1 && h('button', { class: 'x', type: 'button', 'aria-label': tr('rm', { m: nameOf(x) }), on: { click: () => { M.sel = M.sel.filter(i => i !== x.id); if (M.keep === x.id) M.keep = M.sel[0]; draw('add'); } } }, ico('x')))));
    const add = combo({ label: tr('m_add'), options: addable, value: null, search: true, id: 'add', onPick: v => { M.sel.push(v); draw('add'); } });
    const keepCb = combo({ label: tr('m_keep'), options: sel.map(x => ({ v: x.id, t: nameOf(x) })), value: M.keep, id: 'keep', onPick: v => { M.keep = v; draw('keep'); } });
    const tn = sel.reduce((a, x) => a + x.n, 0), ts = sel.reduce((a, x) => a + x.spent, 0);
    const summary = h('div', { class: 'sum', role: 'group', 'aria-label': tr('m_after') },
      ...sel.map(x => h('div', { class: 'r' }, h('span', { class: 'l' }, h('b', {}, nameOf(x), x.id === M.keep && h('span', { class: 'tag', text: tr('m_kept') })), h('span', { class: 'help', text: ntx(x.n) })), h('span', {}, ltr(money(x.spent))))),
      h('div', { class: 'r after' }, h('span', { class: 'l' }, h('span', { text: `${tr('m_after')}: ${nameOf(keep)}` }), h('span', { class: 'help', text: ntx(tn) })), h('span', {}, ltr(money(ts)))));
    const ok = sel.length >= 2;
    const f = h('div', { class: 'dlg-f' }, !ok && h('p', { class: 'reason', id: 'reason', text: tr('m_need') }), h('button', { class: 'btn', type: 'button', on: { click: () => dlg.close() } }, tr('cancel')),
      h('button', { class: 'btn primary', type: 'button', 'aria-disabled': String(!ok), 'aria-describedby': ok ? null : 'reason', on: { click: () => ok && confirmStep(M) } }, tr('m_review')));
    showDlg(tr('m_title'), [h('p', { class: 'flat', text: tr('m_intro') }), field('add', tr('m_sel'), h('div', { class: 'stack' }, chips, add)), field('keep', tr('m_keep'), keepCb, tr('m_keep_h')), summary,
      notice('info', 'info', h('p', { text: tr('m_limit') }))], f, focus ? { focus: `#${focus}` } : {});
  };
  draw();
}

function confirmStep(M) {
  const sel = M.sel.map(byId), keep = byId(M.keep), gone = sel.filter(x => x.id !== M.keep);
  const links = {}; let drop = 0;
  for (const x of sel) if (x.link) { if (links[x.link]) drop++; links[x.link] = 1; } // keeper's link wins; here duplicates are dropped
  const moved = gone.reduce((a, x) => a + x.n, 0);
  const items = [tr('c_b1', { t: ntx(moved), keep: nameOf(keep) }), tr('c_b2', { k: gone.length === 1 ? (S.lang === 'ar' ? 'تاجر واحد' : '1 merchant') : (S.lang === 'ar' ? `${gone.length} تجار` : `${gone.length} merchants`), names: gone.map(nameOf).join(S.lang === 'ar' ? '، ' : ', ') }),
    drop && tr(drop === 1 ? 'c_b3' : 'c_b3n', { d: drop, keep: nameOf(keep) }), tr('m_limit')].filter(Boolean);
  const err = h('div', { id: 'cerr' });
  const go = h('button', { class: 'btn danger', type: 'button', text: tr('c_go', { k: gone.length }) });
  go.addEventListener('click', () => {
    go.setAttribute('aria-busy', 'true'); go.setAttribute('aria-disabled', 'true'); go.textContent = tr('c_going');
    setTimeout(() => {
      if (S.result === 'fail') { go.removeAttribute('aria-busy'); go.removeAttribute('aria-disabled'); go.textContent = tr('c_go', { k: gone.length }); err.replaceChildren(notice('err', 'warn', h('p', { text: tr('c_fail') }))); go.focus(); return; }
      for (const x of gone) DATA.splice(DATA.indexOf(x), 1);
      keep.n += moved; keep.spent += gone.reduce((a, x) => a + x.spent, 0);
      keep.last = [keep, ...gone].map(x => x.last || '').sort().pop() || null;
      dlg.close(); render(); toast(tr('c_ok', { n: sel.length, keep: nameOf(keep), t: ntx(moved) }));
    }, 700);
  });
  const f = h('div', { class: 'dlg-f' }, h('button', { class: 'btn', type: 'button', on: { click: () => mergeDlg(keep) } }, tr('back')), go);
  showDlg(tr('c_title', { n: sel.length, keep: nameOf(keep) }), [notice('err', 'warn', h('p', {}, h('b', { text: tr('c_cannot') })), h('ul', {}, ...items.map(t => h('li', { text: t })))), err], f, { focus: '.dlg-f .btn' });
}

/* ---------- toast, theme, language, render ---------- */
let tt;
function toast(msg, err) {
  const el = $('toast'); el.className = `toast show${err ? ' err' : ''}`; el.replaceChildren(ico(err ? 'warn' : 'check'), h('span', { text: msg }));
  clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 6000);
}
function setLang(l) { S.lang = l; $('p-lang').value = l; render(); }
function setTheme(t) { S.theme = t; $('p-theme').value = t; render(); }
function render(focusId, caret) {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.dataset.theme = S.theme;
  document.title = `${tr('title')} · Floosy`;
  if (S.state === 'noresult' && !S.q) S.q = 'zzz';
  setHash();
  $('stage').replaceChildren(shell(S.screen === 'tx' ? txScreen() : merchantsScreen()));
  if (focusId) { const el = $(focusId); el?.focus(); if (caret != null && el?.setSelectionRange) el.setSelectionRange(caret, caret); }
}
const bind = (id, fn) => $(id).addEventListener('change', e => { fn(e.target.value); render(); });
bind('p-screen', v => { S.screen = v; if (v === 'tx' && !S.txM) S.txM = DATA[0].id; });
bind('p-state', v => { S.state = v; S.screen = 'merchants'; $('p-screen').value = 'merchants'; if (v !== 'noresult' && S.q === 'zzz') S.q = ''; });
bind('p-lang', v => { S.lang = v; }); bind('p-theme', v => { S.theme = v; }); bind('p-width', v => { S.w = v; }); bind('p-result', v => { S.result = v; });
const hp = new URLSearchParams(location.hash.split('?')[1] || '');
if (hp.get('sort') && SORTS.includes(hp.get('sort'))) S.sort = hp.get('sort');
S.q = hp.get('q') || '';
// Deep links for review, e.g. prototype.html?lang=ar&theme=dark&w=d&state=empty&dlg=merge
const P = new URLSearchParams(location.search);
for (const [k, key] of [['lang', 'lang'], ['theme', 'theme'], ['w', 'w'], ['state', 'state'], ['screen', 'screen']]) if (P.get(k)) { S[key] = P.get(k); const sel = $(`p-${k}`); if (sel) sel.value = P.get(k); }
if (S.screen === 'tx' && !S.txM) S.txM = DATA[0].id;
render();
if (P.get('dlg') === 'rename') renameDlg(DATA[0]);
if (P.get('dlg') === 'merge') mergeDlg(DATA[0]);
if (P.get('dlg') === 'confirm') confirmStep({ sel: ['STREAMBOX*SUB 8841', 'STREAMBOX 8841 CAIRO'], keep: 'STREAMBOX*SUB 8841' });
