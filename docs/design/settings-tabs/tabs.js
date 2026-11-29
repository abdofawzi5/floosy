// Prototype only. DOM built with createElement/textContent (no innerHTML), as the real build must. Made-up data only.
const NS = 'http://www.w3.org/2000/svg';
const P = { warn:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', x:'M18 6 6 18M6 6l12 12', check:'M20 6 9 17l-5-5',
  tag:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01', cart:'M3 4h2l2.4 11h10.2L20 7H6.5M9 20h.01M17 20h.01', info:'M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z' };
const ico = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[n]); s.append(p); return s; };
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) { if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s);

const TABS = ['view', 'categories', 'tags', 'rates', 'features'];
const LATER = ['subscriptions', 'import'];
const FLAGS = [
  ['checkin', 'Daily check-in', 'تسجيل يومي', 'A short evening prompt to confirm today’s spending.', 'سؤال قصير كل مساء لتأكيد مصروف اليوم.'],
  ['worth_it', 'Worth it?', 'هل تستحق؟', 'Mark a purchase as worth it or not, and see the totals.', 'علّم المشتريات بأنها تستحق أو لا، وشاهد الإجماليات.'],
  ['letter', 'Monthly letter', 'رسالة الشهر', 'A short written summary of the month, shown on the 1st.', 'ملخص مكتوب قصير للشهر، يظهر في أول الشهر.'],
  ['sub_watch', 'Subscription watch', 'مراقبة الاشتراكات', 'Flags price rises and subscriptions that look stopped.', 'ينبّه إلى ارتفاع الأسعار والاشتراكات التي يبدو أنها توقفت.'],
  ['cash_check', 'Cash check', 'مراجعة النقد', 'Compares cash you logged with cash you withdrew.', 'يقارن النقد الذي سجلته بما سحبته.'],
  ['fees', 'Bank fees', 'رسوم البنك', 'Shows fees and charges apart from your spending.', 'يعرض الرسوم والعمولات بمعزل عن مصروفك.'],
  ['usd_view', 'US dollar view', 'العرض بالدولار', 'Lets you show totals in US dollars using the saved monthly rates.', 'يتيح عرض الإجماليات بالدولار بأسعار الأشهر المحفوظة.'],
  ['trip_tags', 'Trip tags', 'وسوم الرحلات', 'Groups travel spending under a trip tag with its own total.', 'يجمع مصروف السفر تحت وسم رحلة له إجماليه.'],
  ['heatmap', 'Spending heatmap', 'خريطة الإنفاق', 'A calendar that shades busy spending days.', 'تقويم يظلّل أيام الإنفاق المرتفع.'],
  ['left_today', 'Left today', 'المتبقي اليوم', 'Shows how much you can still spend today within budget.', 'يعرض كم تستطيع إنفاقه اليوم ضمن الميزانية.'],
  ['cash_shortcut', 'Cash shortcut', 'اختصار النقد', 'A quick “Add cash expense” button on every screen.', 'زر سريع «إضافة مصروف نقدي» في كل شاشة.'],
];
const T = {
  en: { title:'Settings', tabs:{ view:'View', categories:'Categories', tags:'Tags', rates:'Rates', features:'Features', subscriptions:'Subscriptions', import:'Import' }, tablist:'Settings sections',
    look:'Appearance', lang:'Language', theme:'Theme', light:'Light', dark:'Dark', cur_t:'Default currency', cur_l:'Show totals and charts in', egp:'EGP', usd:'USD',
    cur_h:'Stored amounts never change. Each month is converted with its own saved rate.', cur_off:'US dollar view is off. Turn it on under Features to show totals in USD.', cur_lnk:'Open Features',
    cur_set:'Default currency is now {c}. Stored amounts are unchanged.', cats:'Categories', add_cat:'Add category', add_tag:'Add tag', edit:'Edit', on:'On', off:'Off', saving:'Saving…', same:'Unchanged from the approved Settings design (014). Shown shortened here.',
    tags:'Tags', rates:'Rates used (EGP per 1 USD)', month:'Month', rate:'Rate', src:'Source', api:'Online rate', manual:'By hand', add_rate:'Add rate',
    feat:'Features', feat_h:'Switch parts of Floosy on or off. Your data is never deleted; a switched-off feature just hides.', saved:'{n} is now {s}.', failed:'Couldn’t save “{n}”. It is still {s}.', retry:'Try again',
    load_err:'Couldn’t load your features.', later:'This tab is reserved for a later task.', s_normal:'Loaded', s_loading:'Loading', s_error:'Load error', w_full:'Full', w_375:'375 px', f_ok:'Saves OK', f_fail:'Next save fails', l_off:'Later tabs off', l_on:'Later tabs on',
    theme_l:'Light', theme_d:'Dark', retry_load:'Try again' },
  ar: { title:'الإعدادات', tabs:{ view:'العرض', categories:'الفئات', tags:'الوسوم', rates:'الأسعار', features:'الميزات', subscriptions:'الاشتراكات', import:'الاستيراد' }, tablist:'أقسام الإعدادات',
    look:'المظهر', lang:'اللغة', theme:'السمة', light:'فاتح', dark:'داكن', cur_t:'العملة الافتراضية', cur_l:'عرض الإجماليات والرسوم بـ', egp:'ج.م', usd:'دولار',
    cur_h:'المبالغ المخزنة لا تتغير أبدًا. يُحوَّل كل شهر بسعره المحفوظ.', cur_off:'العرض بالدولار متوقف. فعّله من «الميزات» لعرض الإجماليات بالدولار.', cur_lnk:'فتح الميزات',
    cur_set:'العملة الافتراضية الآن {c}. المبالغ المخزنة لم تتغير.', cats:'الفئات', add_cat:'إضافة فئة', add_tag:'إضافة وسم', edit:'تعديل', on:'مفعّل', off:'متوقف', saving:'جارٍ الحفظ…', same:'دون تغيير عن تصميم الإعدادات المعتمد (014). معروض مختصرًا هنا.',
    tags:'الوسوم', rates:'الأسعار المستخدمة (جنيه لكل 1 دولار)', month:'الشهر', rate:'السعر', src:'المصدر', api:'سعر إلكتروني', manual:'يدوي', add_rate:'إضافة سعر',
    feat:'الميزات', feat_h:'شغّل أجزاء من فلوسي أو أوقفها. بياناتك لا تُحذف أبدًا؛ الميزة المتوقفة تختفي فقط.', saved:'«{n}» أصبحت {s}.', failed:'تعذّر حفظ «{n}». ما زالت {s}.', retry:'حاول مرة أخرى',
    load_err:'تعذّر تحميل الميزات.', later:'هذا القسم محجوز لمهمة لاحقة.', s_normal:'محمّل', s_loading:'جارٍ التحميل', s_error:'خطأ تحميل', w_full:'كامل', w_375:'375 px', f_ok:'الحفظ ينجح', f_fail:'الحفظ التالي يفشل', l_off:'بدون أقسام لاحقة', l_on:'مع أقسام لاحقة',
    theme_l:'فاتح', theme_d:'داكن', retry_load:'حاول مرة أخرى' },
};
const S = { lang:'en', theme:null, narrow:false, state:'normal', fail:false, later:false, cur:'EGP', flags:Object.fromEntries(FLAGS.map(f => [f[0], !['heatmap', 'letter'].includes(f[0])])), row:{}, tab:'view' };
const t = (k, v = {}) => { const s = T[S.lang][k]; return s.replace(/\{(\w+)\}/g, (_, x) => v[x]); };
const tabs = () => TABS.concat(S.later ? LATER : []);

