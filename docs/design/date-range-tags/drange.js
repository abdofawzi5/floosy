// Prototype only. DOM via createElement/textContent (no innerHTML), as the real build must. Made-up data only.
const NS = 'http://www.w3.org/2000/svg';
const P = { warn:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', x:'M18 6 6 18M6 6l12 12', check:'M20 6 9 17l-5-5',
  tag:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01', cal:'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  info:'M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', cart:'M3 4h2l2.4 11h10.2L20 7H6.5M9 20h.01M17 20h.01', plus:'M12 5v14M5 12h14', edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' };
const ico = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[n]); s.append(p); return s; };
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) { if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s);

const TODAY = '2026-11-29';
const T = {
  en: { title:'Settings', tabs:['View','Categories','Tags','Rates','Features'], tablist:'Settings sections', tags:'Tags', tags_h:'Group spending across categories, such as Work or Trip. A transaction can have many tags.',
    add:'Add tag', edit:'Edit', on:'On', off:'Off', name_en:'Name (English)', name_ar:'Name (Arabic)', dates:'Dates (optional)', dates_h:'For a trip or event. Leave both empty for an ordinary tag.',
    from:'From', to:'To', clear:'Clear dates', save:'Save', cancel:'Cancel', saving:'Saving…', close:'Close', add_t:'Add tag', edit_t:'Edit tag',
    one_missing:'Add both dates, or clear them.', bad_order:'The end date is before the start date.', bad_date:'Enter a valid date.', save_err:'Couldn’t save the tag. Your changes are still here.',
    overlap:'These dates overlap “{n}” ({r}). That’s fine: a purchase can carry both tags.', outside:'{n} tagged transactions fall outside these dates. They keep the tag.', outside1:'1 tagged transaction falls outside these dates. It keeps the tag.',
    single:'One day only.', days:'{n} days', upcoming:'Upcoming', now:'Now', past:'Past', txn:'{n} transactions', txn1:'1 transaction', no_dates:'No dates', saved:'Tag saved.', added:'Tag added.',
    empty_t:'No tags yet', empty_b:'Add one to group spending across categories. Give it dates for a trip or event.', load_err:'Couldn’t load your tags.', retry:'Try again',
    flag_off:'Trip tags is off. Tags work as plain tags and dates are hidden. Your saved dates are kept. Turn it on under Features.', open_feat:'Open Features',
    txs:'Transactions', day:'Sat 7 Nov', out:'Outside dates', out_l:'{n}, outside its dates', in_l:'{n}, {r}', tx_t:'Transaction', tx_tags:'Tags', tx_sugg:'This purchase falls within “{n}” ({r}).', tx_add:'Add “{n}”', tx_rm:'Remove “{n}”',
    tx_date:'Date', done:'Done', tx_added:'Tag added to the transaction.',
    s_ok:'Loaded', s_empty:'Empty', s_loading:'Loading', s_err:'Load error', f_ok:'Saves OK', f_fail:'Next save fails', v_set:'Settings > Tags', v_tx:'Transactions', fl_on:'Flag on', fl_off:'Flag off', w_full:'Full', w_375:'375 px', light:'Light', dark:'Dark' },
  ar: { title:'الإعدادات', tabs:['العرض','الفئات','الوسوم','الأسعار','الميزات'], tablist:'أقسام الإعدادات', tags:'الوسوم', tags_h:'اجمع المصروفات عبر التصنيفات، مثل العمل أو الرحلة. يمكن أن يحمل المعاملة الواحدة عدة وسوم.',
    add:'إضافة وسم', edit:'تعديل', on:'مفعّل', off:'متوقف', name_en:'الاسم (إنجليزي)', name_ar:'الاسم (عربي)', dates:'التواريخ (اختياري)', dates_h:'لرحلة أو مناسبة. اترك الحقلين فارغين للوسم العادي.',
    from:'من', to:'إلى', clear:'مسح التواريخ', save:'حفظ', cancel:'إلغاء', saving:'جارٍ الحفظ…', close:'إغلاق', add_t:'إضافة وسم', edit_t:'تعديل الوسم',
    one_missing:'أضف التاريخين معًا، أو امسحهما.', bad_order:'تاريخ النهاية قبل تاريخ البداية.', bad_date:'أدخل تاريخًا صحيحًا.', save_err:'تعذّر حفظ الوسم. تغييراتك ما زالت هنا.',
    overlap:'هذه التواريخ تتقاطع مع «{n}» ({r}). لا مشكلة: يمكن للمشتريات أن تحمل الوسمين.', outside:'{n} معاملات موسومة خارج هذه التواريخ. تحتفظ بالوسم.', outside1:'معاملة موسومة واحدة خارج هذه التواريخ. تحتفظ بالوسم.',
    single:'يوم واحد فقط.', days:'{n} أيام', upcoming:'قادم', now:'الآن', past:'منتهٍ', txn:'{n} معاملات', txn1:'معاملة واحدة', no_dates:'بدون تواريخ', saved:'تم حفظ الوسم.', added:'تمت إضافة الوسم.',
    empty_t:'لا توجد وسوم بعد', empty_b:'أضف وسمًا لتجميع المصروفات عبر التصنيفات. أعطه تواريخ لرحلة أو مناسبة.', load_err:'تعذّر تحميل الوسوم.', retry:'حاول مرة أخرى',
    flag_off:'وسوم الرحلات متوقفة. تعمل الوسوم كوسوم عادية وتُخفى التواريخ. تواريخك المحفوظة باقية. فعّلها من «الميزات».', open_feat:'فتح الميزات',
    txs:'المعاملات', day:'السبت 7 نوفمبر', out:'خارج التواريخ', out_l:'{n}، خارج تواريخه', in_l:'{n}، {r}', tx_t:'المعاملة', tx_tags:'الوسوم', tx_sugg:'هذه المشتريات ضمن «{n}» ({r}).', tx_add:'إضافة «{n}»', tx_rm:'إزالة «{n}»',
    tx_date:'التاريخ', done:'تم', tx_added:'أُضيف الوسم إلى المعاملة.',
    s_ok:'محمّل', s_empty:'فارغ', s_loading:'جارٍ التحميل', s_err:'خطأ تحميل', f_ok:'الحفظ ينجح', f_fail:'الحفظ التالي يفشل', v_set:'الإعدادات > الوسوم', v_tx:'المعاملات', fl_on:'الميزة مفعّلة', fl_off:'الميزة متوقفة', w_full:'كامل', w_375:'375 px', light:'فاتح', dark:'داكن' },
};
const S = { lang:'en', theme:null, narrow:false, view:'set', flag:true, state:'ok', fail:false, dlg:null };
const t = (k, v = {}) => T[S.lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);

