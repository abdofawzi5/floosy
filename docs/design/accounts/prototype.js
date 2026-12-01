/* Accounts prototype (task 257). Made-up data only. No network, no inline script. */
const T = {
  en: {
    over: 'Overview', tx: 'Transactions', review: 'Review', subs: 'Subscriptions', merch: 'Merchants', acc: 'Accounts', checkin: 'Check-in', settings: 'Settings', main: 'Main',
    title: 'Accounts', count: '{n} accounts', hint: 'Totals are in EGP. Charges in US dollars that have no rate yet are not counted.',
    cash: 'Cash', t_card: 'Card', t_account: 'Account', t_cash: 'Cash', ntx1: '1 transaction', ntx: '{n} transactions', last: 'Last {d}', notx: 'No transactions yet', zero: 'Nothing spent',
    open: 'Show transactions of {a}', edit: 'Edit {a}: name and tags', tagsof: 'Tags: {t}', more: 'and {n} more', notags: 'No tags',
    cashonly_b: 'Bank accounts appear after the Mac syncs your first bank messages.',
    loading: 'Loading accounts', err_t: 'Couldn’t load accounts', err_b: 'Your data is safe. Check your connection and try again.', retry: 'Try again',
    lang: 'العربية', theme_d: 'Switch to dark theme', theme_l: 'Switch to light theme', cancel: 'Cancel', close: 'Close',
    e_title: 'Edit account', e_name: 'Name', e_name_h: 'Leave empty to use the default name.', e_reset: 'Reset to default name', e_facts: 'From your bank messages. These cannot be changed.',
    f_bank: 'Bank', f_type: 'Type', f_num: 'Account number', f_none: 'Not in the messages', tags: 'Tags', tags_help: 'These tags apply to every past and future transaction of this account.',
    applies: 'Applies to {n} transactions now, and to every new one.', no_tags: 'You have no tags yet. Create them in Settings.', save: 'Save', saving: 'Saving…',
    s_fail: 'Couldn’t save. Nothing was changed. Try again.', s_ok: 'Saved {a}.', s_nochange: 'Nothing to save.',
    tx_title: 'Transactions', tx_search: 'Search merchant or note', filters: 'Filters', active: 'Active filters', rm_filter: 'Remove filter: {m}', all_months: 'All months',
    all_months_h: 'An account filter shows every month. Remove it to pick a month.', month: 'November 2026', tx_empty_t: 'No transactions for this account',
    tx_empty_b: 'They appear after the next bank message for this account.', tx_empty_cash: 'Add a cash transaction and it shows here.', back_a: 'Back to Accounts',
    d_title: 'Transaction', d_tags_h: 'Tap a tag to add or remove it.', d_inh: 'Inherited tags', d_acct: 'Account', d_cat: 'Category', d_date: 'Date',
    from_cat: 'From category {c}', from_acc: 'From account {a}', from_both: 'From category {c} and account {a}', disabled: 'disabled',
  },
  ar: {
    over: 'نظرة عامة', tx: 'المعاملات', review: 'المراجعة', subs: 'الاشتراكات', merch: 'التجار', acc: 'الحسابات', checkin: 'المراجعة اليومية', settings: 'الإعدادات', main: 'الرئيسية',
    title: 'الحسابات', count: '{n} حسابات', hint: 'الإجماليات بالجنيه المصري. المعاملات بالدولار التي لا يوجد لها سعر صرف بعد لا تُحتسب.',
    cash: 'نقدي', t_card: 'بطاقة', t_account: 'حساب', t_cash: 'نقدي', ntx1: 'معاملة واحدة', ntx: '{n} معاملات', last: 'آخر معاملة {d}', notx: 'لا توجد معاملات بعد', zero: 'لا إنفاق',
    open: 'عرض معاملات {a}', edit: 'تعديل {a}: الاسم والوسوم', tagsof: 'الوسوم: {t}', more: 'و{n} أخرى', notags: 'بلا وسوم',
    cashonly_b: 'تظهر الحسابات البنكية بعد أن يزامن الماك أول رسائل بنكية.',
    loading: 'جارٍ تحميل الحسابات', err_t: 'تعذّر تحميل الحسابات', err_b: 'بياناتك بأمان. تحقق من الاتصال وحاول مرة أخرى.', retry: 'حاول مرة أخرى',
    lang: 'English', theme_d: 'التبديل إلى الوضع الداكن', theme_l: 'التبديل إلى الوضع الفاتح', cancel: 'إلغاء', close: 'إغلاق',
    e_title: 'تعديل الحساب', e_name: 'الاسم', e_name_h: 'اتركه فارغًا لاستخدام الاسم الافتراضي.', e_reset: 'العودة إلى الاسم الافتراضي', e_facts: 'من رسائل البنك. لا يمكن تغييرها.',
    f_bank: 'البنك', f_type: 'النوع', f_num: 'رقم الحساب', f_none: 'غير موجود في الرسائل', tags: 'الوسوم', tags_help: 'تنطبق هذه الوسوم على كل معاملة سابقة ومستقبلية لهذا الحساب.',
    applies: 'تنطبق الآن على {n} معاملات، وعلى كل معاملة جديدة.', no_tags: 'ليس لديك وسوم بعد. أنشئها من الإعدادات.', save: 'حفظ', saving: 'جارٍ الحفظ…',
    s_fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', s_ok: 'تم حفظ {a}.', s_nochange: 'لا شيء للحفظ.',
    tx_title: 'المعاملات', tx_search: 'ابحث عن تاجر أو ملاحظة', filters: 'عوامل التصفية', active: 'عوامل التصفية الفعالة', rm_filter: 'إزالة التصفية: {m}', all_months: 'كل الأشهر',
    all_months_h: 'تصفية الحساب تعرض كل الأشهر. أزلها لاختيار شهر.', month: 'نوفمبر 2026', tx_empty_t: 'لا توجد معاملات لهذا الحساب',
    tx_empty_b: 'تظهر بعد وصول رسالة بنكية جديدة لهذا الحساب.', tx_empty_cash: 'أضف معاملة نقدية وستظهر هنا.', back_a: 'العودة إلى الحسابات',
    d_title: 'المعاملة', d_tags_h: 'اضغط على وسم لإضافته أو إزالته.', d_inh: 'الوسوم الموروثة', d_acct: 'الحساب', d_cat: 'التصنيف', d_date: 'التاريخ',
    from_cat: 'من تصنيف {c}', from_acc: 'من حساب {a}', from_both: 'من تصنيف {c} ومن حساب {a}', disabled: 'معطّل',
  },
};
const TAGS = [
  { id: 'personal', en: 'Personal', ar: 'شخصي', c: 'var(--pal-3)' },
  { id: 'family', en: 'Family', ar: 'عائلة', c: 'var(--pal-4)' },
  { id: 'business', en: 'Business', ar: 'عمل', c: 'var(--pal-5)' },
  { id: 'travel', en: 'Travel', ar: 'سفر', c: 'var(--pal-10)' },
  { id: 'old', en: 'Old project', ar: 'مشروع قديم', c: 'var(--pal-7)', disabled: true },
];
// id = BANK:last4, BANK:main (SMS has no card number) or cash. label = owner's name, '' = default.
const DATA = [
  { id: 'CIB:4017', bank: 'CIB', type: 'card', label: 'Salary card', n: 42, spent: 18420.75, last: '2026-11-30', tags: ['personal', 'family'] },
  { id: 'CIB:2290', bank: 'CIB', type: 'card', label: '', n: 19, spent: 6310.5, last: '2026-11-27', tags: [] },
  { id: 'HSBC:main', bank: 'HSBC', type: 'account', label: '', n: 7, spent: 2940, last: '2026-11-12', tags: ['family', 'business', 'personal', 'travel'] },
  { id: 'cash', bank: 'cash', type: 'cash', label: '', n: 23, spent: 1285.25, last: '2026-11-29', tags: [] },
  { id: 'HSBC:8815', bank: 'HSBC', type: 'card', label: 'Old travel card', n: 0, spent: 0, last: null, tags: ['travel', 'old'] },
];
const CAT = { en: 'Groceries', ar: 'البقالة' }, CAT_TAGS = ['family'];
const S = { lang: 'en', theme: 'light', w: 'm', screen: 'accounts', state: 'normal', txA: null, result: 'ok', opener: null };
const $ = id => document.getElementById(id);
const tr = (k, v = {}) => T[S.lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const isCash = a => a.id === 'cash';
const nameOf = a => a.label || (isCash(a) ? tr('cash') : a.id);
const byId = id => DATA.find(a => a.id === id);
const tagOf = id => TAGS.find(g => g.id === id);
const tagName = g => g[S.lang];
const mask = a => (/^\w+:\d{4}$/.test(a.id) ? `•••• ${a.id.split(':')[1]}` : '');
const money = n => (S.lang === 'ar' ? `${n.toLocaleString('en-US', { minimumFractionDigits: 2 })} ج.م` : `EGP ${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
const date = d => new Date(`${d}T12:00:00`).toLocaleDateString(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const ntx = n => (n === 1 ? tr('ntx1') : tr('ntx', { n }));
const list = () => (S.state === 'cashonly' ? DATA.filter(isCash) : DATA);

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
const avatar = (a, i) => { const el = h('span', { class: `av ${isCash(a) ? 'cashav' : ''}`, 'aria-hidden': 'true' }, ico(isCash(a) ? 'cash' : 'card')); if (!isCash(a)) el.style.setProperty('--c', `var(--pal-${(i % 10) + 1})`); return el; };

/* shared tagChip: hand-added = solid, inherited = dashed + arrow. `from` is the new option (see DESIGN.md section 5). */
function tagChip(g, { inherited = false, from = '' } = {}) {
  const el = h('span', { class: inherited ? 'tg inh' : 'tg', title: from || null }, ico(inherited ? 'inherit' : 'tag'), h('span', { text: tagName(g) }),
    g.disabled && h('span', { class: 'off', text: `(${tr('disabled')})` }), inherited && h('span', { class: 'sr', text: from }));
  el.style.setProperty('--c', g.c); return el;
}
function tagToggles(tags, selected, onChange, label) {
  const on = new Set(selected);
  return h('div', { class: 'chips', role: 'group', 'aria-label': label }, ...tags.map(g => {
    const b = h('button', { type: 'button', class: 'tgl', 'aria-pressed': String(on.has(g.id)), on: { click: () => { if (!on.delete(g.id)) on.add(g.id); b.setAttribute('aria-pressed', String(on.has(g.id))); onChange(new Set(on)); } } }, tagChip(g));
    return b;
  }));
}
const notice = (kind, icon, ...kids) => h('div', { class: `notice ${kind}`, role: kind === 'err' ? 'alert' : null }, ico(icon), h('div', {}, ...kids));
const field = (id, label, control, help) => h('div', { class: 'field' }, h('label', { for: id, text: label }), control, help && h('span', { class: 'help', id: `${id}-h`, text: help }));

/* ---------- shell. Accounts is the 6th tab; the mobile bar scrolls sideways when tabs do not fit (DESIGN.md section 1). ---------- */
const NAV = [['over', 'over', 'over'], ['list', 'tx', 'transactions'], ['review', 'review', 'review'], ['sub', 'subs', 'subscriptions'], ['store', 'merch', 'merchants'], ['card', 'acc', 'accounts']];
const current = route => (route === 'accounts' && S.screen === 'accounts') || (route === 'transactions' && S.screen === 'tx');
const go = (screen, a) => { S.screen = screen; S.txA = a === undefined ? S.txA : a; $('p-screen').value = screen; render(); };
const navItem = ([icon, key, route]) => h('a', { href: `#${route}`, 'aria-current': current(route) ? 'page' : null,
  on: { click: e => { e.preventDefault(); if (route === 'accounts') go('accounts'); else if (route === 'transactions') go('tx', null); } } }, ico(icon), h('span', { text: tr(key) }));
