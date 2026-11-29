// Prototype only. DOM built with createElement/textContent (no innerHTML), as the real build must.
const NS = 'http://www.w3.org/2000/svg';
const P = { chev:'m9 18 6-6-6-6', edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', x:'M18 6 6 18M6 6l12 12', warn:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  up:'m5 15 7-7 7 7', info:'M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', heart:'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z',
  book:'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20', phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01', term:'m4 17 6-6-6-6M12 19h8', sparkle:'M12 3v4M12 17v4M3 12h4M17 12h4' };
const ico = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[n]); s.append(p); return s; };
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s);

const T = {
 en: { title:'Subscriptions', attn:'Needs attention', inc:'Price increases', d7:'Renewing in the next 7 days', d30:'Renewing in the next 30 days', month:'/ month', year:'/ year',
  stopped:'Probably stopped', failing:'Failing (declined)', in_days:'in {n} days', tomorrow:'tomorrow', today:'today', edit:'Edit {n}', raw:'Original name',
  paid:'Total paid', hist:'Price changes', txs:'Transactions', none_tx:'No transactions yet.', none_tx_b:'Charges appear here after the next sync.', err:'Could not load the transactions.', retry:'Try again',
  d_title:'Edit subscription', f_name:'Name', f_name_h:'Leave empty to show the original name.', f_dom:'App domain', f_dom_h:'For example example.com. Leave empty for no logo.',
  f_dom_hint:'The logo appears after the next Mac sync. Until then the category icon shows.', save:'Save', cancel:'Cancel', close:'Close', saved:'Saved',
  e_name:'Name can be at most 80 characters.', e_dom:'Enter a domain such as example.com, without https:// or a path.', e_dom_len:'Domain can be at most 253 characters.',
  tx_title:'Transaction detail', tx_stub:'The existing transaction detail dialog (task 032) opens here.', tx_n:'{n} transactions', declined:'Declined', n_tx:'{n} charges',
  s_normal:'Loaded', s_loading:'Loading', s_empty:'Empty', s_error:'Error', theme_l:'Light', theme_d:'Dark', cur:{ EGP:'EGP', USD:'USD' } },
 ar: { title:'الاشتراكات', attn:'تحتاج إلى انتباه', inc:'زيادات الأسعار', d7:'تتجدد خلال 7 أيام', d30:'تتجدد خلال 30 يومًا', month:'/ شهريًا', year:'/ سنويًا',
  stopped:'يبدو أنه متوقف', failing:'فشل (مرفوض)', in_days:'بعد {n} يومًا', tomorrow:'غدًا', today:'اليوم', edit:'تعديل {n}', raw:'الاسم الأصلي',
  paid:'إجمالي المدفوع', hist:'تغييرات السعر', txs:'المعاملات', none_tx:'لا توجد معاملات بعد.', none_tx_b:'تظهر الرسوم هنا بعد المزامنة التالية.', err:'تعذّر تحميل المعاملات.', retry:'حاول مرة أخرى',
  d_title:'تعديل الاشتراك', f_name:'الاسم', f_name_h:'اتركه فارغًا لعرض الاسم الأصلي.', f_dom:'نطاق التطبيق', f_dom_h:'مثل example.com. اتركه فارغًا لعدم عرض شعار.',
  f_dom_hint:'يظهر الشعار بعد المزامنة التالية على الماك. حتى ذلك الحين تظهر أيقونة الفئة.', save:'حفظ', cancel:'إلغاء', close:'إغلاق', saved:'تم الحفظ',
  e_name:'الاسم لا يزيد على 80 حرفًا.', e_dom:'أدخل نطاقًا مثل example.com، بدون https:// أو مسار.', e_dom_len:'النطاق لا يزيد على 253 حرفًا.',
  tx_title:'تفاصيل المعاملة', tx_stub:'يفتح هنا حوار تفاصيل المعاملة الحالي (المهمة 032).', tx_n:'{n} معاملات', declined:'مرفوضة', n_tx:'{n} رسوم',
  s_normal:'محمّل', s_loading:'جارٍ التحميل', s_empty:'فارغ', s_error:'خطأ', theme_l:'فاتح', theme_d:'داكن', cur:{ EGP:'ج.م', USD:'دولار' } },
};
const S = { lang:'en', theme:null, state:'normal', open:{}, subs: null };
const t = (k, v = {}) => T[S.lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const num = n => new Intl.NumberFormat(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { minimumFractionDigits:2, maximumFractionDigits:2 }).format(n);
const amt = (n, c) => { const u = T[S.lang].cur[c], b = h('bdi', { dir:'ltr' }, num(n)); return h('span', { class:'amt' }, ...(S.lang === 'ar' ? [b, ' ', u] : [u, ' ', b])); };
const dt = d => new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-EG' : 'en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }).format(new Date(d + 'T00:00:00Z'));