const tags = [
  { id:1, en:'Dubai trip', ar:'رحلة دبي', c:'c1', start:'2026-11-05', end:'2026-11-10', on:true },
  { id:2, en:'Friend’s wedding', ar:'زفاف صديق', c:'c4', start:'2026-11-08', end:'2026-11-09', on:true },
  { id:3, en:'Sinai camp', ar:'مخيم سيناء', c:'c2', start:'2026-11-27', end:'2026-12-01', on:true },
  { id:4, en:'Cairo weekend', ar:'عطلة القاهرة', c:'c3', start:'2026-12-04', end:'2026-12-06', on:true },
  { id:5, en:'Work', ar:'العمل', c:'c1', start:null, end:null, on:true },
];
const txs = [
  { id:1, n:'Airport Cafe', cat:'Food', d:'2026-11-07', a:'-85.00', tags:[1] },
  { id:2, n:'Metro Taxi', cat:'Transport', d:'2026-11-07', a:'-40.00', tags:[1] },
  { id:3, n:'Gift Shop', cat:'Shopping', d:'2026-11-07', a:'-320.00', tags:[1, 2] },
  { id:4, n:'Hotel Lobby Bar', cat:'Food', d:'2026-11-12', a:'-150.00', tags:[1] },
  { id:5, n:'Corner Pharmacy', cat:'Health', d:'2026-11-07', a:'-60.00', tags:[] },
];
const tagCount = id => txs.filter(x => x.tags.includes(id)).length;
const byId = id => tags.find(g => g.id === id);
const nm = g => S.lang === 'ar' ? g.ar : g.en;

// ----- dates (UTC, ISO strings) -----
const dt = s => new Date(s + 'T00:00:00Z');
const fmt = (a, b) => {
  const f = new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day:'numeric', month:'short', year: a.slice(0, 4) === TODAY.slice(0, 4) && b.slice(0, 4) === TODAY.slice(0, 4) ? undefined : 'numeric', timeZone:'UTC' });
  return a === b ? f.format(dt(a)) : f.formatRange(dt(a), dt(b));
};
const rangeEl = g => h('bdi', { class:'rng', text:fmt(g.start, g.end) });
const days = g => Math.round((dt(g.end) - dt(g.start)) / 864e5) + 1;
const status = g => TODAY < g.start ? 'upcoming' : TODAY > g.end ? 'past' : 'now';
const inRange = (g, d) => d >= g.start && d <= g.end;
const overlaps = (a, b, self) => tags.filter(g => g.id !== self && g.start && a <= g.end && b >= g.start);

