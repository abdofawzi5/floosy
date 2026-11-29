// Prototype only. DOM via createElement/textContent (no innerHTML), as the real build must. All merchants and amounts are made up.
const NS = 'http://www.w3.org/2000/svg';
const P = { chev:'m9 18 6-6-6-6', x:'M18 6 6 18M6 6l12 12', check:'M20 6 9 17l-5-5', warn:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  info:'M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', layers:'m12 2 10 5-10 5L2 7zM2 17l10 5 10-5M2 12l10 5 10-5', search:'M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z' };
const ico = (n, cls = '') => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', ('i ' + cls).trim()); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[n]); s.append(p); return s; };
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s);

const T = {
 en: { title:'Review', sub:'Sort each merchant once. Its past and future charges follow.', sel_all:'Select all', n_sel:'{n} selected', assign_sel:'Assign to selected', clear:'Clear',
  assign:'Assign', pick:'Choose a category', choose:'Choose…', charges:'{n} charges', charge1:'1 charge', last_seen:'last seen {d}', example:'Example message',
  m_one:'1 merchant', m_other:'{n} merchants', assign_g:'Assign {n} merchants', grp_of:'Group {w}: {n} merchants', show:'Show merchants', hide:'Hide merchants',
  rule_on:'Also make a rule', pattern:'When the merchant contains', rule_help:'Future merchants matching this get the category automatically.',
  match_all:'Matches all {n} merchants here.', match_some:'Matches {k} of {n} merchants here.', outside:'Also matches {k} other merchant(s) not in this group: {list}. They get the category too.',
  e_empty:'Enter some text to match.', e_re:'That pattern is not valid.', e_miss:'Does not match: {list}. Assign those first, or change the pattern.', more:'and {n} more',
  rule_saved_chip:'Rule saved', rule_saved_help:'The rule is saved. Assign again to finish the group.',
  assigned:'{n} merchants assigned to {c}.', rule_saved:'Rule saved. {n} merchants assigned to {c}.', also:'{k} other merchants matched the rule too.', assigned1:'{m} assigned to {c}.',
  fail:'Couldn’t save. Try again.', partial:'Rule saved, but the merchants were not assigned. Press Assign again.',
  empty:'All caught up', empty_b:'Every merchant has a category.', err:'Could not load the merchants.', retry:'Try again', loading:'Loading',
  cb_search:'Search', cb_none:'No matches', cb_none_b:'Try another word.', cb_close:'Close', cb_clear:'Clear',
  s_normal:'Loaded', s_loading:'Loading', s_empty:'Empty', s_error:'Error', f_ok:'Save works', f_all:'Save fails', f_part:'Rule ok, assign fails', reset:'Reset', theme_l:'Light', theme_d:'Dark', egp:'EGP' },
 ar: { title:'المراجعة', sub:'رتّب كل تاجر مرة واحدة. تتبعه رسومه السابقة والمقبلة.', sel_all:'تحديد الكل', n_sel:'{n} محدد', assign_sel:'تعيين للمحدد', clear:'مسح',
  assign:'تعيين', pick:'اختر تصنيفًا', choose:'اختر…', charges:'{n} رسوم', charge1:'رسم واحد', last_seen:'آخر ظهور {d}', example:'رسالة نموذجية',
  m_one:'تاجر واحد', m_two:'تاجران', m_few:'{n} تجار', m_many:'{n} تاجرًا', m_other:'{n} تاجر', assign_g:'تعيين {n} تجار', assign_g2:'تعيين التاجرين', assign_g_many:'تعيين {n} تاجرًا',
  grp_of:'مجموعة {w}: {n}', show:'عرض التجار', hide:'إخفاء التجار',
  rule_on:'أنشئ قاعدة أيضًا', pattern:'عندما يحتوي التاجر على', rule_help:'التجار المطابقون مستقبلًا يحصلون على التصنيف تلقائيًا.',
  match_all:'تطابق كل التجار هنا ({n}).', match_some:'تطابق {k} من {n} تجار هنا.', outside:'تطابق أيضًا {k} من التجار خارج هذه المجموعة: {list}. سيحصلون على التصنيف أيضًا.',
  e_empty:'اكتب نصًا للمطابقة.', e_re:'النمط غير صالح.', e_miss:'لا تطابق: {list}. عيّنها أولًا أو غيّر النمط.', more:'و{n} آخرين',
  rule_saved_chip:'تم حفظ القاعدة', rule_saved_help:'تم حفظ القاعدة. اضغط تعيين مرة أخرى لإكمال المجموعة.',
  assigned:'تم تعيين {n} إلى {c}.', rule_saved:'تم حفظ القاعدة. تم تعيين {n} إلى {c}.', also:'طابقت القاعدة {k} من التجار الآخرين أيضًا.', assigned1:'تم تعيين {m} إلى {c}.',
  fail:'تعذّر الحفظ. حاول مرة أخرى.', partial:'تم حفظ القاعدة لكن لم يُعيَّن التجار. اضغط تعيين مرة أخرى.',
  empty:'لا شيء متبقٍ', empty_b:'لكل تاجر تصنيف.', err:'تعذّر تحميل التجار.', retry:'حاول مرة أخرى', loading:'جارٍ التحميل',
  cb_search:'بحث', cb_none:'لا نتائج', cb_none_b:'جرّب كلمة أخرى.', cb_close:'إغلاق', cb_clear:'مسح',
  s_normal:'محمّل', s_loading:'جارٍ التحميل', s_empty:'فارغ', s_error:'خطأ', f_ok:'الحفظ ينجح', f_all:'الحفظ يفشل', f_part:'القاعدة تنجح والتعيين يفشل', reset:'إعادة ضبط', theme_l:'فاتح', theme_d:'داكن', egp:'ج.م' },
};
const S = { lang:'en', theme:null, state:'normal', fail:'ok', items:[], sel:new Set(), open:new Set(), gpick:{}, rule:{}, pick:{}, bulk:'', toastT:0 };
const fmt = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, x) => v[x]);
const t = (k, v) => fmt(T[S.lang][k] ?? T.en[k], v);
// Arabic: dual and few/many forms; English: one/other. Build uses Intl.PluralRules the same way.
const plural = n => { if (S.lang === 'en') return n === 1 ? t('m_one') : t('m_other', { n });
  const c = new Intl.PluralRules('ar').select(n); return c === 'one' ? t('m_one') : c === 'two' ? t('m_two') : c === 'few' ? t('m_few', { n }) : t('m_many', { n }); };
