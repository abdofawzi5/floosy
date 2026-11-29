// Prototype only. DOM built with createElement/textContent (no innerHTML), as the real build must.
const NS = 'http://www.w3.org/2000/svg';
const P = { chev:'m9 18 6-6-6-6', edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', x:'M18 6 6 18M6 6l12 12', info:'M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  warn:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', up:'m5 15 7-7 7 7', plus:'M12 5v14M5 12h14',
  back:'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5', down:'M17 14V2M9 18l1-4H4.8a2 2 0 0 1-1.9-2.5l1.4-6A2 2 0 0 1 6.2 4H17v10l-4 8a2.4 2.4 0 0 1-4-4z',
  heart:'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z',
  book:'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20', phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
  term:'m4 17 6-6-6-6M12 19h8', sparkle:'M12 3v4M12 17v4M3 12h4M17 12h4' };
const ico = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[n]); s.append(p); return s; };
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s);

const T = {
 en: { title:'Subscriptions', alerts:'Alerts', alerts_sub:'Newest first. Dismissing hides an alert until you reload the page.', cand:'Cancel candidates', cand_sub:'Worth a second look. Floosy cannot cancel for you.',
  all:'All subscriptions', month:'/ month', year:'/ year', yr_cost:'{a} a year if you keep it', edit:'Edit {n}', dismiss:'Dismiss', dismiss_l:'Dismiss alert for {n}',
  dismissed:'Alert dismissed. It returns when you reload.', all_dismissed:'All alerts dismissed. They return when you reload.',
  a_price:'Price rise', a_new:'New', a_ret:'Back again',
  m_price:'Now {a} {per}, up from {b} (+{p}%) since {d}.', m_new:'New recurring charge of {a} {per}. First seen {d}, {n} charges so far.', m_ret:'Charged again on {d} after {m} months with no charge.',
  r_price:'Price rose {p}%', r_down:'Not worth it', r_ret:'Came back after stopping',
  how_h:'How candidates are chosen', how_1:'Its price rose in the last 12 months.', how_2:'Your latest rating for it is "Not worth it".', how_3:'It charged again in the last 6 months after it looked stopped.',
  how_p:'Any one is enough. More reasons rank higher, then by name. We cannot see whether you use an app, so usage is not a reason.', how_lead:'A subscription is listed when at least one is true:',
  no_alerts:'No alerts right now.', no_alerts_b:'We tell you about price rises, new recurring charges and charges that come back after stopping.',
  no_cand:'Nothing to cancel right now.', no_cand_b:'No subscription matches the reasons below.',
  err:'Could not load the alerts.', retry:'Try again', stopped:'Probably stopped', failing:'Failing (declined)', renews:'Renews {d}',
  paid:'Total paid', hist:'Price changes', txs:'Transactions', tx_stub:'Transactions list and totals as designed in task 071.', edit_stub:'The edit dialog from task 071 opens here.', close:'Close',
  s_normal:'Loaded', s_loading:'Loading', s_empty:'Empty', s_error:'Error', s_off:'Flag off', theme_l:'Light', theme_d:'Dark',
  off:'Flag sub_watch is off: no Alerts and no Cancel candidates are shown, and "Price increases" returns as in task 071. Only the sections below remain.', cur:{ EGP:'EGP', USD:'USD' } },
 ar: { title:'الاشتراكات', alerts:'التنبيهات', alerts_sub:'الأحدث أولًا. الإخفاء يخفي التنبيه حتى تعيد تحميل الصفحة.', cand:'مرشحة للإلغاء', cand_sub:'تستحق نظرة ثانية. فلوسي لا يستطيع الإلغاء نيابةً عنك.',
  all:'كل الاشتراكات', month:'/ شهريًا', year:'/ سنويًا', yr_cost:'{a} في السنة إن أبقيته', edit:'تعديل {n}', dismiss:'إخفاء', dismiss_l:'إخفاء تنبيه {n}',
  dismissed:'تم إخفاء التنبيه. يعود عند إعادة التحميل.', all_dismissed:'تم إخفاء كل التنبيهات. تعود عند إعادة التحميل.',
  a_price:'ارتفاع السعر', a_new:'جديد', a_ret:'عاد من جديد',
  m_price:'أصبح الآن {a} {per}، بعد أن كان {b} (+{p}%) منذ {d}.', m_new:'رسم متكرر جديد بقيمة {a} {per}. أول ظهور {d}، و{n} رسوم حتى الآن.', m_ret:'تم الخصم مجددًا في {d} بعد {m} أشهر بلا خصم.',
  r_price:'ارتفع السعر {p}%', r_down:'لا يستحق', r_ret:'عاد بعد أن بدا متوقفًا',
  how_h:'كيف نختار المرشحة', how_1:'ارتفع سعره خلال آخر 12 شهرًا.', how_2:'آخر تقييم لك له هو "لا يستحق".', how_3:'خُصم مجددًا خلال آخر 6 أشهر بعد أن بدا متوقفًا.',
  how_p:'يكفي سبب واحد. كلما زادت الأسباب ارتفع ترتيبه، ثم بالاسم. لا نعرف إن كنت تستخدم التطبيق، لذا الاستخدام ليس سببًا.', how_lead:'يظهر الاشتراك إذا تحقق واحد على الأقل مما يلي:',
  no_alerts:'لا توجد تنبيهات الآن.', no_alerts_b:'ننبهك إلى ارتفاع الأسعار والرسوم المتكررة الجديدة والرسوم التي تعود بعد التوقف.',
  no_cand:'لا شيء للإلغاء الآن.', no_cand_b:'لا يوجد اشتراك ينطبق عليه أي سبب من الأسباب أدناه.',
  err:'تعذّر تحميل التنبيهات.', retry:'حاول مرة أخرى', stopped:'يبدو أنه متوقف', failing:'فشل (مرفوض)', renews:'يتجدد {d}',
  paid:'إجمالي المدفوع', hist:'تغييرات السعر', txs:'المعاملات', tx_stub:'قائمة المعاملات والإجماليات كما صُممت في المهمة 071.', edit_stub:'يفتح هنا حوار التعديل من المهمة 071.', close:'إغلاق',
  s_normal:'محمّل', s_loading:'جارٍ التحميل', s_empty:'فارغ', s_error:'خطأ', s_off:'الميزة متوقفة', theme_l:'فاتح', theme_d:'داكن',
  off:'الميزة sub_watch متوقفة: لا تنبيهات ولا مرشحة للإلغاء، ويعود قسم "زيادات الأسعار" كما في المهمة 071. تبقى الأقسام أدناه فقط.', cur:{ EGP:'ج.م', USD:'دولار' } },
};
const S = { lang:'en', theme:null, state:'normal', open:{}, dismissed:new Set() };
const t = k => T[S.lang][k];
// Fills {x} placeholders with strings or nodes.
const tn = (k, v = {}) => t(k).split(/(\{\w+\})/).map(p => { const m = /^\{(\w+)\}$/.exec(p); return m ? v[m[1]] : p; }).filter(x => x !== '');
const tt = (k, v) => tn(k, v).join('');
const num = n => new Intl.NumberFormat(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { minimumFractionDigits:2, maximumFractionDigits:2 }).format(n);
const amt = (n, c) => { const u = T[S.lang].cur[c], b = h('bdi', { dir:'ltr' }, num(n)); return h('span', { class:'amt' }, ...(S.lang === 'ar' ? [b, ' ', u] : [u, ' ', b])); };
const dt = d => new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-EG' : 'en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }).format(new Date(d + 'T00:00:00Z'));