function toast(m) { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(() => { e.hidden = true; }, 3500); }
function seg(id, opts, cur, on) { const el = $(id); el.replaceChildren(...opts.map(([v, l]) => h('button', { type:'button', 'aria-pressed':String(cur === v), text:l }))); [...el.children].forEach((b, i) => b.addEventListener('click', () => on(opts[i][0]))); }

// ----- shared tag chip: name, range icon when it has dates and the flag is on, warning when the transaction is outside -----
function tagChip(g, txDate) {
  const dated = S.flag && g.start, out = dated && txDate && !inRange(g, txDate);
  const label = out ? t('out_l', { n:nm(g) }) : dated ? t('in_l', { n:nm(g), r:fmt(g.start, g.end) }) : nm(g);
  return h('span', { class:`tg ${g.c}${out ? ' out' : ''}`, 'aria-label':label }, ico('tag'), h('span', { text:nm(g) }), dated && !out ? h('span', { class:'rg', 'aria-hidden':'true' }, ico('cal')) : null, out ? ico('warn') : null, out ? h('span', { class:'sr', text:t('out') }) : null);
}

// ----- Settings > Tags card -----
function tagRow(g) {
  const dated = S.flag && g.start, n = tagCount(g.id);
  return h('li', { class:'trow' + (g.on ? '' : ' off') },
    h('div', { class:'info' }, h('div', { class:'nm' }, h('span', { text:nm(g) }), dated ? h('span', { class:'chip ' + { now:'ok', upcoming:'info', past:'tint' }[status(g)], text:t(status(g)) }) : null),
      h('div', { class:'sub' }, dated ? h('span', {}, ico('cal'), ' ', rangeEl(g), ' · ', t(days(g) === 1 ? 'single' : 'days', { n:days(g) })) : null, h('span', { text:n === 1 ? t('txn1') : t('txn', { n }) }))),
    h('div', { class:'ctl' }, h('button', { class:'btn btn-secondary', type:'button', 'aria-label':`${t('edit')}: ${nm(g)}`, onclick:() => openDlg(g) }, ico('edit'), t('edit'))));
}
function tagsCard() {
  const body = S.state === 'loading' ? h('div', { 'aria-busy':'true' }, ...[0, 1, 2].map(() => h('div', { class:'skel' })))
    : S.state === 'err' ? h('div', { class:'notice err', role:'alert' }, ico('warn'), h('div', { class:'grow' }, t('load_err'), h('div', { class:'acts' }, h('button', { class:'btn btn-secondary', type:'button', text:t('retry'), onclick:() => { S.state = 'ok'; render(); } }))))
    : S.state === 'empty' ? h('div', { class:'empty' }, h('div', { class:'ill' }, ico('tag')), h('strong', { text:t('empty_t') }), h('p', { class:'muted', text:t('empty_b') }))
    : h('ul', { class:'slist' }, ...tags.map(tagRow));
  return h('section', { class:'card' }, h('div', { class:'card-h' }, h('h2', { text:t('tags') }), h('button', { class:'btn btn-primary', type:'button', onclick:() => openDlg(null) }, ico('plus'), t('add'))),
    h('p', { class:'help muted', text:t('tags_h') }), !S.flag ? h('div', { class:'notice info off-note', role:'note' }, ico('info'), h('div', { class:'grow' }, t('flag_off'), h('div', { class:'acts' }, h('a', { class:'btn btn-ghost', href:'#settings?tab=features', text:t('open_feat') })))) : null, body);
}
function settingsView() {
  const ids = ['view', 'categories', 'tags', 'rates', 'features'];
  return [h('h1', { text:t('title') }), h('div', { class:'tabbar' }, h('div', { class:'tablist', role:'tablist', 'aria-label':t('tablist') }, ...T[S.lang].tabs.map((l, i) => h('button', { class:'tab', role:'tab', id:'tab-' + ids[i], 'aria-selected':String(i === 2), tabindex:i === 2 ? '0' : '-1', text:l })))),
    h('div', { class:'tabpanel', role:'tabpanel', id:'panel-tags', 'aria-labelledby':'tab-tags', tabindex:'0' }, tagsCard())];
}