function shell(content) {
  const tools = () => h('div', { class: 'tools' }, iconBtn('globe', T[S.lang].lang, () => setLang(S.lang === 'en' ? 'ar' : 'en')),
    iconBtn(S.theme === 'dark' ? 'sun' : 'moon', tr(S.theme === 'dark' ? 'theme_l' : 'theme_d'), () => setTheme(S.theme === 'dark' ? 'light' : 'dark')));
  const brand = () => h('div', { class: 'brand', lang: S.lang, text: S.lang === 'ar' ? 'فلوسي' : 'floosy' });
  const side = h('aside', { class: 'side' }, brand(), h('nav', { class: 'nav', 'aria-label': tr('main') }, ...[...NAV, ['sparkle', 'checkin', 'checkin'], ['sliders', 'settings', 'settings']].map(navItem)), tools());
  const top = h('header', { class: 'top' }, brand(), tools());
  const tabs = h('nav', { class: 'tabs', 'aria-label': tr('main') }, ...NAV.map(navItem));
  return h('div', { class: `app ${S.w === 'd' ? 'd' : 'm'} ${S.w === 't' ? 't' : ''}` }, side, h('div', { class: 'col' }, top, h('main', { class: 'main', id: 'main', tabindex: '-1' }, ...content), tabs));
}