const assignG = n => S.lang === 'en' ? t('assign_g', { n }) : n === 2 ? t('assign_g2') : n <= 10 ? t('assign_g', { n }) : t('assign_g_many', { n });
const num = n => new Intl.NumberFormat(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { minimumFractionDigits:2, maximumFractionDigits:2 }).format(n);
const amt = n => { const b = h('bdi', { dir:'ltr' }, num(n)); return h('span', { class:'amt' }, ...(S.lang === 'ar' ? [b, ' ', t('egp')] : [t('egp'), ' ', b])); };
const dt = d => new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-EG' : 'en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }).format(new Date(d + 'T00:00:00Z'));
const cnt = n => n === 1 ? t('charge1') : t('charges', { n });

const CATS = [['groceries','Groceries','بقالة',1],['dining','Dining','مطاعم',2],['subs','Subscriptions','اشتراكات',3],['health','Health','صحة',4],['transport','Transport','مواصلات',5],
  ['shopping','Shopping','تسوق',6],['utilities','Utilities','فواتير',7],['fun','Entertainment','ترفيه',8],['other','Other','أخرى',9]].map(([id, en, ar, n]) => ({ id, en, ar, c:`var(--pal-${n})` }));
const catName = id => { const c = CATS.find(x => x.id === id); return S.lang === 'ar' ? c.ar : c.en; };