// ----- Transactions list -----
function txView() {
  const row = x => h('button', { class:'tx', type:'button', onclick:() => openTx(x) }, h('span', { class:'ic' }, ico('cart')),
    h('span', { class:'mid' }, h('span', { class:'n', text:x.n }), h('span', { class:'m', text:x.cat }), h('span', { class:'rowtags' }, ...x.tags.map(id => tagChip(byId(id), x.d)))),
    h('span', { class:'end' }, h('span', { class:'a loc', text:x.a + ' EGP' })));
  return [h('h1', { text:t('txs') }), h('div', { class:'day', text:t('day') }), h('div', { class:'stack' }, ...txs.slice(0, 3).concat(txs.slice(4)).map(row)), h('div', { class:'day', text:'Thu 12 Nov' }), h('div', { class:'stack' }, row(txs[3]))];
}

// ----- tag dialog -----
function openDlg(g) {
  const edit = !!g, d = h('dialog', { 'aria-labelledby':'dt' });
  const inEn = h('input', { id:'n-en', class:'input', dir:'ltr', lang:'en', maxlength:40, value:g?.en ?? '', autocomplete:'off' }), inAr = h('input', { id:'n-ar', class:'input', dir:'rtl', lang:'ar', maxlength:40, value:g?.ar ?? '', autocomplete:'off' });
  const from = h('input', { id:'d-from', class:'input', type:'date', value:g?.start ?? '', 'aria-describedby':'d-err d-live' }), to = h('input', { id:'d-to', class:'input', type:'date', value:g?.end ?? '', 'aria-describedby':'d-err d-live' });
  const err = h('div', { class:'err', id:'d-err', role:'alert', hidden:true }), live = h('div', { class:'live', id:'d-live', 'aria-live':'polite' }), saveErr = h('div', { class:'notice err', role:'alert', hidden:true }, ico('warn'), h('div', { class:'grow', text:t('save_err') }));
  const flagOn = S.flag; // flag off: the whole dates fieldset is not rendered
  const showErr = m => { err.replaceChildren(ico('warn'), m); err.hidden = !m; [from, to].forEach(i => i.setAttribute('aria-invalid', String(!!m))); };
  const validate = () => { const a = from.value, b = to.value; if (!a && !b) return ''; if (!a || !b) return t('one_missing'); if (isNaN(dt(a)) || isNaN(dt(b))) return t('bad_date'); if (b < a) return t('bad_order'); return ''; };
  const refresh = () => { to.min = from.value || ''; const m = validate(), a = from.value, b = to.value; showErr(from.value && to.value ? m : ''); const out = [];
    if (!m && a && b) { overlaps(a, b, g?.id).forEach(o => out.push(h('div', { class:'notice info', role:'note' }, ico('info'), h('div', { class:'grow', text:t('overlap', { n:nm(o), r:fmt(o.start, o.end) }) }))));
      const n = edit ? txs.filter(x => x.tags.includes(g.id) && (x.d < a || x.d > b)).length : 0; if (n) out.push(h('div', { class:'notice warn', role:'note' }, ico('warn'), h('div', { class:'grow', text:n === 1 ? t('outside1') : t('outside', { n }) }))); }
    live.replaceChildren(...out); };
  [from, to].forEach(i => i.addEventListener('input', refresh));
  const clear = h('button', { class:'btn btn-ghost', type:'button', text:t('clear'), onclick:() => { from.value = ''; to.value = ''; refresh(); from.focus(); } });
  const save = h('button', { class:'btn btn-primary', type:'button', text:t('save') });
  save.addEventListener('click', () => { saveErr.hidden = true; const m = flagOn ? validate() : ''; if (m) { showErr(m); (from.value ? to : from).focus(); return; }
    save.disabled = true; save.textContent = t('saving'); save.setAttribute('aria-busy', 'true');
    setTimeout(() => { save.disabled = false; save.textContent = t('save'); save.removeAttribute('aria-busy');
      if (S.fail) { saveErr.hidden = false; save.focus(); return; }
      const rec = g || { id:Date.now(), c:'c1', on:true }; rec.en = inEn.value || 'New tag'; rec.ar = inAr.value || rec.en; if (flagOn) { rec.start = from.value || null; rec.end = to.value || null; } if (!edit) tags.push(rec);
      d.close(); toast(t(edit ? 'saved' : 'added')); render(); }, 600); });
  const close = h('button', { class:'icon-btn', type:'button', 'aria-label':t('close'), onclick:() => d.close() }, ico('x'));
  d.append(h('div', { class:'dlg-h' }, h('h2', { id:'dt', text:t(edit ? 'edit_t' : 'add_t') }), close),
    h('div', { class:'dlg-b' }, h('div', { class:'field' }, h('label', { for:'n-en', text:t('name_en') }), inEn), h('div', { class:'field' }, h('label', { for:'n-ar', text:t('name_ar') }), inAr),
      flagOn ? h('fieldset', { class:'dfs' }, h('legend', { text:t('dates') }), h('div', { class:'help muted', text:t('dates_h') }),
        h('div', { class:'dates' }, h('div', { class:'field' }, h('label', { for:'d-from', text:t('from') }), from), h('div', { class:'field' }, h('label', { for:'d-to', text:t('to') }), to)), err, live, h('div', { class:'acts' }, clear)) : null, saveErr),
    h('div', { class:'dlg-b' }, h('div', { class:'dlg-f' }, h('button', { class:'btn btn-secondary', type:'button', text:t('cancel'), onclick:() => d.close() }), save)));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); refresh();
}