// Deep link: #settings?tab=<id>. Unknown or missing tab -> view.
const parseTab = hash => { const m = /^#settings\?(?:.*&)?tab=([a-z_]+)/.exec(hash || ''); return m && tabs().includes(m[1]) ? m[1] : 'view'; };
const setHash = id => history.replaceState(null, '', `#settings?tab=${id}`); // replace: tab clicks do not fill the Back history

function toast(msg) { const e = $('#toast'); e.textContent = msg; e.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(() => { e.hidden = true; }, 3500); }

function selectTab(id, focus) {
  S.tab = id; setHash(id);
  document.querySelectorAll('.tab').forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); if (on) b.scrollIntoView({ inline:'center', block:'nearest' }); });
  document.querySelectorAll('.tabpanel').forEach(p => { p.hidden = p.dataset.panel !== id; });
}
function onTabKey(e) {
  const ids = tabs(), i = ids.indexOf(S.tab), rtl = S.lang === 'ar';
  const next = { ArrowRight:rtl ? -1 : 1, ArrowLeft:rtl ? 1 : -1 }[e.key];
  let j = next != null ? (i + next + ids.length) % ids.length : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : null;
  if (j == null) return; e.preventDefault(); selectTab(ids[j], true); // automatic activation: arrows select
}

const sw = (id, label, descId, on, busy, onClick) => {
  const b = h('button', { class:'sw', type:'button', role:'switch', 'aria-checked':String(on), 'aria-labelledby':`n-${id}`, 'aria-describedby':descId, 'aria-busy':busy ? 'true' : null, 'aria-disabled':busy ? 'true' : null },
    h('span', { class:'trk2' }, h('i')), h('span', { class:'swl', text:busy ? t('saving') : t(on ? 'on' : 'off') }));
  if (busy) b.prepend(h('span', { class:'spin', 'aria-hidden':'true' }));
  b.onclick = () => { if (!busy) onClick(); };
  return b;
};