// Made-up data only.
const SEED = [
 { id:'STREAMLY*MONTHLY 8814', n:3, total:540, last:'2026-11-20', sms:'Card purchase STREAMLY*MONTHLY 8814 for EGP 180.00' },
 { id:'STREAMLY.COM CAIRO 22', n:2, total:360, last:'2026-11-12', sms:'Card purchase STREAMLY.COM CAIRO 22 for EGP 180.00' },
 { id:'PAYPAL *STREAMLY', n:1, total:75, last:'2026-10-30', sms:'Card purchase PAYPAL *STREAMLY for EGP 75.00' },
 { id:'SQ *CORNER CAFE 112', n:4, total:420, last:'2026-11-26', sms:'Card purchase SQ *CORNER CAFE 112 for EGP 105.00' },
 { id:'CORNER CAFE NASR CITY', n:2, total:210, last:'2026-11-02', sms:'Card purchase CORNER CAFE NASR CITY for EGP 105.00' },
 { id:'CORNER PHARMACY 07', n:1, total:315, last:'2026-11-15', sms:'Card purchase CORNER PHARMACY 07 for EGP 315.00' },
 { id:'صيدلية النور 3', n:2, total:190, last:'2026-11-18', sms:'Card purchase صيدلية النور 3 for EGP 95.00' },
 { id:'صيدلية النور - المعادي', n:1, total:60, last:'2026-11-05', sms:'Card purchase صيدلية النور - المعادي for EGP 60.00' },
 { id:'STREAMING HUB 9', n:1, total:99, last:'2026-11-09', sms:'Card purchase STREAMING HUB 9 for EGP 99.00' },
 { id:'GREENLEAF GROCER', n:6, total:870, last:'2026-11-27', sms:'Card purchase GREENLEAF GROCER for EGP 145.00' },
 { id:'FUELPOINT 5521', n:3, total:600, last:'2026-11-24', sms:'Card purchase FUELPOINT 5521 for EGP 200.00' },
 { id:'AB 12', n:1, total:35, last:'2026-11-01', sms:'Card purchase AB 12 for EGP 35.00' },
];

// ---- grouping rule (the real build uses the same logic, see DESIGN.md) ----
const PREFIX = /^(PAYPAL|SQ|SP|GOOGLE)\s*\*\s*/i;
const SKIP = new Set(['WWW', 'HTTP', 'HTTPS', 'COM', 'THE']);                       // taken out, next word is used
const BLOCK = new Set(['SHOP', 'STORE', 'MARKET', 'MALL', 'PAY', 'PAYMENT', 'ONLINE', 'BANK', 'ATM', 'POS', 'EGYPT', 'CAIRO', 'GIZA']); // generic: merchant stays single
function keyOf(id) {
  const words = id.replace(PREFIX, '').toUpperCase().replace(/[\p{N}\p{P}\p{S}_]+/gu, ' ').split(/\s+/);
  const w = words.find(x => [...x].length >= 3 && !SKIP.has(x));
  return w && !BLOCK.has(w) ? w : '';
}
const title = w => /^[A-Z]+$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w;
function split(items) {
  const by = new Map();
  for (const r of items) { const k = keyOf(r.id); if (k) (by.get(k) || by.set(k, []).get(k)).push(r); }
  const groups = [...by].filter(([, m]) => m.length >= 2).map(([k, m]) => ({ k, m, charges:m.reduce((a, x) => a + x.n, 0), total:m.reduce((a, x) => a + x.total, 0) })).sort((a, b) => b.total - a.total);
  const inG = new Set(groups.flatMap(g => g.m.map(x => x.id)));
  return { groups, singles: items.filter(r => !inG.has(r.id)) };
}
// rule test: same semantics as rule_category(): contains (case-insensitive) or `re:` regex. Postgres regex is POSIX; JS approximates it.
function matcher(p) { if (p.startsWith('re:')) { const re = new RegExp(p.slice(3), 'i'); return id => re.test(id); } const u = p.toUpperCase(); return id => id.toUpperCase().includes(u); }