// Made-up data only. Today in the prototype is 2026-11-30.
const SUBS = [
 { id:'STREAMLY*MONTHLY 8814', name:'Streamly', domain:'streamly.example', logo:'streamly', icon:'sparkle', cur:'EGP', amount:180, prev:150, prevDate:'2026-10-20', cycle:'Monthly', renew:'2026-12-20' },
 { id:'CLOUDBOX STORAGE', name:'', domain:'cloudbox.example', logo:'cloudbox', icon:'term', cur:'EGP', amount:75, cycle:'Monthly', renew:'2026-12-03', firstSeen:'2026-11-03', charges:2 },
 { id:'GYMCLUB 04 CAIRO', name:'Fit Club', icon:'heart', cur:'EGP', amount:650, cycle:'Monthly', renew:'2026-12-14', returned:'2026-11-14', gapMonths:4 },
 { id:'MUSICLY PREMIUM', name:'Musicly', icon:'phone', cur:'USD', amount:9.99, cycle:'Monthly', renew:'2026-12-05', failing:true, ratedDown:true },
 { id:'NEWSDAILY ANNUAL', name:'News Daily', icon:'book', cur:'EGP', amount:1200, cycle:'Yearly', renew:'2027-02-22' },
 { id:'LEARNLY PLUS', name:'Learnly', icon:'book', cur:'USD', amount:12.99, prev:9.99, prevDate:'2025-09-01', cycle:'Monthly', renew:'2026-12-09' },
];
const label = s => s.name || s.id;
const per = s => s.cycle === 'Yearly' ? t('year') : t('month');
const yearly = s => s.cycle === 'Yearly' ? s.amount : s.amount * 12;
const daysAgo = d => Math.round((Date.parse('2026-11-30T00:00:00Z') - Date.parse(d + 'T00:00:00Z')) / 864e5);
const pct = s => Math.round((s.amount - s.prev) / s.prev * 100);