/* ---------- Accounts screen ---------- */
function sorted() { // spend high first, ties by name; 0 transactions last; Cash is not pinned
  const rows = list();
  return [...rows.filter(a => a.n > 0).sort((a, b) => b.spent - a.spent || nameOf(a).localeCompare(nameOf(b))), ...rows.filter(a => !a.n).sort((a, b) => nameOf(a).localeCompare(nameOf(b)))];
}
function row(a) {
  const i = DATA.indexOf(a), nm = nameOf(a), tg = a.tags.map(tagOf);
  const shown = tg.slice(0, 3), rest = tg.length - shown.length;
  const meta = a.n ? `${ntx(a.n)} · ${tr('last', { d: date(a.last) })}` : tr('notx');
  const kind = isCash(a) ? tr('t_cash') : `${a.bank} · ${tr('t_' + a.type)}`;
  const aria = [tr('open', { a: nm }), kind, mask(a), meta, a.n ? money(a.spent) : tr('zero'), tg.length ? tr('tagsof', { t: tg.map(tagName).join(', ') }) : tr('notags')].filter(Boolean).join('. ');
  const main = h('button', { class: 'main-btn', type: 'button', 'aria-label': aria, on: { click: () => go('tx', a.id) } },
    avatar(a, i), h('span', { class: 'txt' },
      h('span', { class: 'l1' }, h('span', { class: 'nm', text: nm }), h('span', { class: 'amt' }, a.n ? ltr(money(a.spent)) : h('span', { class: 'dim', text: '—' }))),
      h('span', { class: 'sub' }, kind, mask(a) && ' · ', mask(a) && ltr(mask(a))), h('span', { class: 'sub', text: meta }),
      tg.length > 0 && h('span', { class: 'tagline' }, ...shown.map(g => tagChip(g)), rest > 0 && h('span', { class: 'more', dir: 'ltr', text: `+${rest}`, title: tr('more', { n: rest }) }))),
    ico('chev', 'flip chev'));
  return h('li', { class: 'arow' }, main, iconBtn('edit', tr('edit', { a: nm }), () => editDlg(a), `ed-${i}`));
}
function accountsScreen() {
  const head = h('div', { class: 'ph' }, h('h1', { text: tr('title') }), S.state === 'normal' || S.state === 'cashonly' ? h('p', {}, tr('count', { n: list().length })) : null);
  if (S.state === 'loading') return [head, h('div', { class: 'list', role: 'status', 'aria-label': tr('loading') }, ...Array.from({ length: 4 }, () =>
    h('div', { class: 'skrow' }, h('span', { class: 'sk sk-av' }), h('span', { class: 'sk-col' }, h('span', { class: 'sk sk-a' }), h('span', { class: 'sk sk-b' })))))];
  if (S.state === 'error') return [head, h('div', { class: 'state', role: 'alert' }, ico('warn'), h('h2', { text: tr('err_t') }), h('p', { text: tr('err_b') }),
    h('button', { class: 'btn primary', type: 'button', on: { click: () => { S.state = 'normal'; $('p-state').value = 'normal'; render(); } } }, ico('retry'), tr('retry')))];
  return [head, h('p', { class: 'help hintline', text: tr('hint') }), h('ul', { class: 'list' }, ...sorted().map(row)),
    S.state === 'cashonly' && notice('info', 'info', h('p', { text: tr('cashonly_b') }))];
}