function toast(m) { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(S.toastT); S.toastT = setTimeout(() => { e.hidden = true; }, 3500); }
const need = el => { el.setAttribute('aria-invalid', 'true'); el.focus(); };

// ---- shared combobox (063): select-only below 8 options, searchable above. Trimmed copy for the prototype. ----
let cbSeq = 0;
function combo(value, onPick, label) {
  const id = 'cb' + (++cbSeq); let cur = value, hi = -1, q = '';
  const norm = s => s.toLowerCase();
  const vis = () => CATS.filter(c => !q || norm(c.en + ' ' + c.ar).includes(norm(q)));
  const lead = c => { const d = h('span', { class:'cbdot' }); d.style.setProperty('--c', c.c); return d; };
  const trig = h('button', { type:'button', class:'input cb-t', role:'combobox', 'aria-haspopup':'listbox', 'aria-expanded':'false', 'aria-controls':id + '-lb' });
  const tl = h('span', { class:'cb-lead' }), tv = h('span', { class:'cb-v' });
  trig.append(tl, tv, ico('chev', 'cb-chev'));
  const input = h('input', { class:'input', type:'text', role:'combobox', 'aria-autocomplete':'list', 'aria-expanded':'true', 'aria-controls':id + '-lb', 'aria-label':`${t('cb_search')} ${label}`, autocomplete:'off', spellcheck:'false', placeholder:t('cb_search') });
  const list = h('ul', { class:'cb-l', role:'listbox', id:id + '-lb', 'aria-label':label });
  const none = h('div', { class:'cb-none', hidden:true }, ico('search'), h('div', {}, h('strong', { text:t('cb_none') }), h('br'), h('span', { class:'small muted', text:t('cb_none_b') })));
  const closeB = h('button', { type:'button', class:'icon-btn', 'aria-label':t('cb_close') }, ico('x'));
  const scrim = h('div', { class:'cb-sc' });
  const panel = h('div', { class:'cb-p', hidden:true }, h('div', { class:'cb-hd' }, h('span', { class:'cb-grab', 'aria-hidden':'true' }), h('strong', { text:label }), closeB), h('div', { class:'cb-s' }, ico('search'), input), list, none);
  const box = h('div', { class:'cb' }, trig, scrim, panel);
  const show = () => { const c = CATS.find(x => x.id === cur); tl.replaceChildren(...(c ? [lead(c)] : [])); tv.textContent = c ? (S.lang === 'ar' ? c.ar : c.en) : t('choose'); tv.className = 'cb-v' + (c ? '' : ' ph');
    trig.setAttribute('aria-label', `${label}: ${tv.textContent}`); };
  const fill = () => { const v = vis(); list.replaceChildren(...v.map((c, i) => { const o = h('li', { role:'option', id:`${id}-o${i}`, class:'cb-o', 'aria-selected':String(c.id === cur) }, lead(c), h('span', { class:'cb-ot', text:S.lang === 'ar' ? c.ar : c.en }), c.id === cur && ico('check', 'cb-ck'));
      if (i === hi) o.setAttribute('data-hi', ''); o.onclick = () => pickAt(c); return o; })); none.hidden = v.length > 0; input.setAttribute('aria-activedescendant', hi >= 0 ? `${id}-o${hi}` : ''); };
  const pickAt = c => { cur = c.id; trig.removeAttribute('aria-invalid'); show(); close(true); onPick(cur); };
  const open = () => { q = ''; input.value = ''; hi = Math.max(0, vis().findIndex(c => c.id === cur)); fill(); box.setAttribute('data-open', ''); panel.hidden = false; trig.setAttribute('aria-expanded', 'true'); input.focus(); };
  const close = back => { box.removeAttribute('data-open'); panel.hidden = true; trig.setAttribute('aria-expanded', 'false'); if (back) trig.focus(); };
  trig.onclick = () => (panel.hidden ? open() : close(true));
  trig.onkeydown = e => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); open(); } };
  scrim.onclick = () => close(true); closeB.onclick = () => close(true);
  input.oninput = () => { q = input.value; hi = 0; fill(); };
  input.onkeydown = e => { const v = vis();
    if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(v.length - 1, hi + 1); fill(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); fill(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (v[hi]) pickAt(v[hi]); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close(false); };
  document.addEventListener('click', e => { if (!panel.hidden && !box.contains(e.target)) close(false); });
  show();
  return { box, trig, get value() { return cur; } };
}