// Rules (see DESIGN.md): price rise <= 60 days, new <= 30 days, returned <= 30 days.
function alertsOf() {
  const out = [];
  for (const s of SUBS) {
    if (s.prev && s.amount > s.prev && daysAgo(s.prevDate) <= 60) out.push({ id:'p:' + s.id, type:'price', s, date:s.prevDate });
    if (s.firstSeen && daysAgo(s.firstSeen) <= 30) out.push({ id:'n:' + s.id, type:'new', s, date:s.firstSeen });
    if (s.returned && daysAgo(s.returned) <= 30) out.push({ id:'r:' + s.id, type:'ret', s, date:s.returned });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
// Rules: price rose <= 12 months, latest rating not worth it, returned <= 6 months. More reasons first, then name.
function candidatesOf() {
  return SUBS.map(s => ({ s, why:[
    s.prev && s.amount > s.prev && daysAgo(s.prevDate) <= 365 && 'price',
    s.ratedDown && 'down',
    s.returned && daysAgo(s.returned) <= 183 && 'ret'].filter(Boolean) })).filter(c => c.why.length)
    .sort((a, b) => b.why.length - a.why.length || label(a.s).localeCompare(label(b.s)));
}

function logoEl(s) { return s.domain && s.logo && window.LOGOS && window.LOGOS[s.logo]
  ? h('img', { class:'logo40', src:window.LOGOS[s.logo], alt:'', width:40, height:40 }) : h('span', { class:'cico' }, ico(s.icon)); }
const chip = (cls, icon, text) => h('span', { class:`chip ${cls}` }, icon && ico(icon), text);
const reasonChip = (w, s) => w === 'price' ? chip('warn', 'up', tt('r_price', { p:pct(s) })) : w === 'down' ? chip('warn', 'down', t('r_down')) : chip('info', 'back', t('r_ret'));
const alertChip = a => a.type === 'price' ? chip('warn', 'up', t('a_price')) : a.type === 'new' ? chip('info', 'plus', t('a_new')) : chip('info', 'back', t('a_ret'));

function panel(s, key) {
  const p = h('div', { class:'panel', id:`p-${key}`, role:'region', 'aria-label':label(s), hidden:!S.open[key] });
  if (!S.open[key]) return p;
  p.append(h('section', {}, h('h3', { text:t('paid') }), h('div', { class:'totals' }, h('span', { class:'big' }, amt(s.amount * 4, s.cur)))));
  if (s.prev) p.append(h('section', {}, h('h3', { text:t('hist') }), h('ul', { class:'hist' }, h('li', {}, amt(s.prev, s.cur), ' → ', amt(s.amount, s.cur), h('span', { class:'muted', text:dt(s.prevDate) })))));
  p.append(h('p', { class:'hint' }, ico('info'), t('tx_stub')));
  return p;
}
// Same row as task 071; `extra` = nodes for the chip line.
function row(s, sec, first, extra) {
  const key = `${sec}:${s.id}`;
  const main = h('button', { class:'sub2-main', type:'button', 'aria-expanded':String(!!S.open[key]), 'aria-controls':`p-${key}`, 'data-key':key },
    logoEl(s),
    h('span', { class:'l' }, h('span', { class:'nm', text:label(s) }), s.name && h('span', { class:'raw', text:s.id }),
      h('span', { class:'small muted' }, amt(s.amount, s.cur), ` ${per(s)}`, ' · ', tn('renews', { d:dt(s.renew) })), h('span', { class:'chipline' }, ...extra)),
    h('span', { class:'chev' }, ico('chev')));
  const edit = h('button', { class:'icon-btn sub2-edit', type:'button', 'data-edit':s.id, 'aria-label':tt('edit', { n:label(s) }) }, ico('edit'));
  return h('div', {}, h('div', { class:`sub2${first ? ' first' : ''}` }, main, edit), panel(s, key));
}

const loading = () => h('div', { class:'stack', role:'status', 'aria-label':'…' }, h('div', { class:'skel' }), h('div', { class:'skel' }));
const empty = (a, b) => h('div', { class:'empty' }, h('div', { class:'ill' }, ico('info')), h('strong', { text:a }), h('p', { class:'muted', text:b }));

function alertsCard() {
  let body;
  const list = alertsOf(), live = list.filter(a => !S.dismissed.has(a.id));
  if (S.state === 'loading') body = loading();
  else if (S.state === 'error') body = h('div', { class:'notice err', role:'alert' }, ico('warn'), h('p', { class:'grow', text:t('err') }), h('button', { class:'btn btn-secondary', type:'button', 'data-retry':'', text:t('retry') }));
  else if (S.state === 'empty' || !list.length) body = empty(t('no_alerts'), t('no_alerts_b'));
  else if (!live.length) body = h('p', { class:'muted', role:'status', text:t('all_dismissed') });
  else body = h('div', {}, ...live.map(a => {
    const m = a.type === 'price' ? tn('m_price', { a:amt(a.s.amount, a.s.cur), per:per(a.s), b:amt(a.s.prev, a.s.cur), p:pct(a.s), d:dt(a.date) })
      : a.type === 'new' ? tn('m_new', { a:amt(a.s.amount, a.s.cur), per:per(a.s), d:dt(a.date), n:a.s.charges })
      : tn('m_ret', { d:dt(a.date), m:a.s.gapMonths });
    return h('div', { class:'alert-item' }, row(a.s, 'al:' + a.type, true, [alertChip(a)]),
      h('div', { class:`alert-msg ${a.type}` }, ico(a.type === 'price' ? 'up' : a.type === 'new' ? 'plus' : 'back'), h('p', {}, ...m),
        h('button', { class:'btn btn-ghost', type:'button', 'data-dismiss':a.id, 'aria-label':tt('dismiss_l', { n:label(a.s) }), text:t('dismiss') })));
  }));
  return h('section', { class:'card', 'aria-labelledby':'h-al' }, h('h2', { id:'h-al', tabindex:'-1', text:t('alerts') }), h('p', { class:'sub-h', text:t('alerts_sub') }), body);
}

function candCard() {
  const c = candidatesOf();
  let body;
  if (S.state === 'loading') body = loading();
  else if (S.state === 'error') body = null;
  else if (S.state === 'empty' || !c.length) body = empty(t('no_cand'), t('no_cand_b'));
  else body = h('div', {}, ...c.map((x, i) => h('div', { class:'alert-item' }, row(x.s, 'cd', true, x.why.map(w => reasonChip(w, x.s))),
    h('p', { class:'yr muted alert-msg' }, tn('yr_cost', { a:amt(yearly(x.s), x.s.cur) })))));
  const how = h('div', { class:'how' }, h('h3', { text:t('how_h') }), h('p', { class:'', text:t('how_lead') }),
    h('ul', {}, h('li', { text:t('how_1') }), h('li', { text:t('how_2') }), h('li', { text:t('how_3') })), h('p', { text:t('how_p') }));
  return h('section', { class:'card', 'aria-labelledby':'h-cd' }, h('h2', { id:'h-cd', text:t('cand') }), h('p', { class:'sub-h', text:t('cand_sub') }), body, how);
}

function allCard() {
  const items = [...SUBS].sort((a, b) => label(a).localeCompare(label(b)));
  return h('section', { class:'card', 'aria-labelledby':'h-all' }, h('h2', { id:'h-all', text:t('all') }),
    ...items.map((s, i) => row(s, 'all', i === 0, [
      s.failing && chip('err', 'x', t('failing')),
      s.prev && s.amount > s.prev && chip('warn', 'up', `${num(s.prev)} → ${num(s.amount)} · ${pct(s)}%`)])));
}

function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  if (S.theme) document.documentElement.dataset.theme = S.theme;
  const on = S.state !== 'off';
  $('#main').replaceChildren(h('div', { class:'page-h' }, h('h1', { text:t('title') })),
    h('div', { class:'stack' }, !on && h('p', { class:'pb-flag', text:t('off') }), on && alertsCard(), on && candCard(), allCard()));
  seg('#pb-lang', [['en', 'EN'], ['ar', 'ع']], S.lang, v => { S.lang = v; render(); });
  seg('#pb-theme', [['light', t('theme_l')], ['dark', t('theme_d')]], S.theme, v => { S.theme = v; render(); });
  seg('#pb-state', ['normal', 'loading', 'empty', 'error', 'off'].map(k => [k, t('s_' + k)]), S.state, v => { S.state = v; render(); });
}
function seg(sel, opts, cur, on) { $(sel).replaceChildren(...opts.map(([v, l]) => { const b = h('button', { type:'button', 'aria-pressed':String(v === cur), text:l }); b.onclick = () => on(v); return b; })); }

const dlg = $('#dlg');
function openDlg(title, ...body) {
  dlg.replaceChildren(h('div', { class:'dlg-h' }, h('h2', { id:'dlg-title', text:title }), h('button', { class:'icon-btn', type:'button', 'aria-label':t('close'), 'data-close':'' }, ico('x'))),
    h('div', { class:'dlg-b' }, ...body, h('div', { class:'dlg-f' }, h('button', { class:'btn btn-secondary', type:'button', 'data-close':'', text:t('close') }))));
  if (!dlg.open) dlg.showModal();
}
function toast(m) { const e = $('#toast'); e.textContent = m; e.hidden = false; setTimeout(() => { e.hidden = true; }, 2500); }

document.addEventListener('click', ev => {
  const g = a => ev.target.closest(`[${a}]`);
  if (g('data-close')) return dlg.close();
  const k = g('data-key'), e = g('data-edit'), d = g('data-dismiss'), r = g('data-retry');
  if (k) { S.open[k.dataset.key] = !S.open[k.dataset.key]; render(); $(`[data-key="${k.dataset.key}"]`).focus(); }
  else if (e) openDlg(t('title'), h('p', { class:'muted', text:t('edit_stub') }));
  else if (d) { S.dismissed.add(d.dataset.dismiss); render(); toast(t('dismissed')); const n = $('[data-dismiss]'); (n || $('#h-al')).focus?.(); }
  else if (r) { S.state = 'normal'; render(); }
});
render();