/* ---------- Transactions filtered by an account ---------- */
const mkTx = (i, a) => ({ a, d: `2026-11-${String(29 - i * 3).padStart(2, '0')}`, amt: 60 + ((i * 137) % 500) + 0.5, m: ['Nile Fresh Market', 'Cairo Coffee Co', 'Sample Ride', 'Delta Pharmacy', 'Orbit Mobile', 'Palm Hardware'][i % 6] });
function txScreen() {
  const a = S.txA && byId(S.txA);
  const items = a ? Array.from({ length: Math.min(a.n, 6) }, (_, i) => mkTx(i, a)) : DATA.filter(x => x.n).slice(0, 6).map((x, i) => mkTx(i, x));
  const chips = a && h('div', { class: 'chips', role: 'group', 'aria-label': tr('active') }, h('span', { class: 'chip' }, ico('card'), h('span', { text: nameOf(a) }),
    h('button', { class: 'x', type: 'button', 'aria-label': tr('rm_filter', { m: nameOf(a) }), on: { click: () => go('tx', null) } }, ico('x'))));
  const monthCtl = a ? h('p', { class: 'help tight' }, h('b', { text: `${tr('all_months')}. ` }), tr('all_months_h'))
    : h('button', { class: 'cb-trigger auto', type: 'button', 'aria-label': tr('month') }, h('span', { text: tr('month') }), ico('down'));
  const body = items.length ? h('div', { class: 'list' }, ...items.map((t, i) => h('button', { class: 'txrow main-btn', type: 'button', 'aria-label': `${t.m}, ${date(t.d)}, ${money(t.amt)}`, on: { click: () => detailDlg(t) } },
    avatar(t.a, DATA.indexOf(t.a)), h('span', { class: 'txt' }, h('span', { class: 'nm', text: t.m }), h('span', { class: 'sub', text: date(t.d) })), h('span', { class: 'amt' }, ltr(money(t.amt))))))
    : h('div', { class: 'state' }, ico('list'), h('h2', { text: tr('tx_empty_t') }), h('p', { text: tr(a && isCash(a) ? 'tx_empty_cash' : 'tx_empty_b') }));
  const back = a && h('button', { class: 'btn start', type: 'button', on: { click: () => go('accounts') } }, ico('chev', 'bk'), tr('back_a'));
  const sub = a && h('p', {}, ntx(a.n), ' · ', a.n ? ltr(money(a.spent)) : '—');
  return [back, h('div', { class: 'ph' }, h('h1', { text: tr('tx_title') }), sub),
    h('div', { class: 'toolbar' }, h('div', { class: 'searchbox' }, ico('search'), h('input', { class: 'input', type: 'search', 'aria-label': tr('tx_search'), placeholder: tr('tx_search') })),
      h('button', { class: 'btn', type: 'button' }, ico('filter'), tr('filters'))), chips, monthCtl, body];
}