// ---- writes (simulated) ----
let busy = false;
function commit(ids, cat, extra) { const drop = new Set([...ids, ...(extra || [])]); S.items = S.items.filter(r => !drop.has(r.id)); drop.forEach(i => S.sel.delete(i)); render(); }
function save(ids, cat, { rule, outside = [] } = {}) {
  if (busy) return; busy = true;
  setTimeout(() => { busy = false;
    if (S.fail === 'all') return toast(t('fail'));
    if (rule && S.fail === 'part') { S.rule[rule.k].saved = true; render(); return toast(t('partial')); }
    const c = catName(cat);
    if (rule) { commit(ids, cat, outside.map(r => r.id)); toast(t('rule_saved', { n:ids.length, c }) + (outside.length ? ' ' + t('also', { k:outside.length }) : '')); }
    else commit(ids, cat), toast(ids.length === 1 ? t('assigned1', { m:ids[0], c }) : t('assigned', { n:ids.length, c }));
  }, 250);
}

// ---- UI ----
function stats(r) { return h('p', { class:'stats' }, h('span', { text:cnt(r.n) }), h('span', {}, amt(r.total)), h('span', { text:t('last_seen', { d:dt(r.last) }) })); }
function check(r, redraw) { return h('label', { class:'chk' }, Object.assign(h('input', { type:'checkbox', 'aria-label':r.id, id:'c-' + btoa(unescape(encodeURIComponent(r.id))).replace(/=/g, '') }), { checked:S.sel.has(r.id), onchange: e => { e.target.checked ? S.sel.add(r.id) : S.sel.delete(r.id); redraw(e.target.id); } })); }

function card(r) {
  const cb = combo(S.pick[r.id] || '', v => { S.pick[r.id] = v; }, t('pick'));
  const go = h('button', { class:'btn btn-primary', type:'button', text:t('assign') });
  go.onclick = () => cb.value ? save([r.id], cb.value) : need(cb.trig);
  return h('article', { class:'card rv' },
    h('div', { class:'head' }, check(r, render), h('div', {}, h('h3', { class:'merch nm', dir:'ltr', text:r.id }), stats(r))),
    h('details', {}, h('summary', { text:t('example') }), h('p', { text:r.sms })),
    h('div', { class:'acts' }, cb.box, go));
}