function toggle(id) {
  const f = FLAGS.find(x => x[0] === id), prev = S.flags[id], name = S.lang === 'ar' ? f[2] : f[1];
  S.flags[id] = !prev; S.row[id] = { busy:true }; render(id);
  setTimeout(() => {
    if (S.fail) { S.fail = false; S.flags[id] = prev; S.row[id] = { err:true }; render(id); return; }
    S.row[id] = {}; if (id === 'usd_view' && !S.flags[id]) S.cur = 'EGP';
    render(id); toast(t('saved', { n:name, s:t(S.flags[id] ? 'on' : 'off') }));
  }, 700);
}

function featureRow(f) {
  const [id, en, ar, den, dar] = f, r = S.row[id] || {}, on = S.flags[id], ar_ = S.lang === 'ar';
  const name = ar_ ? ar : en, alt = ar_ ? en : ar, desc = ar_ ? dar : den;
  return h('div', { class:'frow', 'data-flag':id },
    h('div', { class:'l' }, h('span', { class:'nm', id:`n-${id}`, text:name }), h('span', { class:'ds', id:`d-${id}`, text:desc }),
      h('span', { class:'alt', lang:ar_ ? 'en' : 'ar', dir:ar_ ? 'ltr' : 'rtl', text:alt }),
      r.err && h('span', { class:'rowerr', role:'alert' }, ico('warn'), t('failed', { n:name, s:t(on ? 'on' : 'off') }), h('button', { class:'btn btn-ghost', type:'button', 'data-retry':id, text:t('retry') }))),
    h('div', { class:'ctl' }, sw(id, name, `d-${id}`, on, !!r.busy, () => toggle(id))));
}

function featuresPanel() {
  const body = S.state === 'loading' ? [1, 2, 3, 4, 5].map(() => h('div', { class:'skel', 'aria-hidden':'true' }))
    : S.state === 'error' ? [h('div', { class:'notice err', role:'alert' }, ico('warn'), h('div', { class:'grow' }, h('b', { text:t('load_err') }), h('div', { class:'acts' }, h('button', { class:'btn btn-secondary', type:'button', text:t('retry_load') }))))]
    : FLAGS.map(featureRow);
  return h('section', { class:'card' }, h('div', { class:'card-h' }, h('h2', { id:'h-feat', text:t('feat') })), h('p', { class:'small muted', style:null, text:t('feat_h') }),
    h('div', { 'aria-busy':S.state === 'loading' ? 'true' : 'false', role:'group', 'aria-labelledby':'h-feat' }, ...body));
}

