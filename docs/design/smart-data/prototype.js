// Smart-data prototype (task 224). Made-up data only. No network, no innerHTML: all text goes through textContent.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';
  function ico(name, cls = 'ico') {
    const s = document.createElementNS(SVGNS, 'svg'), u = document.createElementNS(SVGNS, 'use');
    s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `#i-${name}`); s.append(u);
    return s;
  }
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  }

  // ---------- copy ----------
  const T = {
    en: {
      rv_title: 'Review', rv_sub: 'Pick a category for merchants the rules did not catch.',
      select_all: 'Select all', n_merch: '{n} merchants', charges: '{n} charges', charge1: '1 charge', last_on: 'last on {d}',
      suggested: 'Suggested: like {m}', pick: 'Pick a category', cat_for: 'Category for {m}', cat_for_sug: 'Category for {m}, suggested {c}',
      assign: 'Assign', details: 'Details for {m}', pick_first: 'Pick a category first.', assigned: '1 assigned to {c}.',
      details_toast: 'Details panel: example message and Make a rule (unchanged).',
      caught: 'All caught up', caught_b: 'Every merchant has a category.',
      rv_err: 'Could not load Review. Check your connection and try again.', retry: 'Try again', loading: 'Loading',
      ov_title: 'Overview', spent_in: 'Spent in {m}', more_by: '{a} more than by this day in {p}', less_by: '{a} less than by this day in {p}',
      more_m: '{a} more than {p}', left_after: 'Left after spending: {a}', of_sal: 'of {a} salary', on_pace: 'On pace for {a}', day_of: '(day {d} of {n})', closed: 'Closed month',
      how: 'How is this worked out?', how_cap: 'How the forecast is worked out', so_far: 'Spent so far',
      to_come: 'Still to come: {n} renewals ({names})', day_to_day: 'Day-to-day: {a} a day × {n} days left', forecast: 'Forecast',
      how_note: 'Day-to-day leaves out subscriptions and installments ({a} so far), so a big fixed charge early in the month does not inflate the forecast.',
      early: 'Until day 7 the day-to-day pace is {p}’s ({a} a day).', pending: 'Plus {a} still to come with no rate yet; it is not added.',
      needs: 'Needs a look', rev_t: '{n} merchants need a category', rev_b: 'Pick a category so they count correctly.',
      rate_t: '1 dollar charge is waiting for a rate', rate_b: 'It is left out of totals until a rate is saved.',
      un_t: '{c} is higher than usual', un_tc: '{c} was higher than usual', un_b: '{a} so far · usually about {u} by day {d}', un_bc: '{a} · usually about {u} a month',
      go_tx: 'Opens Transactions: {c}, {m}.', go_rev: 'Opens Review.', go_rate: 'Opens Transactions: waiting for a rate.',
      empty_ov: 'No spending in {m} yet', empty_ov_b: 'Bank SMS appear here after the next sync.', add_cash: 'Add a cash expense', add_toast: 'Opens Add expense.',
      ov_err: 'Could not refresh. Showing the last numbers loaded.',
      note_fc: 'Prototype note: today’s straight-line forecast would say {a}.',
      note_un: 'Prototype note: “usually” is the middle of the same point in the 3 months before. Lines show from day 7, at 1.5× and at least EGP 1,000.00 more.',
    },
    ar: {
      rv_title: 'المراجعة', rv_sub: 'اختر تصنيفًا للتجار الذين لم تلتقطهم القواعد.',
      select_all: 'تحديد الكل', n_merch: '{n} تجار', charges: '{n} عمليات', charge1: 'عملية واحدة', last_on: 'آخرها {d}',
      suggested: 'مقترح: مثل {m}', pick: 'اختر تصنيفًا', cat_for: 'تصنيف {m}', cat_for_sug: 'تصنيف {m}، المقترح {c}',
      assign: 'تعيين', details: 'تفاصيل {m}', pick_first: 'اختر تصنيفًا أولًا.', assigned: 'تم تعيين 1 إلى {c}.',
      details_toast: 'لوحة التفاصيل: مثال الرسالة وإنشاء قاعدة (بلا تغيير).',
      caught: 'لا شيء للمراجعة', caught_b: 'كل التجار لهم تصنيف.',
      rv_err: 'تعذّر تحميل المراجعة. تحقق من الاتصال وحاول مرة أخرى.', retry: 'حاول مرة أخرى', loading: 'جارٍ التحميل',
      ov_title: 'نظرة عامة', spent_in: 'المصروف في {m}', more_by: '{a} أكثر مما كان حتى هذا اليوم في {p}', less_by: '{a} أقل مما كان حتى هذا اليوم في {p}',
      more_m: '{a} أكثر من {p}', left_after: 'المتبقي بعد المصروف: {a}', of_sal: 'من راتب {a}', on_pace: 'المتوقع {a}', day_of: '(اليوم {d} من {n})', closed: 'شهر مغلق',
      how: 'كيف حُسب هذا؟', how_cap: 'كيف حُسب المتوقع', so_far: 'المصروف حتى الآن',
      to_come: 'ما زال قادمًا: {n} تجديدات ({names})', day_to_day: 'اليومي: {a} في اليوم × {n} يومًا متبقية', forecast: 'المتوقع',
      how_note: 'المصروف اليومي لا يشمل الاشتراكات والأقساط ({a} حتى الآن)، فلا يرفع خصمٌ ثابت كبير في أول الشهر التوقعَ.',
      early: 'حتى اليوم 7 يُستخدم معدل {p} اليومي ({a} في اليوم).', pending: 'وأيضًا {a} قادم بلا سعر صرف بعد؛ لم يُضَف.',
      needs: 'يحتاج إلى نظرة', rev_t: '{n} تجار يحتاجون إلى تصنيف', rev_b: 'اختر تصنيفًا ليُحسبوا بشكل صحيح.',
      rate_t: 'عملية بالدولار تنتظر سعر الصرف', rate_b: 'لا تدخل في الإجماليات حتى يُحفظ السعر.',
      un_t: '{c} أعلى من المعتاد', un_tc: '{c} كان أعلى من المعتاد', un_b: '{a} حتى الآن · المعتاد نحو {u} حتى اليوم {d}', un_bc: '{a} · المعتاد نحو {u} في الشهر',
      go_tx: 'يفتح المعاملات: {c}، {m}.', go_rev: 'يفتح المراجعة.', go_rate: 'يفتح المعاملات: بانتظار السعر.',
      empty_ov: 'لا مصروف في {m} بعد', empty_ov_b: 'تظهر رسائل البنك هنا بعد المزامنة التالية.', add_cash: 'أضف مصروفًا نقديًا', add_toast: 'يفتح إضافة مصروف.',
      ov_err: 'تعذّر التحديث. نعرض آخر أرقام تم تحميلها.',
      note_fc: 'ملاحظة النموذج: التوقع الخطي الحالي كان سيقول {a}.',
      note_un: 'ملاحظة النموذج: «المعتاد» هو الوسيط في النقطة نفسها من الأشهر الثلاثة السابقة. تظهر من اليوم 7، عند 1.5 ضعف وزيادة 1,000.00 ج.م على الأقل.',
    },
  };
  // Returns an array of strings and nodes; {x} placeholders may be nodes (money) or strings.
  const trN = (key, vars = {}) => T[S.lang][key].split(/(\{\w+\})/).map(p => (/^\{\w+\}$/.test(p) ? vars[p.slice(1, -1)] : p)).filter(p => p !== '');
  const tr = (key, vars = {}) => trN(key, vars).map(p => (typeof p === 'string' || typeof p === 'number' ? p : p.textContent)).join('');
  const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Same shape as web/ui.js moneyNode: isolated LTR span, number in mono, currency in the body font.
  const money = (n, cur = 'EGP') => h('span', { class: 'money', dir: 'ltr' }, S.lang === 'ar' ? '' : `${cur} `,
    h('span', { class: 'mono', text: fmt(n) }), S.lang === 'ar' ? ` ${cur === 'EGP' ? 'ج.م' : 'دولار'}` : '');
  const L = v => (typeof v === 'object' ? v[S.lang] : v);

  // ---------- made-up data ----------
  const CATS = [
    { id: 'groc', en: 'Groceries', ar: 'البقالة', icon: 'cart', pal: 2 },
    { id: 'eat', en: 'Eating out', ar: 'الأكل بالخارج', icon: 'utensils', pal: 9 },
    { id: 'subs', en: 'Subscriptions', ar: 'الاشتراكات', icon: 'sub', pal: 6 },
    { id: 'transport', en: 'Transport', ar: 'المواصلات', icon: 'car', pal: 3 },
    { id: 'shop', en: 'Shopping', ar: 'التسوق', icon: 'bag', pal: 4 },
    { id: 'health', en: 'Health', ar: 'الصحة', icon: 'heart', pal: 7 },
    { id: 'bills', en: 'Bills', ar: 'الفواتير', icon: 'zap', pal: 5 },
  ];
  const cat = id => CATS.find(c => c.id === id);
  const catName = id => cat(id)[S.lang];
  const d = (en, ar) => ({ en, ar });
  const INBOX0 = [
    { id: 'FRESHMART 0231', n: 3, total: 540, last: d('17 Nov', '17 نوفمبر'), sug: 'groc', like: 'FRESHMART 0112' },
    { id: 'CAFE NOVA HELIOPOLIS', n: 2, total: 185, last: d('15 Nov', '15 نوفمبر'), sug: 'eat', like: 'CAFE NOVA ZAMALEK' },
    { id: 'PAYPAL *STREAMLY', n: 1, total: 99, last: d('12 Nov', '12 نوفمبر'), sug: 'subs', like: 'STREAMLY.COM' },
    { id: 'صيدلية النور 3', n: 2, total: 190, last: d('18 Nov', '18 نوفمبر'), sug: 'health', like: 'صيدلية النور - المعادي' },
    { id: 'QUICKFUEL 12', n: 2, total: 600, last: d('10 Nov', '10 نوفمبر'), sug: null }, // known QUICKFUEL rows disagree: no suggestion
    { id: 'MARKET 24', n: 1, total: 75, last: d('5 Nov', '5 نوفمبر'), sug: null },        // generic first word: no key
  ];
  const SCEN = {
    d18: { month: d('November 2026', 'نوفمبر 2026'), prev: d('October', 'أكتوبر'), spent: 14860, cmp: 860.5, more: true, salary: 20000, day: 18, dim: 30,
      fc: { value: 22426.67, straight: 24766.67, toCome: 740, n: 3, names: 'Streamly, CloudBox, Fitly Gym', rate: 568.89, left: 12, part: 6826.67, fixed: 4620, early: false, pendingUsd: null },
      needs: [{ kind: 'review', n: 6 }], unusual: [{ cat: 'eat', cur: 3420, usual: 1900 }, { cat: 'shop', cur: 2950, usual: 1100 }] },
    d4: { month: d('November 2026', 'نوفمبر 2026'), prev: d('October', 'أكتوبر'), spent: 6100, cmp: 410, more: false, salary: 20000, day: 4, dim: 30,
      fc: { value: 20160, straight: 45750, toCome: 1060, n: 4, names: 'Streamly, CloudBox, Fitly Gym, Atlas Maps', rate: 500, left: 26, part: 13000, fixed: 4300, early: true, pendingUsd: 9.99 },
      needs: [{ kind: 'review', n: 6 }, { kind: 'rate' }], unusual: [] }, // day < 7: no unusual lines
    closed: { month: d('October 2026', 'أكتوبر 2026'), prev: d('September', 'سبتمبر'), spent: 19300, cmp: 1150, more: true, salary: 20000, day: 31, dim: 31, closed: true,
      needs: [{ kind: 'review', n: 6 }], unusual: [{ cat: 'groc', cur: 7800, usual: 5100 }] },
  };

  // ---------- state ----------
  const q = new URLSearchParams(location.search);
  const DEF = { view: 'review', lang: 'en', theme: 'light', state: 'normal', day: 'd18', flag: 'on' };
  const S = { ...DEF };
  for (const k of Object.keys(DEF)) if (q.get(k)) S[k] = q.get(k);
  let inbox = [];
  const resetInbox = () => { inbox = INBOX0.map(r => ({ ...r, value: r.sug, invalid: false })); };
  resetInbox();

  let toastTimer;
  function toast(msg) { const t = $('toast'); t.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.textContent = ''; }, 6000); }

  // ---------- combobox (look and keys of web/combobox.js, cut down) ----------
  let openCb = null;
  function closeCb(focusBtn) { if (!openCb) return; const { btn, list } = openCb; list.hidden = true; btn.setAttribute('aria-expanded', 'false'); openCb = null; if (focusBtn) btn.focus(); }
  function catTile(id) { const c = cat(id), t = h('span', { class: 'tile cat-ico' }, ico(c.icon)); t.style.setProperty('--cat', `var(--pal-${c.pal})`); return t; }
  function combobox(row, onPick) {
    const listId = `lb-${INBOX0.indexOf(INBOX0.find(r => r.id === row.id))}`;
    const label = row.value && row.value === row.sug ? tr('cat_for_sug', { m: row.id, c: catName(row.sug) }) : tr('cat_for', { m: row.id });
    const btn = h('button', { type: 'button', class: 'cb-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': listId,
      'aria-label': `${label}: ${row.value ? catName(row.value) : tr('pick')}`, 'aria-invalid': row.invalid ? 'true' : null },
      row.value ? catTile(row.value) : null,
      h('span', { class: row.value ? 'lbl' : 'lbl ph-txt', text: row.value ? catName(row.value) : tr('pick') }), ico('down'));
    const list = h('ul', { class: 'cb-list', role: 'listbox', id: listId, tabindex: '-1', 'aria-label': label, hidden: true });
    let active = 0;
    const items = CATS.map((c, i) => h('li', { role: 'option', id: `${listId}-${i}`, 'aria-selected': c.id === row.value ? 'true' : 'false',
      onclick: () => { closeCb(true); onPick(c.id); } }, catTile(c.id), h('span', { text: c[S.lang] })));
    list.append(...items);
    const setActive = i => { active = (i + items.length) % items.length; items.forEach((li, j) => li.classList.toggle('active', j === active)); list.setAttribute('aria-activedescendant', items[active].id); items[active].scrollIntoView({ block: 'nearest' }); };
    const open = () => { closeCb(); list.hidden = false; btn.setAttribute('aria-expanded', 'true'); openCb = { btn, list }; setActive(Math.max(0, CATS.findIndex(c => c.id === row.value))); list.focus(); };
    btn.addEventListener('click', () => (openCb?.btn === btn ? closeCb(true) : open()));
    btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); open(); } });
    list.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeCb(true); onPick(CATS[active].id); }
      else if (e.key === 'Escape') { e.preventDefault(); closeCb(true); }
      else if (e.key === 'Tab') closeCb(false);
    });
    return { node: h('div', { class: 'cb' }, btn, list), btn };
  }
  document.addEventListener('click', e => { if (openCb && !openCb.btn.parentElement.contains(e.target)) closeCb(false); });

  // ---------- shared bits ----------
  const pageHeader = (title, sub) => h('div', { class: 'ph' }, h('h1', { text: title }), sub && h('p', { text: sub }));
  const loadingNote = () => h('span', { class: 'vh', role: 'status', text: tr('loading') });
  const errorNotice = (msg, retry) => h('div', { class: 'notice', role: 'alert' }, ico('warn'),
    h('div', {}, h('p', { text: msg }), retry && h('button', { type: 'button', class: 'btn', text: tr('retry'), onclick: retry })));

  // ---------- Review (pick 1) ----------
  function reviewRow(row, i) {
    const name = h('bdi', { text: row.id });
    const meta = [row.n === 1 ? tr('charge1') : tr('charges', { n: row.n }), ' · ', money(row.total), ' · ', tr('last_on', { d: L(row.last) })];
    const showSug = row.sug && row.value === row.sug;
    const cb = combobox(row, id => { row.value = id; row.invalid = false; draw(); focusCb(i); });
    const assign = h('button', { type: 'button', class: 'btn assign', text: tr('assign'), onclick: () => {
      if (!row.value) { row.invalid = true; draw(); focusCb(i); return; }
      const c = catName(row.value);
      inbox.splice(i, 1); draw(); toast(tr('assigned', { c }));
      if (inbox.length) focusCb(Math.min(i, inbox.length - 1)); else $('app').focus();
    } });
    return h('div', { class: 'rv-row' },
      h('div', { class: 'rv-check' }, h('input', { type: 'checkbox', 'aria-label': row.id })),
      h('div', { class: 'rv-name' }, h('h2', {}, name), h('div', { class: 'rv-meta' }, ...meta),
        showSug && h('div', { class: 'suggest' }, ico('sparkle'), ...trN('suggested', { m: h('bdi', { text: row.like }) }))),
      cb.node, assign,
      h('button', { type: 'button', class: 'btn icon details', 'aria-label': tr('details', { m: row.id }), onclick: () => toast(tr('details_toast')) }, ico('info')),
      row.invalid && h('div', { class: 'warn-line', role: 'alert' }, ico('warn'), tr('pick_first')));
  }
  const focusCb = i => document.querySelectorAll('.rv-row .cb-btn')[i]?.focus();
  function review() {
    const head = pageHeader(tr('rv_title'), tr('rv_sub'));
    if (S.state === 'loading') return [head, h('div', { class: 'card' }, loadingNote(), ...[1, 2, 3, 4].map(() => h('div', { class: 'skel' })))];
    if (S.state === 'error') return [head, errorNotice(tr('rv_err'), () => set('state', 'normal'))];
    if (S.state === 'empty' || !inbox.length) return [head, h('div', { class: 'card empty' }, ico('check'), h('h2', { text: tr('caught') }), h('p', { text: tr('caught_b') }))];
    return [head, h('div', { class: 'card' },
      h('div', { class: 'rv-head' }, h('label', {}, h('input', { type: 'checkbox' }), tr('select_all')), h('span', { class: 'muted small', text: tr('n_merch', { n: inbox.length }) })),
      ...inbox.map(reviewRow))];
  }

  // ---------- Overview (picks 2 and 3) ----------
  function hero(s) {
    const left = s.salary - s.spent, bar = h('span');
    bar.style.inlineSize = `${Math.max(0, Math.min(100, (left / s.salary) * 100))}%`;
    const out = [
      h('p', { class: 'label', text: tr('spent_in', { m: L(s.month) }) }),
      h('p', { class: 'num' }, money(s.spent)),
      h('p', { class: 'small muted' }, ...trN(s.closed ? 'more_m' : s.more ? 'more_by' : 'less_by', { a: money(s.cmp), p: L(s.prev) })),
      h('p', { class: 'small', style: null }, ...trN('left_after', { a: money(left) })),
      h('div', { class: 'meter', role: 'img', 'aria-label': tr('left_after', { a: money(left) }) }, bar),
      h('p', { class: 'small muted' }, ...trN('of_sal', { a: money(s.salary) }), ' · ',
        ...(s.closed ? [tr('closed')] : [...trN('on_pace', { a: money(s.fc.value) }), ' ', tr('day_of', { d: s.day, n: s.dim })])),
    ];
    if (!s.closed) {
      const f = s.fc, panelId = 'how-panel';
      const panel = h('div', { class: 'how-panel', id: panelId, hidden: true },
        h('table', {}, h('caption', { text: tr('how_cap') }), h('tbody', {},
          h('tr', {}, h('td', { text: tr('so_far') }), h('td', { class: 'n' }, money(s.spent))),
          h('tr', {}, h('td', { text: tr('to_come', { n: f.n, names: f.names }) }), h('td', { class: 'n' }, money(f.toCome))),
          h('tr', {}, h('td', {}, ...trN('day_to_day', { a: money(f.rate), n: f.left })), h('td', { class: 'n' }, money(f.part))),
          h('tr', { class: 'total' }, h('td', { text: tr('forecast') }), h('td', { class: 'n' }, money(f.value))))),
        h('p', { class: 'cap' }, ...trN('how_note', { a: money(f.fixed) })),
        f.early && h('p', { class: 'cap' }, ...trN('early', { p: L(s.prev), a: money(f.rate) })),
        f.pendingUsd && h('p', { class: 'cap' }, ...trN('pending', { a: money(f.pendingUsd, 'USD') })));
      const btn = h('button', { type: 'button', class: 'btn text how', 'aria-expanded': 'false', 'aria-controls': panelId,
        onclick: () => { const o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(o)); panel.hidden = !o; } },
        ico('chev', 'ico chev'), tr('how'));
      out.push(btn, panel, h('p', { class: 'proto-note' }, ...trN('note_fc', { a: money(f.straight) })));
    }
    return h('section', { class: 'card hero span-wide', 'aria-label': tr('spent_in', { m: L(s.month) }) }, ...out);
  }
  function needsRow(icon, title, meta, onClick) {
    return h('button', { type: 'button', class: 'lrow', onclick: onClick }, ico(icon),
      h('span', { class: 't' }, h('b', {}, ...[].concat(title)), h('span', {}, ...[].concat(meta))), ico('chev'));
  }
  function needs(s) {
    const rows = [];
    for (const n of s.needs) {
      if (n.kind === 'review') rows.push(needsRow('review', tr('rev_t', { n: n.n }), tr('rev_b'), () => toast(tr('go_rev'))));
      if (n.kind === 'rate') rows.push(needsRow('info', tr('rate_t'), tr('rate_b'), () => toast(tr('go_rate'))));
    }
    if (S.flag === 'on') for (const u of s.unusual.slice(0, 2)) {
      if (rows.length >= 3) break;
      const c = catName(u.cat);
      rows.push(needsRow('up', tr(s.closed ? 'un_tc' : 'un_t', { c }),
        trN(s.closed ? 'un_bc' : 'un_b', { a: money(u.cur), u: money(u.usual), d: s.day }),
        () => toast(tr('go_tx', { c, m: L(s.month) }))));
    }
    if (!rows.length) return null;
    return h('section', { class: 'card span-narrow' }, h('h2', { text: tr('needs') }), h('div', { class: 'lrows' }, ...rows),
      S.flag === 'on' && s.unusual.length ? h('p', { class: 'proto-note', text: tr('note_un') }) : null);
  }
  function overview() {
    const s = SCEN[S.day];
    const head = pageHeader(tr('ov_title'), L(s.month));
    if (S.state === 'loading') return [head, h('div', { class: 'grid' }, loadingNote(),
      h('div', { class: 'card span-wide' }, h('div', { class: 'skel' }), h('div', { class: 'skel big' }), h('div', { class: 'skel' })),
      h('div', { class: 'card span-narrow' }, h('div', { class: 'skel' }), h('div', { class: 'skel' }), h('div', { class: 'skel' })))];
    if (S.state === 'empty') return [head, h('div', { class: 'card empty' }, ico('info'), h('h2', { text: tr('empty_ov', { m: L(s.month) }) }),
      h('p', { text: tr('empty_ov_b') }), h('button', { type: 'button', class: 'btn primary', text: tr('add_cash'), onclick: () => toast(tr('add_toast')) }))];
    return [head, S.state === 'error' ? errorNotice(tr('ov_err'), () => set('state', 'normal')) : null, h('div', { class: 'grid' }, hero(s), needs(s))];
  }

  // ---------- render ----------
  function draw() {
    const html = document.documentElement;
    html.lang = S.lang; html.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; html.dataset.theme = S.theme;
    $('app').replaceChildren(...(S.view === 'review' ? review() : overview()).filter(Boolean));
  }
  function set(k, v) { S[k] = v; const el = $(`p-${k}`); if (el) el.value = v; draw(); }
  for (const k of Object.keys(DEF)) { const el = $(`p-${k}`); el.value = S[k]; el.addEventListener('change', () => set(k, el.value)); }
  $('p-reset').addEventListener('click', () => { resetInbox(); Object.entries(DEF).forEach(([k, v]) => { S[k] = v; $(`p-${k}`).value = v; }); draw(); });
  draw();
})();