function group(g) {
  const st = S.rule[g.k] || (S.rule[g.k] = { on:true, pat:title(g.k).toUpperCase(), saved:false });
  const open = S.open.has(g.k), ids = g.m.map(r => r.id), nSel = ids.filter(i => S.sel.has(i)).length;
  const gcb = combo(S.gpick[g.k] || '', v => { S.gpick[g.k] = v; }, t('pick'));
  const head = h('button', { class:'grp-main', type:'button', 'aria-expanded':String(open), 'aria-controls':'m-' + cssId(g.k), 'aria-label':'' },
    h('span', { class:'cico', 'aria-hidden':'true' }, ico('layers')),
    h('span', { class:'l' }, h('strong', { class:'nm', dir:'auto', text:title(g.k) }), h('span', { class:'stats small muted' }, h('span', { text:`${plural(g.m.length)} · ${cnt(g.charges)}` }), h('span', {}, amt(g.total)))),
    h('span', { class:'chev' }, ico('chev')));
  head.setAttribute('aria-label', `${title(g.k)}, ${plural(g.m.length)}, ${cnt(g.charges)}. ${open ? t('hide') : t('show')}`);
  head.onclick = () => { open ? S.open.delete(g.k) : S.open.add(g.k); render(); $(`[aria-controls="m-${cssId(g.k)}"]`).focus(); };
  const all = Object.assign(h('input', { type:'checkbox', id:'g-' + cssId(g.k), 'aria-label':t('grp_of', { w:title(g.k), n:g.m.length }) }), { checked:nSel === ids.length, indeterminate:nSel > 0 && nSel < ids.length,
    onchange: e => { ids.forEach(i => (e.target.checked ? S.sel.add(i) : S.sel.delete(i))); render(e.target.id); } });
  // rule block
  const on = Object.assign(h('input', { type:'checkbox', id:'ro-' + cssId(g.k), 'aria-describedby':'rh-' + cssId(g.k), disabled:st.saved }), { checked:st.on && !st.saved });
  const pat = h('input', { id:'rp-' + cssId(g.k), class:'input', dir:'ltr', maxlength:80, autocomplete:'off', spellcheck:'false', value:st.pat, 'aria-describedby':'rh-' + cssId(g.k) + ' rs-' + cssId(g.k) + ' re-' + cssId(g.k) });
  pat.disabled = !on.checked || st.saved;
  const help = h('span', { class:'help', id:'rh-' + cssId(g.k), text:st.saved ? t('rule_saved_help') : t('rule_help') });
  const err = h('span', { class:'err', id:'re-' + cssId(g.k), role:'alert', hidden:true }, ico('warn'), h('span'));
  const status = h('div', { id:'rs-' + cssId(g.k), 'aria-live':'polite' });
  const outsideOf = p => { try { const m = matcher(p); return S.items.filter(r => !ids.includes(r.id) && m(r.id)); } catch { return []; } };
  const live = () => { status.replaceChildren(); const p = pat.value.trim(); if (!on.checked || !p) return;
    let m; try { m = matcher(p); } catch { return; }
    const hit = ids.filter(i => m(i)).length, out = outsideOf(p);
    status.append(h('p', { class:'line' }, ico(hit === ids.length ? 'check' : 'warn'), hit === ids.length ? t('match_all', { n:ids.length }) : t('match_some', { k:hit, n:ids.length })));
    if (out.length) status.append(h('p', { class:'line warn' }, ico('info'), t('outside', { k:out.length, list:out.slice(0, 3).map(r => r.id).join(', ') }).replace('merchant(s)', out.length === 1 ? 'merchant' : 'merchants'))); };
  const setErr = msg => { err.hidden = !msg; if (msg) err.lastChild.textContent = msg; pat.setAttribute('aria-invalid', String(!!msg)); };
  on.onchange = () => { st.on = on.checked; pat.disabled = !on.checked; setErr(''); live(); };
  pat.oninput = () => { st.pat = pat.value; setErr(''); live(); }; live();
  const validate = () => { const p = pat.value.trim(); if (!p) return t('e_empty'); let m; try { m = matcher(p); } catch { return t('e_re'); }
    const miss = ids.filter(i => !m(i)); if (!miss.length) return '';
    return t('e_miss', { list:miss.slice(0, 3).join(', ') + (miss.length > 3 ? ' ' + t('more', { n:miss.length - 3 }) : '') }); };
  const go = h('button', { class:'btn btn-primary', type:'button', text:assignG(ids.length) });
  go.onclick = () => {
    if (!gcb.value) return need(gcb.trig);
    const useRule = on.checked && !st.saved;
    if (useRule) { const e = validate(); if (e) { setErr(e); return pat.focus(); }
      save(ids, gcb.value, { rule:{ k:g.k }, outside:outsideOf(pat.value.trim()) }); }
    else save(ids, gcb.value); };
  const members = h('div', { class:'grp-members', id:'m-' + cssId(g.k), hidden:!open }, ...(open ? g.m.map(card) : []));
  return h('article', { class:'card rv grp', 'aria-label':title(g.k) },
    h('div', { class:'grp-h' }, h('label', { class:'chk' }, all), head),
    h('div', { class:'acts' }, gcb.box, go),
    h('div', { class:'grp-rule' },
      h('label', { class:'on', for:on.id }, on, h('span', { text:t('rule_on') }), st.saved && h('span', { class:'chip ok' }, ico('check'), t('rule_saved_chip'))),
      h('div', { class:'field' }, h('label', { for:pat.id, text:t('pattern') }), pat, help, err), status),
    members);
}
const cssId = k => [...k].map(c => c.charCodeAt(0).toString(36)).join('');