const seg = (opts, cur, on, label, disabledVal) => h('div', { class:'seg lg', role:'group', 'aria-label':label }, ...opts.map(([v, l]) => {
  const dis = v === disabledVal, b = h('button', { type:'button', 'aria-pressed':String(v === cur), 'aria-disabled':dis ? 'true' : null, text:l }); b.onclick = () => { if (!dis) on(v); }; return b; }));

function viewPanel() {
  const usdOff = !S.flags.usd_view;
  return h('div', { class:'stack' },
    h('section', { class:'card' }, h('h2', { text:t('look') }),
      h('div', { class:'stack' },
        h('div', { class:'field' }, h('span', { class:'lbl', id:'l-lang', text:t('lang') }), seg([['en', 'English'], ['ar', 'العربية']], S.lang, v => { S.lang = v; render(); }, t('lang'))),
        h('div', { class:'field' }, h('span', { class:'lbl', id:'l-theme', text:t('theme') }), seg([['light', t('light')], ['dark', t('dark')]], S.theme || 'light', v => { S.theme = v; render(); }, t('theme'))))),
    // Task 067: the currency segmented control sits here, in View, under Appearance.
    h('section', { class:'card' }, h('h2', { text:t('cur_t') }),
      h('div', { class:'field' }, h('span', { class:'lbl', text:t('cur_l') }),
        seg([['EGP', t('egp')], ['USD', t('usd')]], S.cur, v => { S.cur = v; toast(t('cur_set', { c:v })); render(); }, t('cur_t'), usdOff ? 'USD' : null),
        h('span', { class:'help', text:t('cur_h') }),
        usdOff && h('span', { class:'help', role:'note' }, ico('info'), ' ', t('cur_off'), ' ', h('a', { href:'#settings?tab=features', 'data-go':'features', text:t('cur_lnk') })))));
}
const placeholderRow = (ic, a, b) => h('div', { class:'frow' }, h('span', { class:'cat-ico' }, ico(ic)), h('div', { class:'l' }, h('span', { class:'nm', text:a }), h('span', { class:'ds', text:b })), h('div', { class:'ctl' }, h('button', { class:'btn btn-ghost', type:'button', text:t('edit') })));
const catsPanel = () => h('section', { class:'card' }, h('div', { class:'card-h' }, h('h2', { text:t('cats') }), h('button', { class:'btn btn-secondary', type:'button', text:t('add_cat') })), h('p', { class:'note-ph', text:t('same') }),
  placeholderRow('cart', S.lang === 'ar' ? 'بقالة' : 'Groceries', S.lang === 'ar' ? 'Groceries' : 'بقالة'), placeholderRow('cart', S.lang === 'ar' ? 'مواصلات' : 'Transport', S.lang === 'ar' ? 'Transport' : 'مواصلات'));
const tagsPanel = () => h('section', { class:'card' }, h('div', { class:'card-h' }, h('h2', { text:t('tags') }), h('button', { class:'btn btn-secondary', type:'button', text:t('add_tag') })), h('p', { class:'note-ph', text:t('same') }),
  placeholderRow('tag', S.lang === 'ar' ? 'رحلة' : 'Trip', S.lang === 'ar' ? 'Trip' : 'رحلة'));
const ratesPanel = () => h('section', { class:'card' }, h('h2', { text:t('rates') }), h('p', { class:'note-ph', text:t('same') }),
  h('div', { class:'tbl-wrap' }, h('table', { class:'tbl' }, h('thead', {}, h('tr', {}, ...['month', 'rate', 'src'].map(k => h('th', { scope:'col', text:t(k) })), h('th', { scope:'col' }, h('span', { class:'sr', text:t('add_rate') })))),
    h('tbody', {}, ...[['2026-11', '49.40', 'api'], ['2026-10', '48.70', 'manual']].map(([m, r, s]) => h('tr', {}, h('th', { scope:'row', text:m }), h('td', {}, h('span', { class:'loc', text:r })), h('td', { text:t(s) }), h('td', { class:'end' }, h('button', { class:'btn btn-ghost', type:'button', text:t('edit') }))))))));