// Made-up data only.
const SUBS = [
 { id:'STREAMLY*MONTHLY 8814', name:'Streamly', domain:'streamly.example', logo:'streamly', icon:'sparkle', cur:'EGP', amount:180, prev:150, cycle:'Monthly', renew:'2026-12-20', status:'Active', sec:['inc'] },
 { id:'CLOUDBOX STORAGE', name:'', domain:'cloudbox.example', logo:'cloudbox', icon:'term', cur:'EGP', amount:75, cycle:'Monthly', renew:'2026-12-03', status:'Active', sec:['d7'], both:true },
 { id:'GYMCLUB 04 CAIRO', name:'Fit Club', domain:'', icon:'heart', cur:'EGP', amount:650, cycle:'Monthly', renew:'2026-12-25', status:'Probably stopped', sec:['attn'] },
 { id:'MUSICLY PREMIUM', name:'Musicly', domain:'', icon:'phone', cur:'USD', amount:9.99, cycle:'Monthly', renew:'2026-12-05', status:'Failing (declined)', sec:['attn'] },
 { id:'NEWSDAILY ANNUAL', name:'News Daily', domain:'', icon:'book', cur:'EGP', amount:1200, cycle:'Yearly', renew:'2026-12-22', status:'Active', sec:['d30'] },
];
const txOf = s => {
  const out = []; let d = new Date('2026-11-20T00:00:00Z');
  for (let i = 0; i < 5; i++) { out.push({ id:i, date:d.toISOString().slice(0, 10), amount:s.amount - (i > 2 && s.prev ? s.amount - s.prev : 0), cur:s.cur, declined:s.status.startsWith('Failing') && i === 0 }); d = new Date(d.getTime() - 30 * 864e5); }
  if (s.both) out.splice(2, 0, { id:9, date:'2026-09-10', amount:2.5, cur:'USD' });
  return out;
};
const totals = tx => tx.filter(x => !x.declined).reduce((a, x) => (a[x.cur] = (a[x.cur] || 0) + x.amount, a), {});
const label = s => s.name || s.id;
const when = d => { const n = Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse('2026-11-30T00:00:00Z')) / 864e5); return n <= 0 ? t('today') : n === 1 ? t('tomorrow') : t('in_days', { n }); };

function logoEl(s) { return s.domain && s.logo && !s.pending
  ? h('img', { class:'logo40', src:window.LOGOS[s.logo], alt:'', width:40, height:40 })
  : h('span', { class:'cico', style: null }, ico(s.icon)); }

function chipFor(s, sec) {
  if (sec === 'attn') return s.status.startsWith('Failing') ? h('span', { class:'chip err' }, ico('x'), t('failing')) : h('span', { class:'chip warn' }, ico('warn'), t('stopped'));
  if (sec === 'inc') return h('span', { class:'chip warn' }, ico('up'), amt(s.prev, s.cur), ' → ', amt(s.amount, s.cur), ` · ${Math.round((s.amount - s.prev) / s.prev * 100)}%`);
  return h('span', { class:'chip tint', text: when(s.renew) });
}