function bulkBar() {
  const c = combo(S.bulk, v => { S.bulk = v; }, t('pick')), n = t('n_sel', { n:S.sel.size });
  const go = h('button', { class:'btn btn-primary', type:'button', text:t('assign_sel') });
  go.onclick = () => c.value ? save([...S.sel], c.value) : need(c.trig);
  const clr = h('button', { class:'btn btn-ghost', type:'button', text:t('clear') }); clr.onclick = () => { S.sel.clear(); render(); };
  return h('div', { class:'bulk', role:'region', 'aria-label':n }, h('strong', { text:n }), h('div', { class:'pickwrap' }, c.box), go, clr);
}

function render(keep) {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  if (S.theme) document.documentElement.dataset.theme = S.theme;
  const main = $('#main'), head = h('div', { class:'page-h' }, h('h1', { text:t('title') }));
  if (S.state === 'loading') main.replaceChildren(head, h('div', { class:'stack', role:'status', 'aria-label':t('loading') }, h('div', { class:'skel' }), h('div', { class:'skel' }), h('div', { class:'skel' })));
  else if (S.state === 'error') main.replaceChildren(head, h('div', { class:'notice err', role:'alert' }, ico('warn'), h('p', { class:'grow', text:t('err') }), h('button', { class:'btn btn-secondary', type:'button', id:'retry', text:t('retry') })));
  else if (S.state === 'empty' || !S.items.length) main.replaceChildren(head, h('div', { class:'empty' }, h('div', { class:'ill' }, ico('check')), h('strong', { text:t('empty') }), h('p', { class:'muted', text:t('empty_b') })));
  else {
    const { groups, singles } = split(S.items);
    const all = Object.assign(h('input', { type:'checkbox', id:'rv-all' }), { checked:S.sel.size === S.items.length, indeterminate:S.sel.size > 0 && S.sel.size < S.items.length,
      onchange: e => { S.items.forEach(r => (e.target.checked ? S.sel.add(r.id) : S.sel.delete(r.id))); render('rv-all'); } });
    main.replaceChildren(head, h('p', { class:'muted rv-sub', text:t('sub') }), h('div', { class:'row rv-all' }, h('label', {}, all, h('span', { text:t('sel_all') }))),
      S.sel.size ? bulkBar() : null, h('div', { class:'stack' }, ...groups.map(group), ...singles.map(card)));
  }
  if (typeof keep === 'string') document.getElementById(keep)?.focus();
  seg('#pb-lang', [['en', 'EN'], ['ar', 'ع']], S.lang, v => { S.lang = v; render(); });
  seg('#pb-theme', [['light', t('theme_l')], ['dark', t('theme_d')]], S.theme, v => { S.theme = v; render(); });
  seg('#pb-state', ['normal', 'loading', 'empty', 'error'].map(k => [k, t('s_' + k)]), S.state, v => { S.state = v; render(); });
  seg('#pb-fail', [['ok', t('f_ok')], ['all', t('f_all')], ['part', t('f_part')]], S.fail, v => { S.fail = v; render(); });
  $('#pb-reset').textContent = t('reset');
}
function seg(sel, opts, cur, on) { $(sel).replaceChildren(...opts.map(([v, l]) => { const b = h('button', { type:'button', 'aria-pressed':String(v === cur), text:l }); b.onclick = () => on(v); return b; })); }
function reset() { S.items = SEED.map(r => ({ ...r })); S.sel.clear(); S.open.clear(); S.gpick = {}; S.rule = {}; S.pick = {}; S.bulk = ''; S.state = 'normal'; render(); }
$('#pb-reset').onclick = reset;
document.addEventListener('click', e => { if (e.target.closest('#retry')) { S.state = 'normal'; render(); } });
reset();