/* ---------- dialogs ---------- */
const dlg = $('dlg');
function showDlg(title, body, opts = {}) {
  S.opener = opts.opener || document.activeElement;
  dlg.replaceChildren(h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }), iconBtn('x', tr('close'), () => dlg.close())), h('div', { class: 'dlg-b' }, ...body));
  if (!dlg.open) dlg.showModal();
  if (opts.focus) dlg.querySelector(opts.focus)?.focus();
}
dlg.addEventListener('close', () => { (S.opener && S.opener.isConnected ? S.opener : $('main'))?.focus(); });

function editDlg(a, state = {}) {
  const input = h('input', { class: 'input', id: 'nm', value: state.name ?? a.label, placeholder: isCash(a) ? tr('cash') : a.id, maxlength: 60, 'aria-describedby': 'nm-h' });
  const sel = new Set(state.tags ?? a.tags);
  const shownTags = TAGS.filter(g => !g.disabled || sel.has(g.id));
  const busy = !!state.busy;
  const save = h('button', { class: 'btn primary', type: 'button', 'aria-disabled': busy ? 'true' : null, 'aria-busy': busy ? 'true' : null, on: { click: () => {
    if (busy) return;
    const keep = { name: input.value, tags: [...sel] };
    editDlg(a, { ...keep, busy: true });
    setTimeout(() => {
      if (S.result === 'fail') { editDlg(a, { ...keep, error: true }); dlg.querySelector('.btn.primary').focus(); return; }
      a.label = keep.name.trim(); a.tags = keep.tags; dlg.close(); render(); toast(tr('s_ok', { a: nameOf(a) }));
    }, 700);
  } } }, busy ? tr('saving') : tr('save'));
  const toggles = shownTags.length ? tagToggles(shownTags, sel, next => { sel.clear(); next.forEach(x => sel.add(x)); }, tr('tags')) : h('p', { class: 'help tight', text: tr('no_tags') });
  const kind = isCash(a) ? tr('t_cash') : tr('t_' + a.type);
  showDlg(tr('e_title'), [
    field('nm', tr('e_name'), input, tr('e_name_h')),
    h('button', { class: 'btn start', type: 'button', on: { click: () => { input.value = ''; input.focus(); } } }, tr('e_reset')),
    h('div', { class: 'stack3' }, h('h3', { text: tr('tags') }), h('p', { class: 'help tight', text: tr('tags_help') }), toggles,
      h('p', { class: 'help tight', text: tr('applies', { n: a.n }) })),
    h('div', { class: 'stack3' }, h('p', { class: 'help tight', text: tr('e_facts') }), h('dl', { class: 'dl' },
      h('dt', { text: tr('f_bank') }), h('dd', { text: isCash(a) ? tr('cash') : a.bank }), h('dt', { text: tr('f_type') }), h('dd', { text: kind }),
      !isCash(a) && [h('dt', { text: tr('f_num') }), h('dd', {}, mask(a) ? ltr(mask(a)) : tr('f_none'))])),
    state.error && notice('err', 'warn', h('p', { text: tr('s_fail') })),
    h('div', { class: 'dlg-f' }, h('button', { class: 'btn', type: 'button', on: { click: () => dlg.close() } }, tr('cancel')), save),
  ], { focus: '#nm', opener: state.opener || S.opener });
}