function panel(s, key) {
  const p = h('div', { class:'panel', id:`p-${key}`, role:'region', 'aria-label':label(s), hidden: !S.open[key] });
  if (!S.open[key]) return p;
  const st = S.state;
  if (st === 'loading') { p.append(h('div', { class:'skel', role:'status', 'aria-label':'…' }), h('div', { class:'skel' }), h('div', { class:'skel' })); return p; }
  if (st === 'error') { p.append(h('div', { class:'notice err', role:'alert' }, ico('warn'), h('p', { class:'grow', text:t('err') }), h('button', { class:'btn btn-secondary', type:'button', 'data-retry':key, text:t('retry') }))); return p; }
  if (st === 'empty') { p.append(h('div', { class:'empty' }, h('div', { class:'ill' }, ico('info')), h('strong', { text:t('none_tx') }), h('p', { class:'muted', text:t('none_tx_b') }))); return p; }
  const tx = txOf(s), tot = totals(tx);
  p.append(h('section', {}, h('h3', { text:t('paid') }), h('div', { class:'totals' }, ...Object.entries(tot).map(([c, v]) => h('span', { class:'big' }, amt(v, c))))));
  if (s.prev) p.append(h('section', {}, h('h3', { text:t('hist') }), h('ul', { class:'hist' },
    h('li', {}, amt(s.prev, s.cur), ' → ', amt(s.amount, s.cur), h('span', { class:'muted', text:dt('2026-10-20') })))));
  p.append(h('section', {}, h('h3', { text:t('txs') }), h('ul', { class:'txs' }, ...tx.map(x => h('li', {},
    h('button', { class:'tx', type:'button', 'data-tx':x.id }, h('span', { class:'d', text:dt(x.date) }), x.declined && h('span', { class:'chip err', text:t('declined') }), h('span', { class:'a' }, amt(x.amount, x.cur)), ico('chev')))))));
  return p;
}

function row(s, sec, first) {
  const key = `${sec}:${s.id}`, per = s.cycle === 'Yearly' ? t('year') : t('month');
  const main = h('button', { class:'sub2-main', type:'button', 'aria-expanded':String(!!S.open[key]), 'aria-controls':`p-${key}`, 'data-key':key },
    logoEl(s),
    h('span', { class:'l' }, h('span', { class:'nm', text:label(s) }), s.name && h('span', { class:'raw', title:t('raw'), text:s.id }),
      h('span', { class:'small muted' }, amt(s.amount, s.cur), ` ${per}`, ` · ${dt(s.renew)}`), h('span', { class:'chipline' }, chipFor(s, sec))),
    h('span', { class:'chev' }, ico('chev')));
  const edit = h('button', { class:'icon-btn sub2-edit', type:'button', 'data-edit':s.id, 'aria-label':t('edit', { n:label(s) }) }, ico('edit'));
  return h('div', {}, h('div', { class:`sub2${first ? ' first' : ''}` }, main, edit), panel(s, key));
}

function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  if (S.theme) document.documentElement.dataset.theme = S.theme;
  const secs = [['attn', 'attn'], ['inc', 'inc'], ['d7', 'd7'], ['d30', 'd30']].map(([k]) => h('section', { class:'card' }, h('h2', { text:t(k) }),
    ...SUBS.filter(s => s.sec.includes(k)).map((s, i) => row(s, k, i === 0))));
  $('#main').replaceChildren(h('div', { class:'page-h' }, h('h1', { text:t('title') })), h('div', { class:'stack' }, ...secs));
  seg('#pb-lang', [['en', 'EN'], ['ar', 'ع']], S.lang, v => { S.lang = v; render(); });
  seg('#pb-theme', [['light', t('theme_l')], ['dark', t('theme_d')]], S.theme, v => { S.theme = v; render(); });
  seg('#pb-state', ['normal', 'loading', 'empty', 'error'].map(k => [k, t('s_' + k)]), S.state, v => { S.state = v; render(); });
}
function seg(sel, opts, cur, on) { $(sel).replaceChildren(...opts.map(([v, l]) => { const b = h('button', { type:'button', 'aria-pressed':String(v === cur), text:l }); b.onclick = () => on(v); return b; })); }