// ----- transaction dialog: tags with range, outside marker, suggestion -----
function openTx(x) {
  const d = h('dialog', { 'aria-labelledby':'xt' }), body = h('div', { class:'dlg-b' });
  const draw = () => { const sug = S.flag ? tags.find(g => g.start && inRange(g, x.d) && !x.tags.includes(g.id)) : null;
    body.replaceChildren(h('div', { class:'kv' }, h('div', {}, h('span', { class:'k', text:t('tx_date') }), h('span', { class:'tot loc', text:x.d })), h('div', {}, h('span', { class:'k', text:x.cat }), h('span', { class:'tot loc', text:x.a + ' EGP' }))),
      h('div', {}, h('div', { class:'lbl', text:t('tx_tags') }), h('div', { class:'tgpick' }, ...x.tags.map(id => { const g = byId(id); return h('button', { class:'tgb', type:'button', 'aria-pressed':'true', 'aria-label':t('tx_rm', { n:nm(g) }), onclick:() => { x.tags = x.tags.filter(i => i !== id); draw(); render(true); } }, tagChip(g, x.d), ico('x')); }))),
      sug ? h('div', { class:'notice info', role:'status' }, ico('cal'), h('div', { class:'grow' }, t('tx_sugg', { n:nm(sug), r:fmt(sug.start, sug.end) }), h('div', { class:'acts' }, h('button', { class:'btn btn-secondary', type:'button', text:t('tx_add', { n:nm(sug) }), onclick:() => { x.tags.push(sug.id); draw(); render(true); toast(t('tx_added')); } })))) : null); };
  d.append(h('div', { class:'dlg-h' }, h('h2', { id:'xt', text:x.n }), h('button', { class:'icon-btn', type:'button', 'aria-label':t('close'), onclick:() => d.close() }, ico('x'))), body, h('div', { class:'dlg-b' }, h('div', { class:'dlg-f' }, h('button', { class:'btn btn-primary', type:'button', text:t('done'), onclick:() => d.close() }))));
  d.addEventListener('close', () => d.remove()); document.body.append(d); draw(); d.showModal();
}

function render(keep) {
  const html = document.documentElement; html.lang = S.lang; html.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; if (S.theme) html.dataset.theme = S.theme;
  const m = $('#main'); m.className = 'wrap' + (S.narrow ? ' w375' : ''); m.replaceChildren(...(S.view === 'set' ? settingsView() : txView()));
  seg('#pb-lang', [['en', 'EN'], ['ar', 'AR']], S.lang, v => { S.lang = v; render(); });
  seg('#pb-theme', [['light', t('light')], ['dark', t('dark')]], S.theme, v => { S.theme = v; render(); });
  seg('#pb-width', [[false, t('w_full')], [true, t('w_375')]], S.narrow, v => { S.narrow = v; render(); });
  seg('#pb-view', [['set', t('v_set')], ['tx', t('v_tx')]], S.view, v => { S.view = v; render(); });
  seg('#pb-flag', [[true, t('fl_on')], [false, t('fl_off')]], S.flag, v => { S.flag = v; render(); });
  seg('#pb-state', [['ok', t('s_ok')], ['empty', t('s_empty')], ['loading', t('s_loading')], ['err', t('s_err')]], S.state, v => { S.state = v; S.view = 'set'; render(); });
  seg('#pb-fail', [[false, t('f_ok')], [true, t('f_fail')]], S.fail, v => { S.fail = v; render(); });
}
const q = new URLSearchParams(location.search); if (q.get('lang') === 'ar') S.lang = 'ar'; if (q.get('theme')) S.theme = q.get('theme'); if (q.get('w') === '375') S.narrow = true; if (q.get('view') === 'tx') S.view = 'tx'; if (q.get('flag') === 'off') S.flag = false; if (q.get('state')) S.state = q.get('state');
render(); if (q.get('dlg')) openDlg(q.get('dlg') === 'new' ? null : tags[Number(q.get('dlg')) - 1]);