function detailDlg(t) {
  const a = t.a, nm = nameOf(a);
  const hand = new Set(['business']);
  const fromAcc = new Set(a.tags), fromCat = new Set(CAT_TAGS);
  const inh = [...new Set([...fromAcc, ...fromCat])].filter(x => !hand.has(x));
  const reason = id => (fromAcc.has(id) && fromCat.has(id) ? tr('from_both', { c: CAT[S.lang], a: nm }) : fromAcc.has(id) ? tr('from_acc', { a: nm }) : tr('from_cat', { c: CAT[S.lang] }));
  showDlg(tr('d_title'), [
    h('div', { class: 'txhead' }, h('b', { text: t.m }), ltr(money(t.amt)), h('span', { class: 'help', text: `${tr('d_date')}: ${date(t.d)}` }),
      h('span', { class: 'help', text: `${tr('d_acct')}: ${nm}` }), h('span', { class: 'help', text: `${tr('d_cat')}: ${CAT[S.lang]}` })),
    h('div', { class: 'stack3' }, h('h3', { text: tr('tags') }), h('p', { class: 'help tight', text: tr('d_tags_h') }),
      tagToggles(TAGS.filter(g => !g.disabled), hand, () => {}, tr('tags'))),
    inh.length > 0 && h('div', { class: 'stack3' }, h('h3', { text: tr('d_inh') }),
      ...inh.map(id => h('div', { class: 'inhrow' }, tagChip(tagOf(id), { inherited: true, from: reason(id) }), h('span', { class: 'help', text: reason(id) })))),
  ]);
}

let tt;
function toast(msg, err) {
  const el = $('toast'); el.className = `toast show${err ? ' err' : ''}`; el.replaceChildren(ico(err ? 'warn' : 'check'), h('span', { text: msg }));
  clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 6000);
}
function setLang(l) { S.lang = l; $('p-lang').value = l; render(); }
function setTheme(t) { S.theme = t; $('p-theme').value = t; render(); }
function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.dataset.theme = S.theme;
  document.title = `${tr('title')} · Floosy`;
  history.replaceState(null, '', S.screen === 'tx' ? `#transactions${S.txA ? `?account=${encodeURIComponent(S.txA)}` : ''}` : '#accounts');
  $('stage').replaceChildren(shell(S.screen === 'tx' ? txScreen() : accountsScreen()));
  const bar = document.querySelector('.tabs'), cur = bar.querySelector('[aria-current="page"]'); // active tab stays visible (centered)
  if (cur) { const a = cur.getBoundingClientRect(), b = bar.getBoundingClientRect(); bar.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2); }
}
const bind = (id, fn) => $(id).addEventListener('change', e => { fn(e.target.value); render(); });
bind('p-screen', v => { S.screen = v; if (v === 'tx' && !S.txA) S.txA = DATA[0].id; });
bind('p-state', v => { S.state = v; S.screen = 'accounts'; $('p-screen').value = 'accounts'; });
bind('p-lang', v => { S.lang = v; }); bind('p-theme', v => { S.theme = v; }); bind('p-width', v => { S.w = v; }); bind('p-result', v => { S.result = v; });
// Deep links: prototype.html?lang=ar&theme=dark&w=d&state=cashonly&screen=tx&dlg=edit|detail|edit-cash|edit-error
const P = new URLSearchParams(location.search);
for (const k of ['lang', 'theme', 'w', 'state', 'screen']) if (P.get(k)) { S[k] = P.get(k); const sel = $(`p-${k}`); if (sel) sel.value = P.get(k); }
if (S.screen === 'tx') S.txA = P.get('account') || DATA[0].id;
render();
const d = P.get('dlg');
if (d === 'edit') editDlg(DATA[0]);
if (d === 'edit-cash') editDlg(byId('cash'));
if (d === 'edit-error') { S.result = 'fail'; $('p-result').value = 'fail'; editDlg(DATA[2], { error: true }); }
if (d === 'detail') detailDlg(mkTx(0, DATA[0]));
