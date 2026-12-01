// Task 234 prototype. Made-up data only. No network, no innerHTML: all text goes through textContent.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const ico = (name, cls = 'ico') => {
    const s = document.createElementNS(SVGNS, 'svg'), u = document.createElementNS(SVGNS, 'use');
    s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `#i-${name}`); s.append(u);
    return s;
  };
  const h = (tag, attrs = {}, ...kids) => {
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
  };

  // ---------- copy ----------
  const T = {
    en: {
      subs_t: 'Subscriptions', rv_t: 'Review', charges_of: 'Charges of {n}', charges_x: 'Show charges of {n}', ren_x: 'Rename {n}', edit_x: 'Edit {n}',
      stopped: 'Probably stopped', failing: 'Failing (declined)', last_paid: 'Last paid {d}', renews: 'Renews {d}', wait: 'Waiting for the first charge',
      c_none: 'No charge seen yet', declined: 'Declined', close: 'Close', cancel: 'Cancel', skip: 'Skip', retry: 'Try again',
      total: 'Total paid', n_charges: '{n} charges', c1: '1 charge', not_counted: 'Declined attempts are not counted.',
      shared_note: 'This bill is shared with other apps, so only charges of {a} are listed. After a price change, older charges at the old price are not shown.',
      c_empty_t: 'No charges yet', c_empty_b: 'Bank charges for this subscription appear here after a sync.',
      c_err_t: 'Could not load the charges', c_err_b: 'Check your connection and try again.',
      ld: 'Loading', e_t: 'No subscriptions found', e_b: 'Repeating charges are found automatically after a sync.',
      er_t: 'Could not load', er_b: 'Your last list is not shown. Try again.',
      opens_link: 'Opens the link dialog (task 199, unchanged).', opens_ren: 'Opens the rename dialog (unchanged).',
      rv_sub: '{n} things need you. Each one asks a single question.', rv_none_t: 'Nothing is missing', rv_none_b: 'Everything has a category, a website, a price and a billing cycle.',
      ask_walk: 'Ask one by one', ask_row: 'Answer {n}', of: '{i} of {n}', saved: 'Saved', save_fail_t: 'Could not save', save_fail_b: 'Nothing was changed. Try again.',
      all_done: 'All done in this group.', badge_note: 'Nav badge would show {n} (all groups except "Not linked", which is a suggestion).',
      g_A: 'Needs a category', g_B: 'Needs a website', g_D: 'Not linked to an app', g_E: 'Price changed', g_F: 'Needs a billing cycle', g_G: 'Needs a US dollar rate',
      s_A: 'Merchants no rule matched. Suggestions, rules and bulk assign stay as they are today.', s_B: 'Without a website there is no logo.', s_D: 'Repeating charges you have not linked to an app.',
      s_E: 'The bank charges a different price than your plan.', s_F: 'Without a cycle, a subscription is left out of your monthly cost.', s_G: 'Charges in US dollars wait for a monthly rate.',
      q_A: 'What category is {n}?', q_B: 'What is the website of {n}?', q_D: 'Is {n} a subscription? Which app?', q_E: '{n} now charges {a}. Update the plan price?', q_F: 'How often is {n} billed?', q_G: 'What was the US dollar rate in {m}?',
      h_A: '{c} charges · last on {d}', h_B: 'Only this website name leaves your Mac, to fetch the logo. Nothing about your spending is sent.',
      h_D: '{c} similar charges, about {a} {cy}. Not linked to an app yet.', h_E: 'Plan price is {o}. The last charge was on {d}.', h_F: 'Plan price {a}. Pick the cycle you pay on.', h_G: '{c} charges in US dollars wait for this rate.',
      sug: 'Suggested: like {m}', use: 'Use {c}', pick_cat: 'Pick a category', cat_lab: 'Category', cyc_lab: 'Billing cycle', web_lab: 'Website', web_ph: 'example.com', rate_lab: 'Egyptian pounds for 1 US dollar',
      b_A: 'Assign', b_B: 'Save website', b_D: 'Yes, link it', b_E: 'Update to {a}', b_F: 'Save cycle', b_G: 'Save rate',
      D_open: 'Opens the link dialog with the charge filled in (task 199, unchanged).',
      e_cat: 'Pick a category first.', e_cyc: 'Pick how often it is billed.', e_dom_empty: 'Enter the website, or Skip.',
      e_dom: 'Type only the website name, like example.com. No https://, no slashes, no spaces.', e_dom_len: 'The website name is too long (253 characters at most).', e_num: 'Enter a number above 0, like 48.50.',
      Weekly: 'Weekly', Monthly: 'Monthly', Quarterly: 'Quarterly', 'Half-yearly': 'Half-yearly', Yearly: 'Yearly', mo: 'a month',
      cat_food: 'Food and dining', cat_groc: 'Groceries', cat_health: 'Health', cat_ent: 'Entertainment', cat_trans: 'Transport', cat_bills: 'Bills',
      acct1: 'Everyday card', acct2: 'Travel card',
    },
    ar: {
      subs_t: 'الاشتراكات', rv_t: 'المراجعة', charges_of: 'خصومات {n}', charges_x: 'عرض خصومات {n}', ren_x: 'إعادة تسمية {n}', edit_x: 'تعديل {n}',
      stopped: 'يبدو أنه متوقف', failing: 'فشل (مرفوض)', last_paid: 'آخر دفعة {d}', renews: 'يتجدد {d}', wait: 'بانتظار أول خصم',
      c_none: 'لم تُرصد أي عملية خصم بعد', declined: 'مرفوض', close: 'إغلاق', cancel: 'إلغاء', skip: 'تخطَّ', retry: 'حاول مرة أخرى',
      total: 'إجمالي المدفوع', n_charges: '{n} خصومات', c1: 'خصم واحد', not_counted: 'المحاولات المرفوضة غير محسوبة.',
      shared_note: 'هذه الفاتورة مشتركة مع تطبيقات أخرى، لذلك تظهر الخصومات بمبلغ {a} فقط. بعد تغيّر السعر لا تظهر الخصومات القديمة بالسعر السابق.',
      c_empty_t: 'لا توجد خصومات بعد', c_empty_b: 'تظهر هنا خصومات البنك لهذا الاشتراك بعد المزامنة.',
      c_err_t: 'تعذّر تحميل الخصومات', c_err_b: 'تحقق من الاتصال وحاول مرة أخرى.',
      ld: 'جارٍ التحميل', e_t: 'لا توجد اشتراكات', e_b: 'تُكتشف الرسوم المتكررة تلقائيًا بعد المزامنة.',
      er_t: 'تعذّر التحميل', er_b: 'لا تظهر القائمة السابقة. حاول مرة أخرى.',
      opens_link: 'يفتح نافذة الربط (المهمة 199، دون تغيير).', opens_ren: 'يفتح نافذة إعادة التسمية (دون تغيير).',
      rv_sub: '{n} أمور تحتاجك. كل واحد يسأل سؤالًا واحدًا.', rv_none_t: 'لا شيء ناقص', rv_none_b: 'لكل شيء فئة وموقع وسعر ودورة فوترة.',
      ask_walk: 'اسألني واحدًا واحدًا', ask_row: 'أجب عن {n}', of: '{i} من {n}', saved: 'تم الحفظ', save_fail_t: 'تعذّر الحفظ', save_fail_b: 'لم يتغيّر شيء. حاول مرة أخرى.',
      all_done: 'انتهت هذه المجموعة.', badge_note: 'ستعرض الشارة {n} (كل المجموعات عدا "غير مرتبط"، فهي اقتراح).',
      g_A: 'تحتاج فئة', g_B: 'تحتاج موقعًا', g_D: 'غير مرتبط بتطبيق', g_E: 'تغيّر السعر', g_F: 'تحتاج دورة فوترة', g_G: 'تحتاج سعر الدولار',
      s_A: 'تجار لم تطابقهم أي قاعدة. الاقتراحات والقواعد والتعيين الجماعي كما هي اليوم.', s_B: 'بدون موقع لا يوجد شعار.', s_D: 'رسوم متكررة لم تربطها بتطبيق.',
      s_E: 'البنك يخصم سعرًا مختلفًا عن خطتك.', s_F: 'بدون دورة، يُستثنى الاشتراك من تكلفتك الشهرية.', s_G: 'الخصومات بالدولار تنتظر سعرًا شهريًا.',
      q_A: 'ما فئة {n}؟', q_B: 'ما موقع {n}؟', q_D: 'هل {n} اشتراك؟ وأي تطبيق؟', q_E: '{n} يخصم الآن {a}. هل تحدّث سعر الخطة؟', q_F: 'كم مرة يُدفع {n}؟', q_G: 'كم كان سعر الدولار في {m}؟',
      h_A: '{c} خصومات · آخرها في {d}', h_B: 'اسم الموقع فقط يغادر جهازك لجلب الشعار. لا يُرسل شيء عن إنفاقك.',
      h_D: '{c} خصومات متشابهة، حوالي {a} {cy}. غير مرتبط بتطبيق بعد.', h_E: 'سعر الخطة {o}. آخر خصم كان في {d}.', h_F: 'سعر الخطة {a}. اختر دورة الدفع.', h_G: '{c} خصومات بالدولار تنتظر هذا السعر.',
      sug: 'مقترح: مثل {m}', use: 'استخدم {c}', pick_cat: 'اختر فئة', cat_lab: 'الفئة', cyc_lab: 'دورة الفوترة', web_lab: 'الموقع', web_ph: 'example.com', rate_lab: 'الجنيه المصري مقابل 1 دولار',
      b_A: 'تعيين', b_B: 'حفظ الموقع', b_D: 'نعم، اربطه', b_E: 'حدّث إلى {a}', b_F: 'حفظ الدورة', b_G: 'حفظ السعر',
      D_open: 'يفتح نافذة الربط والخصم معبّأ (المهمة 199، دون تغيير).',
      e_cat: 'اختر فئة أولًا.', e_cyc: 'اختر دورة الدفع.', e_dom_empty: 'اكتب الموقع، أو تخطَّ.',
      e_dom: 'اكتب اسم الموقع فقط، مثل example.com. بدون https:// وبدون شرطات مائلة أو مسافات.', e_dom_len: 'اسم الموقع طويل جدًا (253 حرفًا كحد أقصى).', e_num: 'اكتب رقمًا أكبر من 0، مثل 48.50.',
      Weekly: 'أسبوعي', Monthly: 'شهري', Quarterly: 'ربع سنوي', 'Half-yearly': 'نصف سنوي', Yearly: 'سنوي', mo: 'شهريًا',
      cat_food: 'طعام ومطاعم', cat_groc: 'بقالة', cat_health: 'صحة', cat_ent: 'ترفيه', cat_trans: 'مواصلات', cat_bills: 'فواتير',
      acct1: 'البطاقة اليومية', acct2: 'بطاقة السفر',
    },
  };
  let lang = 'en';
  const t = (k, v = {}) => (T[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const fmtD = iso => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
  const fmtM = iso => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
  const num = (n, cur) => `${cur} ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const amt = (n, cur) => h('bdi', { class: 'amt', dir: 'ltr', text: num(n, cur) });

  // ---------- made-up data ----------
  const SUBS = [
    { id: 1, name: 'Tunely Music', plan: 'Family', cycle: 'Monthly', price: 99, cur: 'EGP', next: '2026-12-03', raw: 'TUNELY*MUSIC CAIRO',
      ch: [['2026-11-03', 99], ['2026-10-03', 99], ['2026-09-03', 99], ['2026-08-03', 99], ['2026-07-03', 99], ['2026-06-03', 99]] },
    { id: 2, name: 'CloudBox', plan: '200 GB', cycle: 'Monthly', price: 2.99, cur: 'USD', next: '2026-12-14', raw: 'CLOUDBOX.EXAMPLE USD',
      ch: [['2026-11-14', 2.99], ['2026-10-14', 2.99], ['2026-09-14', 2.99]] },
    { id: 3, name: 'Orbit VPN', plan: '', cycle: 'Yearly', price: 1400, cur: 'EGP', next: '2027-03-09', shared: true, raw: 'STOREPAY*APPS 4412',
      ch: [['2026-03-09', 1400]] },
    { id: 4, name: 'Fitly Gym', plan: 'Standard', cycle: 'Monthly', price: 450, cur: 'EGP', status: 'stopped', last: '2026-08-12', raw: 'FITLY GYM MAADI',
      ch: [['2026-08-12', 450], ['2026-07-12', 450], ['2026-06-12', 450], ['2026-05-12', 450]] },
    { id: 5, name: 'Pixel Studio', plan: 'Pro', cycle: 'Monthly', price: 145, cur: 'EGP', status: 'failing', next: '2026-12-22', raw: 'PIXELSTUDIO.EXAMPLE',
      ch: [['2026-11-22', 145, 1], ['2026-10-22', 145], ['2026-09-22', 145]] },
    { id: 6, name: 'Lumen Notes', plan: '', cycle: 'Monthly', price: 60, cur: 'EGP', next: '2027-01-15', orphan: true, ch: [] },
  ];
  const CATS = ['cat_food', 'cat_groc', 'cat_health', 'cat_ent', 'cat_trans', 'cat_bills'];
  const mkReview = () => ({
    A: [
      { id: 'a1', name: 'CORNER CAFE NASR 112', c: 4, d: '2026-11-26', sug: 'cat_food', simName: 'CORNER CAFE' },
      { id: 'a2', name: 'GREENFIELD PHARMACY 07', c: 2, d: '2026-11-19', sug: null },
      { id: 'a3', name: 'FUELPOINT 5521', c: 6, d: '2026-11-28', sug: 'cat_trans', simName: 'FUELPOINT 3300' },
    ],
    B: [{ id: 'b1', name: 'Tunely Music' }, { id: 'b2', name: 'Pixel Studio' }, { id: 'b3', name: 'Orbit VPN' }],
    D: [{ id: 'd1', name: 'STOREPAY*APPS 9921', c: 5, a: 179, cur: 'EGP', cy: 'Monthly' }, { id: 'd2', name: 'LUMENCLOUD.EXAMPLE', c: 3, a: 2.49, cur: 'USD', cy: 'Monthly' }],
    E: [{ id: 'e1', name: 'Pixel Studio', old: 145, now: 179, cur: 'EGP', d: '2026-11-22' }],
    F: [{ id: 'f1', name: 'Lumen Notes', a: 60, cur: 'EGP' }, { id: 'f2', name: 'Fitly Gym', a: 450, cur: 'EGP' }],
    G: [{ id: 'g1', month: '2026-10-01', c: 3 }],
  });
  const ORDER = ['A', 'B', 'D', 'E', 'F', 'G'];
  const rowName = (g, x) => (g === 'G' ? fmtM(x.month) : x.name);

  // ---------- state ----------
  const S = { view: 'subs', state: 'normal', cstate: 'normal', save: 'ok', review: mkReview() };

  // ---------- small shared pieces (one of each, as in web/ui.js) ----------
  const chip = (kind, icon, text) => h('span', { class: `chip ${kind}` }, ico(icon), h('span', { text }));
  const avatar = name => h('span', { class: 'avatar', 'aria-hidden': 'true', text: (name.trim()[0] || '?').toUpperCase() });
  const notice = (kind, icon, title, body, ...acts) => h('div', { class: `notice ${kind}`, role: kind === 'err' ? 'alert' : 'status' }, ico(icon),
    h('div', {}, title && h('p', {}, h('b', { text: title })), body && h('p', { text: body }), acts.length ? h('div', { class: 'ex' }, acts) : null));
  const toast = msg => { const el = $('toast'); el.textContent = msg; clearTimeout(toast.id); toast.id = setTimeout(() => (el.textContent = ''), 2600); };
  const btn = (text, cls, onclick, extra = {}) => h('button', { type: 'button', class: `btn ${cls}`.trim(), onclick, ...extra, text });
  const skeleton = n => h('div', { role: 'status', 'aria-label': t('ld') }, Array.from({ length: n }, () => h('div', { class: 'skel' })));
  const listRow = ({ lead, title, meta, end, chipEl, label, onclick, chev = true }) => h('button', { type: 'button', class: `row${onclick ? '' : ' static'}`, 'aria-label': label, onclick },
    lead, h('span', { class: 'main' }, h('span', { class: 'title', text: title }), (Array.isArray(meta) ? meta : [meta]).filter(Boolean).map(m => h('span', { class: 'meta' }, m))),
    h('span', { class: 'end' }, end, chipEl), onclick && chev ? ico('chev', 'ico chev') : null);

  // ---------- Subscriptions ----------
  function subRow(r) {
    const l2 = r.orphan ? t('wait') : r.status === 'stopped' ? t('last_paid', { d: fmtD(r.last) }) : t('renews', { d: fmtD(r.next) });
    const chipEl = r.orphan ? chip('info', 'info', t('c_none')) : r.status === 'stopped' ? chip('warn', 'warn', t('stopped')) : r.status === 'failing' ? chip('err', 'warn', t('failing')) : null;
    const main = listRow({ lead: avatar(r.name), title: r.name, meta: [[r.plan, t(r.cycle)].filter(Boolean).join(' · '), l2], end: amt(r.price, r.cur), chipEl,
      label: t('edit_x', { n: r.name }), onclick: () => toast(t('opens_link')), chev: false });
    const acts = r.orphan ? [] : [
      h('button', { type: 'button', class: 'btn icon', 'aria-label': t('charges_x', { n: r.name }), title: t('charges_x', { n: r.name }), onclick: () => charges(r) }, ico('receipt')),
      h('button', { type: 'button', class: 'btn icon', 'aria-label': t('ren_x', { n: r.name }), onclick: () => toast(t('opens_ren')) }, ico('edit')),
    ];
    return h('li', { class: 'sub2' }, main, acts);
  }
  function subsScreen() {
    const body = S.state === 'loading' ? skeleton(5)
      : S.state === 'empty' ? h('div', { class: 'empty' }, h('h2', { text: t('e_t') }), h('p', { text: t('e_b') }))
      : S.state === 'error' ? notice('err', 'warn', t('er_t'), t('er_b'), btn(t('retry'), '', () => { S.state = 'normal'; $('p-state').value = 'normal'; render(); }))
      : h('ul', { class: 'list' }, SUBS.map(subRow));
    return h('div', { class: 'stack' }, h('div', { class: 'pagehead' }, h('h1', { text: t('subs_t') })), h('section', { class: 'card' }, body));
  }

  // ---------- charges dialog (task 237) ----------
  function charges(r) {
    const dlg = $('dlg'); dlg.replaceChildren();
    const title = t('charges_of', { n: r.name });
    const finish = () => dlg.close();
    const draw = () => {
      let inner;
      if (S.cstate === 'loading') inner = skeleton(4);
      else if (S.cstate === 'error') inner = notice('err', 'warn', t('c_err_t'), t('c_err_b'), btn(t('retry'), '', () => { S.cstate = 'loading'; $('p-cstate').value = 'loading'; draw(); setTimeout(() => { S.cstate = 'normal'; $('p-cstate').value = 'normal'; draw(); }, 600); }));
      else if (S.cstate === 'empty' || !r.ch.length) inner = h('div', { class: 'empty' }, h('h2', { text: t('c_empty_t') }), h('p', { text: t('c_empty_b') }));
      else {
        const paid = r.ch.filter(c => !c[2]), sum = paid.reduce((s, c) => s + c[1], 0);
        inner = [
          r.shared && notice('info', 'info', null, t('shared_note', { a: num(r.price, r.cur) })),
          h('div', { class: 'total' }, h('span', {}, h('b', { text: `${t('total')} ` }), amt(sum, r.cur)), h('span', { class: 'muted', text: paid.length === 1 ? t('c1') : t('n_charges', { n: paid.length }) })),
          h('ul', { class: 'list' }, r.ch.map((c, i) => h('li', {}, listRow({
            lead: h('span', { class: 'avatar', 'aria-hidden': 'true' }, ico('card')), title: r.raw,
            meta: `${fmtD(c[0])} · ${t(i % 2 ? 'acct2' : 'acct1')}`,
            end: h('span', { class: c[2] ? 'dim' : '' }, amt(c[1], r.cur)), chipEl: c[2] ? chip('err', 'warn', t('declined')) : null,
            label: `${r.raw}, ${num(c[1], r.cur)}, ${fmtD(c[0])}${c[2] ? `, ${t('declined')}` : ''}`, onclick: null })))),
          r.ch.some(c => c[2]) && h('p', { class: 'hint' }, ico('info'), h('span', { text: t('not_counted') })),
        ];
      }
      dlg.replaceChildren(h('div', { class: 'dwrap' },
        h('div', { class: 'dh' }, h('h2', { id: 'dlgt', text: title }), h('button', { type: 'button', class: 'btn icon', 'aria-label': t('close'), onclick: finish }, ico('x'))),
        h('div', { class: 'db' }, inner),
        h('div', { class: 'df' }, btn(t('close'), 'primary', finish))));
    };
    dlg.setAttribute('aria-labelledby', 'dlgt'); draw(); dlg.showModal();
  }

  // ---------- Review screen (task 240) ----------
  const total = () => ORDER.reduce((n, g) => n + S.review[g].length, 0);
  const badgeCount = () => total() - S.review.D.length;
  function rowFacts(g, x) {
    if (g === 'A') return t('h_A', { c: x.c, d: fmtD(x.d) });
    if (g === 'B') return null;
    if (g === 'D') return t('h_D', { c: x.c, a: num(x.a, x.cur), cy: t('mo') }).replace(/\s+\./, '.');
    if (g === 'E') return `${num(x.old, x.cur)} → ${num(x.now, x.cur)}`;
    if (g === 'F') return num(x.a, x.cur);
    return t('h_G', { c: x.c });
  }
  function reviewScreen() {
    const head = h('div', { class: 'pagehead' }, h('div', {}, h('h1', { text: t('rv_t') }), total() ? h('p', { class: 'muted', text: t('rv_sub', { n: total() }) }) : null));
    $('p-note').textContent = t('badge_note', { n: badgeCount() });
    if (S.state === 'loading') return h('div', { class: 'stack' }, head, h('section', { class: 'card' }, skeleton(5)));
    if (S.state === 'error') return h('div', { class: 'stack' }, head, notice('err', 'warn', t('er_t'), t('er_b'), btn(t('retry'), '', () => { S.state = 'normal'; $('p-state').value = 'normal'; render(); })));
    if (S.state === 'empty' || !total()) return h('div', { class: 'stack' }, head, h('section', { class: 'card empty' }, ico('check'), h('h2', { text: t('rv_none_t') }), h('p', { text: t('rv_none_b') })));
    const secs = ORDER.filter(g => S.review[g].length).map(g => h('section', { class: 'card', 'aria-labelledby': `h-${g}` },
      h('div', { class: 'sec-head' }, h('h2', { id: `h-${g}`, text: t(`g_${g}`) }), h('span', { class: 'badge', text: S.review[g].length }),
        btn(t('ask_walk'), 'text', () => ask(g, 0))),
      h('p', { class: 'sec-sub', text: t(`s_${g}`) }),
      h('ul', { class: 'list' }, S.review[g].map((x, i) => h('li', {}, listRow({
        lead: avatar(rowName(g, x)), title: rowName(g, x), meta: rowFacts(g, x),
        chipEl: g === 'A' && x.sug ? chip('info', 'sparkle', t('sug', { m: x.simName })) : null,
        label: t('ask_row', { n: rowName(g, x) }), onclick: () => ask(g, i) }))))));
    return h('div', { class: 'stack' }, head, secs);
  }

  // ---------- the one-question dialog (task 239): the screen passes text and data, the dialog holds none ----------
  const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/; // same as merchants_app_domain_check
  function config(g, x) {
    const n = rowName(g, x);
    const base = { A: () => ({ control: 'category', save: t('b_A'), hint: rowFacts('A', x) }), B: () => ({ control: 'text', save: t('b_B'), hint: t('h_B') }),
      D: () => ({ control: 'none', save: t('b_D'), hint: rowFacts('D', x) }), E: () => ({ control: 'none', save: t('b_E', { a: num(x.now, x.cur) }), hint: t('h_E', { o: num(x.old, x.cur), d: fmtD(x.d) }) }),
      F: () => ({ control: 'cycle', save: t('b_F'), hint: t('h_F', { a: num(x.a, x.cur) }) }), G: () => ({ control: 'number', save: t('b_G'), hint: t('h_G', { c: x.c }) }) }[g]();
    return { ...base, question: t(`q_${g}`, { n, a: g === 'E' ? num(x.now, x.cur) : '', m: g === 'G' ? fmtM(x.month) : '' }) };
  }
  function ask(g, start) {
    const dlg = $('dlg'); dlg.setAttribute('aria-labelledby', 'dlgt');
    let idx = start, value = null, errMsg = '', failed = false;
    const items = () => S.review[g];
    const advance = (removed) => {
      if (removed) items().splice(idx, 1); else idx += 1;
      value = null; errMsg = ''; failed = false;
      if (idx >= items().length) { dlg.close(); render(); toast(removed && !items().length ? t('all_done') : t('saved')); return; }
      draw();
    };
    const validate = (c) => {
      const v = value ?? '';
      if (c.control === 'category' && !value) return t('e_cat');
      if (c.control === 'cycle' && !value) return t('e_cyc');
      if (c.control === 'text') { const d = v.trim().toLowerCase(); return !d ? t('e_dom_empty') : d.length > 253 ? t('e_dom_len') : DOMAIN.test(d) ? '' : t('e_dom'); }
      if (c.control === 'number') { const n = Number(String(v).replace(',', '.')); return !(n > 0) || !Number.isFinite(n) ? t('e_num') : ''; }
      return '';
    };
    function draw() {
      const x = items()[idx], c = config(g, x), many = items().length > 1;
      const save = () => {
        errMsg = validate(c); failed = false;
        if (!errMsg && S.save === 'fail') failed = true;
        if (errMsg || failed) { draw(); const f = dlg.querySelector('[aria-invalid="true"]') || dlg.querySelector('[role="alert"]'); f && f.focus && f.focus(); return; }
        if (g === 'D') { toast(t('D_open')); }
        advance(true);
      };
      let control = null;
      const errEl = errMsg ? h('p', { class: 'err', id: 'qerr', role: 'alert' }, ico('warn'), h('span', { text: errMsg })) : null;
      if (c.control === 'category') {
        const open = dlg.dataset.open === '1';
        const pick = k => { value = k; dlg.dataset.open = '0'; errMsg = ''; draw(); dlg.querySelector('.cb-btn').focus(); };
        control = h('div', { class: 'field' }, h('span', { class: 'lab', id: 'q-lab', text: t('cat_lab') }),
          h('div', { class: 'cb' },
            h('button', { type: 'button', class: 'cb-btn', 'aria-haspopup': 'listbox', 'aria-expanded': String(open), 'aria-labelledby': 'q-lab', 'aria-invalid': errMsg ? 'true' : null, 'aria-describedby': errMsg ? 'qerr' : null,
              onclick: () => { dlg.dataset.open = open ? '0' : '1'; draw(); dlg.querySelector('.cb-btn').focus(); } },
              h('span', { class: value ? 'lbl' : 'lbl ph-txt', text: value ? t(value) : t('pick_cat') }), ico('down')),
            open ? h('ul', { class: 'cb-list', role: 'listbox', 'aria-labelledby': 'q-lab' }, CATS.map(k => h('li', { role: 'none' },
              h('button', { type: 'button', role: 'option', 'aria-selected': String(value === k), onclick: () => pick(k), text: t(k) })))) : null),
          errEl, x.sug ? h('div', { class: 'sugg' }, ico('sparkle'), h('span', { text: t('sug', { m: x.simName }) }), btn(t('use', { c: t(x.sug) }), 'text', () => { value = x.sug; errMsg = ''; draw(); })) : null);
      } else if (c.control === 'text' || c.control === 'number') {
        const isNum = c.control === 'number';
        control = h('div', { class: 'field' }, h('label', { for: 'q-in', text: isNum ? t('rate_lab') : t('web_lab') }),
          h('input', { id: 'q-in', class: 'input', dir: 'ltr', value: value ?? '', placeholder: isNum ? '48.50' : t('web_ph'), inputmode: isNum ? 'decimal' : 'url', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false',
            'aria-invalid': errMsg ? 'true' : null, 'aria-describedby': errMsg ? 'qerr' : null, oninput: e => { value = e.target.value; } }), errEl);
      } else if (c.control === 'cycle') {
        control = h('div', { class: 'field', role: 'group', 'aria-labelledby': 'q-lab' }, h('span', { class: 'lab', id: 'q-lab', text: t('cyc_lab') }),
          h('div', { class: 'seg' }, ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly'].map(k => h('button', { type: 'button', 'aria-pressed': String(value === k), onclick: () => { value = k; errMsg = ''; draw(); }, text: t(k) }))), errEl);
      }
      dlg.replaceChildren(h('div', { class: 'dwrap' },
        h('div', { class: 'dh' }, h('div', {}, many ? h('span', { class: 'prog', text: t('of', { i: idx + 1, n: items().length }) }) : null, h('h2', { id: 'dlgt', dir: 'auto', text: c.question })),
          h('button', { type: 'button', class: 'btn icon', 'aria-label': t('close'), onclick: () => { dlg.close(); render(); } }, ico('x'))),
        h('div', { class: 'db' }, h('p', { class: g === 'B' ? 'hint' : 'muted small' }, g === 'B' ? ico('info') : null, h('span', { text: c.hint || '' })), control,
          g === 'D' ? h('p', { class: 'hint' }, ico('info'), h('span', { text: t('D_open') })) : null,
          failed ? notice('err', 'warn', t('save_fail_t'), t('save_fail_b')) : null),
        h('div', { class: 'df' }, btn(t('skip'), '', () => advance(false)), btn(c.save, 'primary', save))));
    }
    dlg.dataset.open = '0'; draw(); dlg.showModal();
  }

  // ---------- render and controls ----------
  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $('p-note').textContent = '';
    $('app').replaceChildren(S.view === 'subs' ? subsScreen() : reviewScreen());
  }
  $('p-view').addEventListener('change', e => { S.view = e.target.value; render(); });
  $('p-lang').addEventListener('change', e => { lang = e.target.value; $('dlg').open && $('dlg').close(); render(); });
  $('p-theme').addEventListener('change', e => { document.documentElement.dataset.theme = e.target.value; });
  $('p-state').addEventListener('change', e => { S.state = e.target.value; render(); });
  $('p-cstate').addEventListener('change', e => { S.cstate = e.target.value; });
  $('p-save').addEventListener('change', e => { S.save = e.target.value; });
  $('p-reset').addEventListener('click', () => { S.review = mkReview(); S.state = 'normal'; $('p-state').value = 'normal'; render(); });
  const q = new URLSearchParams(location.search);
  if (q.get('lang') === 'ar') { lang = 'ar'; $('p-lang').value = 'ar'; }
  if (q.get('theme') === 'dark') { document.documentElement.dataset.theme = 'dark'; $('p-theme').value = 'dark'; }
  if (q.get('view') === 'review') { S.view = 'review'; $('p-view').value = 'review'; }
  render();
  const openG = q.get('ask'); if (openG && S.review[openG]) { S.view = 'review'; $('p-view').value = 'review'; render(); ask(openG, 0); }
  if (q.get('charges')) charges(SUBS[Number(q.get('charges')) - 1]);
})();