const laterPanel = id => h('section', { class:'card' }, h('h2', { text:T[S.lang].tabs[id] }), h('p', { class:'note-ph', text:t('later') }));

const PANELS = { view:viewPanel, categories:catsPanel, tags:tagsPanel, rates:ratesPanel, features:featuresPanel };
function render(focusFlag) {
  const root = document.documentElement; root.lang = S.lang; root.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  if (S.theme) root.dataset.theme = S.theme;
  const ids = tabs();
  const list = h('div', { class:'tablist', role:'tablist', 'aria-label':t('tablist') }, ...ids.map(id => {
    const b = h('button', { class:'tab', type:'button', role:'tab', id:`tab-${id}`, 'aria-controls':`panel-${id}`, 'aria-selected':String(id === S.tab), tabindex:id === S.tab ? '0' : '-1', 'data-tab':id, text:T[S.lang].tabs[id] });
    b.onclick = () => selectTab(id, false); b.onkeydown = onTabKey; return b; }));
  const panels = ids.map(id => h('div', { class:'tabpanel', role:'tabpanel', id:`panel-${id}`, 'aria-labelledby':`tab-${id}`, tabindex:'0', 'data-panel':id, hidden:id !== S.tab }, (PANELS[id] || (() => laterPanel(id)))()));
  $('#main').className = `wrap${S.narrow ? ' w375' : ''}`;
  $('#main').replaceChildren(h('div', { class:'page-h' }, h('h1', { text:t('title') })), h('div', { class:'tabbar' }, list), ...panels);
  $('.tab[aria-selected=true]').scrollIntoView({ inline:'center', block:'nearest' }); // keep the chosen tab in view
  document.querySelectorAll('[data-retry]').forEach(b => { b.onclick = () => toggle(b.dataset.retry); });
  document.querySelectorAll('[data-go]').forEach(a => { a.onclick = e => { e.preventDefault(); selectTab(a.dataset.go, true); }; });
  document.querySelectorAll('.acts .btn').forEach(b => { b.onclick = () => { S.state = 'normal'; render(); }; });
  if (focusFlag) document.querySelector(`[data-flag="${focusFlag}"] [role=switch], [data-flag="${focusFlag}"] [data-retry]`)?.focus();
  const bar = (sel, opts, cur, on) => { $(sel).replaceChildren(...opts.map(([v, l]) => { const b = h('button', { type:'button', 'aria-pressed':String(v === cur), text:l }); b.onclick = () => on(v); return b; })); };
  bar('#pb-lang', [['en', 'EN'], ['ar', 'ع']], S.lang, v => { S.lang = v; render(); });
  bar('#pb-theme', [['light', t('theme_l')], ['dark', t('theme_d')]], S.theme, v => { S.theme = v; render(); });
  bar('#pb-width', [[false, t('w_full')], [true, t('w_375')]], S.narrow, v => { S.narrow = v; render(); });
  bar('#pb-state', ['normal', 'loading', 'error'].map(k => [k, t('s_' + k)]), S.state, v => { S.state = v; S.tab = 'features'; setHash('features'); render(); });
  bar('#pb-fail', [[false, t('f_ok')], [true, t('f_fail')]], S.fail, v => { S.fail = v; render(); });
  bar('#pb-later', [[false, t('l_off')], [true, t('l_on')]], S.later, v => { S.later = v; if (!v && LATER.includes(S.tab)) S.tab = 'view'; render(); });
}
// Prototype-only extras for screenshots: &w=375 &lang=ar &theme=dark &later=1
const q = k => new RegExp(`[?&]${k}=([a-z0-9]+)`).exec(location.hash)?.[1];
S.narrow = q('w') === '375'; if (q('lang')) S.lang = q('lang'); if (q('theme')) S.theme = q('theme'); S.later = q('later') === '1';
S.tab = parseTab(location.hash); render();
addEventListener('hashchange', () => { S.tab = parseTab(location.hash); selectTab(S.tab, false); });