// Dialogs
const dlg = $('#dlg');
function openDlg(title, ...body) {
  dlg.replaceChildren(h('div', { class:'dlg-h' }, h('h2', { id:'dlg-title', text:title }), h('button', { class:'icon-btn', type:'button', 'aria-label':t('close'), 'data-close':'' }, ico('x'))), h('div', { class:'dlg-b' }, ...body));
  if (!dlg.open) dlg.showModal();
}
const field = (id, label, input, help, max) => h('div', { class:'field' }, h('label', { for:id, text:label }), input, h('span', { class:'help', id:`${id}-h`, text:help }),
  h('span', { class:'err', id:`${id}-e`, hidden:true, role:'alert' }, ico('warn'), h('span')));
const DOM = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
function editDlg(s) {
  const name = h('input', { id:'f-name', class:'input', maxlength:80, autocomplete:'off', value:s.name, 'aria-describedby':'f-name-h f-name-e' });
  const dom = h('input', { id:'f-dom', class:'input', dir:'ltr', maxlength:253, autocomplete:'off', inputmode:'url', autocapitalize:'none', spellcheck:'false', value:s.domain, placeholder:'example.com', 'aria-describedby':'f-dom-h f-dom-e f-dom-hint' });
  const form = h('form', { class:'stack', novalidate:true },
    h('p', { class:'raw', dir:'ltr', text:s.id }),
    field('f-name', t('f_name'), name, t('f_name_h')), field('f-dom', t('f_dom'), dom, t('f_dom_h')),
    h('p', { class:'hint', id:'f-dom-hint' }, ico('info'), t('f_dom_hint')),
    h('div', { class:'dlg-f' }, h('button', { class:'btn btn-secondary', type:'button', 'data-close':'', text:t('cancel') }), h('button', { class:'btn btn-primary', type:'submit', text:t('save') })));
  const bad = (i, msg) => { const e = $(`#${i.id}-e`); e.hidden = !msg; if (msg) e.lastChild.textContent = msg; i.setAttribute('aria-invalid', String(!!msg)); return !!msg; };
  form.onsubmit = ev => { ev.preventDefault();
    const n = name.value.trim(), d = dom.value.trim().toLowerCase();
    const b1 = bad(name, n.length > 80 ? t('e_name') : ''), b2 = bad(dom, d.length > 253 ? t('e_dom_len') : d && !DOM.test(d) ? t('e_dom') : '');
    if (b1 || b2) return (b1 ? name : dom).focus();
    s.name = n; if (d !== s.domain) s.pending = true; s.domain = d; dlg.close(); render(); toast(t('saved')); };
  openDlg(t('d_title'), form); name.focus();
}
function toast(m) { const e = $('#toast'); e.textContent = m; e.hidden = false; setTimeout(() => { e.hidden = true; }, 2500); }

document.addEventListener('click', ev => {
  const g = a => ev.target.closest(`[${a}]`);
  if (g('data-close')) return dlg.close();
  const k = g('data-key'), e = g('data-edit'), x = g('data-tx'), r = g('data-retry');
  if (k) { S.open[k.dataset.key] = !S.open[k.dataset.key]; render(); $(`[data-key="${k.dataset.key}"]`).focus(); }
  else if (e) editDlg(SUBS.find(s => s.id === e.dataset.edit));
  else if (x) openDlg(t('tx_title'), h('p', { class:'muted', text:t('tx_stub') }), h('div', { class:'dlg-f' }, h('button', { class:'btn btn-secondary', type:'button', 'data-close':'', text:t('close') })));
  else if (r) { S.state = 'normal'; render(); }
});
render();
