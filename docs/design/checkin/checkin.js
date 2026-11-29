// Prototype only. DOM via createElement/textContent (no innerHTML), as the real build must. Made-up data only.
const NS = 'http://www.w3.org/2000/svg';
const P = {
  warn:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', x:'M18 6 6 18M6 6l12 12', check:'M20 6 9 17l-5-5',
  info:'M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', tag:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
  cart:'M3 4h2l2.4 11h10.2L20 7H6.5M9 20h.01M17 20h.01', coffee:'M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2',
  tv:'M7 21h10M12 17v4M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', bus:'M8 6v6M16 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3M9 18h5',
  heart:'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z',
  help:'M12 17h.01M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  up:'M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z',
  down:'M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z',
  flame:'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z',
  undo:'M3 7v6h6M3 13a9 9 0 1 0 3-7.7L3 8', next:'m9 18 6-6-6-6', back:'m15 18-6-6 6-6', clip:'M8 2h8v4H8zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 14l2 2 4-4',
};
const ico = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[n]); s.append(p); return s; };
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) { if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s);

// ---- made-up data. Today = Sat 28 Nov 2026. Week = Sat 21 to Fri 27 Nov (Cairo).
const CATS = { groceries:['Groceries', 'بقالة', 'cart', 2], transport:['Transport', 'مواصلات', 'bus', 3], dining:['Dining', 'مطاعم', 'coffee', 5],
  subs:['Subscriptions', 'اشتراكات', 'tv', 1], health:['Health', 'صحة', 'heart', 4], shopping:['Shopping', 'تسوق', 'tag', 9], none:['Uncategorised', 'بدون فئة', 'help', 0] };
const TAGS = { family:['Family', 'العائلة', 6], work:['Work', 'العمل', 10] };
const DAYS = { en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], ar:['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'] };
const fresh = () => [
  [1, 'Pixel Mart', 640.00, 25, null, []], [2, 'Green Basket', 1284.50, 21, 'groceries', []], [3, 'Fresh Corner', 312.25, 23, 'groceries', ['family']],
  [4, 'Cafe Nile', 185.00, 24, 'dining', []], [5, 'Cafe Nile', 96.50, 27, 'dining', []], [6, 'StreamBox', 149.00, 22, 'subs', []],
  [7, 'Metro Ride', 60.00, 26, 'transport', []], [8, 'Care Pharmacy', 420.75, 25, 'health', []], [9, 'Night Bites', 275.00, 26, 'dining', []],
].map(([id, m, a, d, c, tg]) => ({ id, m, a, d, cat: c, orig: c, tags: tg.slice(), otags: tg.slice(), rate: null, orate: null, st: 'pending' }))
 .sort((x, y) => (x.cat === null ? 0 : 1) - (y.cat === null ? 0 : 1) || y.a - x.a); // sorted: unsorted first, then largest
const BASE_REGRET = { shopping:[900, 1], dining:[340, 2], subs:[149, 1] }; // earlier in November, made up

const T = {
  en: { app:'Floosy', ov:'Overview', ci:'Weekly check-in', w:'Week', wk:'Sat {a} to Fri {b} Nov', due_t:'Your weekly check-in is ready', due_d:'{n} transactions from {w}. It takes about 3 minutes.', start:'Start check-in', resume:'Continue', cont_t:'Continue your check-in', cont_d:'{n} left from {w}.',
    done_t:'Checked in for {w}', done_d:'Next check-in opens on Friday 4 Dec.', streak:'{n}-week streak', streak1:'1-week streak', streak0:'No streak yet', now:'Not now', close:'Close',
    intro_d:'Look at each purchase from the week. Confirm it, or fix its category and tags. You can also say if it was worth it.', cnt:'{n} transactions', need:'{n} need a category', prog:'{i} of {n}', pl:'Check-in progress',
    right:'Looks right', change:'Change', skip:'Skip', undo:'Back', pick_cat:'Choose a category first', cat:'Category', tags:'Tags', done_chg:'Done', unsorted:'Not sorted yet', rule:'Category from your merchant rule', conf:'Confirmed',
    worth:'Worth it?', wy:'Worth it', wn:'Not worth it', wopt:'Optional. Tap again to clear.', sorted_n:'Sorted: {c}', rate_set:'Rated: {r}', cleared:'Rating cleared',
    toast_ok:'Confirmed {m}.', toast_chg:'Changed {m} to {c}.', toast_skip:'Skipped {m}.', back_t:'Back to {m}. Your last answer was undone.',
    sum_t:'Week complete', sum_h:'Here is how {w} went.', reviewed:'Reviewed', changed:'Changed', skipped:'Skipped', notworth:'Not worth it', not_worth_total:'Not worth it this week', skp_note:'{n} skipped. They stay uncategorised or unrated; nothing is lost.', review_skipped:'Review skipped', finish:'Finish check-in',
    saved:'Check-in saved. {n}-week streak.', regret_t:'Regret spending', regret_h:'Marked not worth it in {m}, by category', regret_none:'Nothing marked not worth it in November.', regret_none_d:'Rate a purchase "Not worth it" in a check-in or its details and it shows up here.', regret_all:'See these in Transactions', total:'Total', n_tx:'Purchases: {n}',
    nov:'November 2026', empty_t:'Nothing to check this week', empty_d:'You had no spending from 21 to 27 Nov. Your streak keeps going.', err_t:'Couldn’t load this week’s transactions.', retry:'Try again', load:'Loading your week', save_err:'Couldn’t save. Your answer is not lost: try again.',
    off_t:'This screen is off', off_d:'Weekly check-in is switched off (flag “checkin”). Nothing is shown and #checkin returns to Overview.', recent:'Recent transactions', d_t:'Transaction', d_save:'Saved', d_rate:'Rating', d_hint:'Only you see this. It never changes totals.', open:'Open',
    p_ov:'Overview', p_ci:'Check-in', p_s_normal:'Normal', p_s_loading:'Loading', p_s_empty:'Empty week', p_s_error:'Error', p_s_done:'Already done', f_on:'checkin on', f_off:'checkin off', w_on:'worth_it on', w_off:'worth_it off', full:'Full', n375:'375 px', reset:'Reset', th_l:'Light', th_d:'Dark',
    ci_nav:'Check-in', due_dot:'Due', ext:'Fri 27 Nov', rate_off_note:'Rating hidden: flag worth_it is off.' },
  ar: { app:'فلوسي', ov:'نظرة عامة', ci:'المراجعة الأسبوعية', w:'الأسبوع', wk:'من السبت {a} إلى الجمعة {b} نوفمبر', due_t:'مراجعتك الأسبوعية جاهزة', due_d:'{n} معاملات من {w}. تستغرق نحو 3 دقائق.', start:'ابدأ المراجعة', resume:'تابع', cont_t:'تابع مراجعتك', cont_d:'تبقّى {n} من {w}.',
    done_t:'تمت المراجعة لـ {w}', done_d:'تفتح المراجعة التالية الجمعة 4 ديسمبر.', streak:'سلسلة {n} أسابيع', streak1:'سلسلة أسبوع واحد', streak0:'لا توجد سلسلة بعد', now:'ليس الآن', close:'إغلاق',
    intro_d:'راجع كل عملية شراء من الأسبوع. أكّدها، أو صحّح فئتها ووسومها. ويمكنك أيضًا أن تحدد هل كانت تستحق.', cnt:'{n} معاملات', need:'{n} تحتاج فئة', prog:'{i} من {n}', pl:'تقدّم المراجعة',
    right:'صحيح', change:'تغيير', skip:'تخطَّ', undo:'رجوع', pick_cat:'اختر فئة أولًا', cat:'الفئة', tags:'الوسوم', done_chg:'تم', unsorted:'لم تُصنَّف بعد', rule:'الفئة من قاعدة التاجر', conf:'تم التأكيد',
    worth:'هل تستحق؟', wy:'تستحق', wn:'لا تستحق', wopt:'اختياري. اضغط مرة أخرى للمسح.', sorted_n:'صُنّفت: {c}', rate_set:'التقييم: {r}', cleared:'تم مسح التقييم',
    toast_ok:'تم تأكيد {m}.', toast_chg:'تم تغيير {m} إلى {c}.', toast_skip:'تم تخطي {m}.', back_t:'عدت إلى {m}. تم التراجع عن إجابتك الأخيرة.',
    sum_t:'اكتمل الأسبوع', sum_h:'ملخص الفترة {w}.', reviewed:'تمت مراجعتها', changed:'تغيّرت', skipped:'تم تخطيها', notworth:'لا تستحق', not_worth_total:'لا تستحق هذا الأسبوع', skp_note:'تم تخطي {n}. تبقى بلا فئة أو بلا تقييم؛ لا شيء يضيع.', review_skipped:'راجع ما تخطيته', finish:'إنهاء المراجعة',
    saved:'تم حفظ المراجعة. سلسلة {n} أسابيع.', regret_t:'مصروف ندمت عليه', regret_h:'ما علّمته «لا يستحق» في {m}، حسب الفئة', regret_none:'لا شيء معلّم «لا يستحق» في نوفمبر.', regret_none_d:'قيّم عملية شراء بـ«لا تستحق» في المراجعة أو في تفاصيلها فتظهر هنا.', regret_all:'اعرضها في المعاملات', total:'الإجمالي', n_tx:'المشتريات: {n}',
    nov:'نوفمبر 2026', empty_t:'لا شيء لمراجعته هذا الأسبوع', empty_d:'لم يكن لديك مصروف من 21 إلى 27 نوفمبر. سلسلتك مستمرة.', err_t:'تعذّر تحميل معاملات هذا الأسبوع.', retry:'حاول مرة أخرى', load:'جارٍ تحميل أسبوعك', save_err:'تعذّر الحفظ. إجابتك لم تضع: حاول مرة أخرى.',
    off_t:'هذه الشاشة متوقفة', off_d:'المراجعة الأسبوعية متوقفة (الميزة «checkin»). لا يظهر شيء ويعود #checkin إلى النظرة العامة.', recent:'أحدث المعاملات', d_t:'المعاملة', d_save:'تم الحفظ', d_rate:'التقييم', d_hint:'أنت وحدك ترى هذا. لا يغيّر الإجماليات أبدًا.', open:'فتح',
    p_ov:'نظرة عامة', p_ci:'مراجعة', p_s_normal:'عادي', p_s_loading:'تحميل', p_s_empty:'أسبوع فارغ', p_s_error:'خطأ', p_s_done:'تمت بالفعل', f_on:'checkin مفعّل', f_off:'checkin متوقف', w_on:'worth_it مفعّل', w_off:'worth_it متوقف', full:'كامل', n375:'375 px', reset:'إعادة', th_l:'فاتح', th_d:'داكن',
    ci_nav:'المراجعة', due_dot:'مستحقة', ext:'الجمعة 27 نوفمبر', rate_off_note:'التقييم مخفي: الميزة worth_it متوقفة.' },
};
const S = { lang:'en', theme:null, narrow:false, screen:'overview', state:'normal', fCheckin:true, fWorth:true, phase:'intro', idx:0, items:fresh(), streak:3, saved:false, changing:false, err:false, detail:null };
const t = (k, v = {}) => T[S.lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const ar = () => S.lang === 'ar';
const num = n => n.toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 });
const money = n => h('span', { class:'amt', dir:'ltr', text:ar() ? `${num(n)} ج.م` : `EGP ${num(n)}` });
const moneyTxt = n => ar() ? `${num(n)} ج.م` : `EGP ${num(n)}`;
const cn = k => CATS[k][ar() ? 1 : 0];
const weekTxt = () => t('wk', { a:21, b:27 });
const dayTxt = d => { const dt = new Date(Date.UTC(2026, 10, d)); return `${DAYS[S.lang][dt.getUTCDay()]} ${d} ${ar() ? 'نوفمبر' : 'Nov'}`; };
const left = () => S.items.filter(i => i.st === 'pending').length;
function toast(msg) { const e = $('#toast'); e.textContent = msg; e.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(() => { e.hidden = true; }, 3500); }
const cico = (k, sm) => { const e = h('span', { class:`cico${sm ? ' sm' : ''}` }, ico(CATS[k][2])); if (k !== 'none') e.style.setProperty('--c', `var(--pal-${CATS[k][3]})`); return e; };
const regret = () => { // month regret: base + ratings made in this prototype
  const r = Object.fromEntries(Object.entries(BASE_REGRET).map(([k, v]) => [k, v.slice()]));
  S.items.forEach(i => { if (i.rate === false) { const k = i.cat || 'none'; (r[k] = r[k] || [0, 0]); r[k][0] += i.a; r[k][1] += 1; } });
  return Object.entries(r).sort((a, b) => b[1][0] - a[1][0]);
};

// ---- Overview frame
function prompt() {
  if (!S.fCheckin) return null;
  const n = S.items.length, l = left(), started = S.items.some(i => i.st !== 'pending') && l > 0, done = S.saved || S.state === 'done';
  const streak = S.saved ? S.streak + 1 : S.streak;
  if (done) return h('section', { class:'card', 'aria-labelledby':'pr-t' }, h('div', { class:'row' }, h('span', { class:'cico' }, ico('check')),
    h('div', { class:'grow' }, h('h2', { id:'pr-t', text:t('done_t', { w:weekTxt() }) }), h('p', { class:'muted small', text:t('done_d') }))),
    h('p', { class:'streak' }, ico('flame'), t('streak', { n:streak })));
  return h('section', { class:'card', 'aria-labelledby':'pr-t' },
    h('div', { class:'card-h' }, h('h2', { id:'pr-t', text:started ? t('cont_t') : t('due_t') }), h('span', { class:'chip gold', text:t('due_dot') })),
    h('p', { class:'muted', text:started ? t('cont_d', { n:l, w:weekTxt() }) : t('due_d', { n, w:weekTxt() }) }),
    h('div', { class:'acts' }, h('button', { class:'btn btn-primary', type:'button', 'data-go':'checkin' }, ico('clip'), started ? t('resume') : t('start')),
      h('span', { class:'streak' }, ico('flame'), S.streak ? t(S.streak === 1 ? 'streak1' : 'streak', { n:S.streak }) : t('streak0'))));
}
function regretCard() {
  if (!S.fWorth) return null;
  const rows = regret(), total = rows.reduce((s, [, v]) => s + v[0], 0), max = rows[0] ? rows[0][1][0] : 1;
  const body = rows.length ? [h('div', { class:'rg' }, ...rows.map(([k, [a, c]]) => { const b = h('button', { class:'cr', type:'button' }, cico(k),
      h('span', { class:'m' }, h('span', { class:'t' }, h('b', { text:cn(k) }), money(a)), h('span', { class:'bar', role:'img', 'aria-label':`${cn(k)}: ${moneyTxt(a)}` }, h('i')), h('span', { class:'small muted', text:t('n_tx', { n:c }) })));
      if (k !== 'none') b.style.setProperty('--c', `var(--pal-${CATS[k][3]})`); b.querySelector('.bar i').style.width = `${Math.max(4, a / max * 100)}%`; return b; })),
    h('div', { class:'row' }, h('b', { text:t('total') }), money(total)), h('button', { class:'btn btn-ghost', type:'button' }, t('regret_all'))]
    : [h('div', { class:'empty' }, h('div', { class:'ill' }, ico('down')), h('b', { text:t('regret_none') }), h('p', { class:'muted small', text:t('regret_none_d') }))];
  return h('section', { class:'card', 'aria-labelledby':'rg-t' }, h('div', { class:'card-h' }, h('h2', { id:'rg-t', text:t('regret_t') }), h('span', { class:'muted small', text:t('nov') })),
    h('p', { class:'muted small', text:t('regret_h', { m:t('nov') }) }), ...body);
}
function recentCard() {
  const rows = S.items.slice().sort((a, b) => b.d - a.d).slice(0, 4);
  return h('section', { class:'card', 'aria-labelledby':'rc-t' }, h('div', { class:'card-h' }, h('h2', { id:'rc-t', text:t('recent') })),
    ...rows.map(i => h('button', { class:'trow', type:'button', 'data-detail':i.id }, cico(i.cat || 'none'), h('span', { class:'l' }, h('span', { class:'nm', text:i.m }), h('span', { class:'ds', text:`${cn(i.cat || 'none')} · ${dayTxt(i.d)}` })),
      S.fWorth && i.rate != null ? h('span', { class:`chip ${i.rate ? 'ok' : 'err'}` }, ico(i.rate ? 'up' : 'down'), t(i.rate ? 'wy' : 'wn')) : null, money(i.a))));
}
function overview() {
  const nodes = [h('div', { class:'page-h' }, h('h1', { text:t('ov') }), h('span', { class:'muted', text:t('nov') })), prompt(), regretCard(), recentCard()];
  if (!S.fCheckin) nodes.push(h('p', { class:'pnote', text:'Prototype note: flag "checkin" is off, so the prompt card and the Check-in nav item are not rendered. ' + (S.fWorth ? '' : 'Flag "worth_it" is also off, so the Regret card and all rating controls are hidden.') }));
  return nodes;
}

// ---- Check-in
const head = () => h('div', { class:'sec-h' }, h('button', { class:'btn btn-ghost back', type:'button', 'data-go':'overview' }, ico('back'), t('ov')), h('h1', { text:t('ci') }));
function checkin() {
  if (!S.fCheckin) return [h('div', { class:'empty' }, h('div', { class:'ill' }, ico('info')), h('h2', { text:t('off_t') }), h('p', { class:'muted', text:t('off_d') }), h('button', { class:'btn btn-primary', type:'button', 'data-go':'overview' }, t('ov')))];
  if (S.state === 'loading') return [head(), h('section', { class:'card sk-card', role:'status', 'aria-label':t('load') }, h('div', { class:'skel' }), h('div', { class:'skel b' }), h('div', { class:'skel b' }), h('span', { class:'sr', text:t('load') }))];
  if (S.state === 'error') return [head(), h('div', { class:'notice err', role:'alert' }, ico('warn'), h('div', { class:'grow' }, h('b', { text:t('err_t') }), h('div', { class:'acts' }, h('button', { class:'btn btn-secondary', type:'button', 'data-state':'normal' }, t('retry'))))) ];
  if (S.state === 'empty') return [head(), h('section', { class:'card' }, h('div', { class:'empty' }, h('div', { class:'ill' }, ico('check')), h('h2', { text:t('empty_t') }), h('p', { class:'muted', text:t('empty_d') }),
    h('p', { class:'streak' }, ico('flame'), t('streak', { n:S.streak })), h('button', { class:'btn btn-primary', type:'button', 'data-go':'overview' }, t('ov'))))];
  if (S.state === 'done' || (S.saved && S.phase !== 'summary')) return [head(), h('section', { class:'card' }, h('div', { class:'empty' }, h('div', { class:'ill' }, ico('check')), h('h2', { text:t('done_t', { w:weekTxt() }) }), h('p', { class:'muted', text:t('done_d') }),
    h('p', { class:'streak' }, ico('flame'), t('streak', { n:S.saved ? S.streak + 1 : S.streak })), h('button', { class:'btn btn-primary', type:'button', 'data-go':'overview' }, t('ov'))))];
  if (S.phase === 'intro') return intro();
  if (S.phase === 'summary') return summary();
  return card();
}
function intro() {
  const n = S.items.length, need = S.items.filter(i => i.cat === null).length, started = S.items.some(i => i.st !== 'pending');
  return [head(), h('section', { class:'card' }, h('h2', { text:weekTxt() }), h('p', { class:'muted', text:t('intro_d') }),
    h('div', { class:'row' }, h('span', { class:'chip tint', text:t('cnt', { n }) }), need ? h('span', { class:'chip warn' }, ico('warn'), t('need', { n:need })) : null,
      h('span', { class:'streak' }, ico('flame'), t(S.streak === 1 ? 'streak1' : 'streak', { n:S.streak }))),
    h('div', { class:'acts' }, h('button', { class:'btn btn-primary', type:'button', 'data-phase':'cards' }, started ? t('resume') : t('start')), h('button', { class:'btn btn-ghost', type:'button', 'data-go':'overview' }, t('now'))))];
}
function progress() {
  const n = S.items.length, i = Math.min(S.idx + 1, n);
  return h('div', { class:'prog' }, h('div', { class:'t' }, h('span', { text:t('prog', { i, n }) }), h('span', { class:'streak' }, ico('flame'), t(S.streak === 1 ? 'streak1' : 'streak', { n:S.streak }))),
    h('div', { class:'dots', role:'progressbar', 'aria-label':t('pl'), 'aria-valuemin':'0', 'aria-valuemax':String(n), 'aria-valuenow':String(S.items.filter(x => x.st !== 'pending').length) },
      ...S.items.map((x, j) => h('i', { class:x.st === 'ok' ? 'ok' : x.st === 'changed' ? 'chg' : x.st === 'skipped' ? 'skp' : (j === S.idx ? 'cur' : '') }))));
}
function card() {
  const it = S.items[S.idx], c = it.cat || 'none';
  const rateBtn = (val, key, icon, cls) => h('button', { class:`rb ${cls}`, type:'button', 'aria-pressed':String(it.rate === val), 'data-rate':String(val) }, ico(icon), t(key));
  const el = h('section', { class:'card ci', id:'cicard', tabindex:'-1', 'aria-labelledby':'cinm' },
    h('div', { class:'who' }, cico(c), h('div', {}, h('div', { class:'nm', id:'cinm', text:it.m }), h('div', { class:'meta' }, dayTxt(it.d)))),
    h('div', { class:'big' }, money(it.a)),
    h('div', { class:'grp' }, h('span', { class:'lbl', text:t('cat') }), h('div', { class:'meta' }, it.cat ? h('span', { class:'catchip' }, cico(c, true), cn(c)) : h('span', { class:'chip warn' }, ico('warn'), t('unsorted')),
      ...it.tags.map(k => h('span', { class:'tg' }, ico('tag'), TAGS[k][ar() ? 1 : 0])), it.cat && it.cat === it.orig ? h('span', { class:'small', text:t('rule') }) : null)),
    S.changing ? h('div', { class:'panel' }, h('div', { class:'grp' }, h('span', { class:'lbl', id:'lc', text:t('cat') }), h('div', { class:'picks', role:'group', 'aria-labelledby':'lc' },
        ...Object.keys(CATS).filter(k => k !== 'none').map(k => { const b = h('button', { class:'pk', type:'button', 'aria-pressed':String(it.cat === k), 'data-cat':k }, cico(k, true), cn(k)); b.style.setProperty('--c', `var(--pal-${CATS[k][3]})`); return b; }))),
      h('div', { class:'grp' }, h('span', { class:'lbl', id:'lt', text:t('tags') }), h('div', { class:'picks', role:'group', 'aria-labelledby':'lt' },
        ...Object.keys(TAGS).map(k => { const b = h('button', { class:'pk', type:'button', 'aria-pressed':String(it.tags.includes(k)), 'data-tag':k }, ico('tag'), TAGS[k][ar() ? 1 : 0]); b.style.setProperty('--c', `var(--pal-${TAGS[k][2]})`); return b; }))),
      h('p', { class:'pnote', text:'Build: this uses the shared dropdown (063) for categories and the shared tag toggles; shown as quick picks here.' }),
      h('button', { class:'btn btn-secondary', type:'button', 'data-act':'changed' }, t('done_chg'))) : null,
    S.fWorth ? h('div', { class:'grp', role:'group', 'aria-labelledby':'lw' }, h('span', { class:'lbl', id:'lw', text:t('worth') }), h('div', { class:'rate' }, rateBtn(true, 'wy', 'up', 'up'), rateBtn(false, 'wn', 'down', 'down')), h('span', { class:'small muted', text:t('wopt') })) : null,
    S.err ? h('div', { class:'notice err', role:'alert' }, ico('warn'), h('div', { class:'grow', text:t('save_err') })) : null,
    h('div', { class:'acts' }, it.cat ? h('button', { class:'btn btn-primary', type:'button', 'data-act':'ok' }, ico('check'), t('right')) : h('button', { class:'btn btn-primary', type:'button', 'data-act':'pickcat' }, t('pick_cat')),
      h('div', { class:'row2' }, h('button', { class:'btn btn-secondary', type:'button', 'data-act':'change', 'aria-expanded':String(S.changing) }, t('change')), h('button', { class:'btn btn-ghost', type:'button', 'data-act':'skip' }, t('skip')))));
  return [h('div', { class:'sec-h' }, h('button', { class:'btn btn-ghost back', type:'button', 'data-act':'undo', 'aria-disabled':S.idx === 0 ? 'true' : null }, ico('undo'), t('undo')),
      h('button', { class:'btn btn-ghost back', type:'button', 'data-go':'overview' }, ico('x'), t('close'))), progress(), el, h('p', { class:'sr', role:'status', 'aria-live':'polite', text:`${t('prog', { i:S.idx + 1, n:S.items.length })}, ${it.m}` })];
}
function summary() {
  const its = S.items, rev = its.filter(i => i.st === 'ok' || i.st === 'changed').length, chg = its.filter(i => i.st === 'changed').length, skp = its.filter(i => i.st === 'skipped').length;
  const nw = its.filter(i => i.rate === false), nwTot = nw.reduce((s, i) => s + i.a, 0), streak = S.saved ? S.streak + 1 : S.streak + 1;
  return [head(), h('section', { class:'card' }, h('div', { class:'row' }, h('span', { class:'cico' }, ico('check')), h('div', {}, h('h2', { text:t('sum_t') }), h('p', { class:'muted small', text:t('sum_h', { w:weekTxt() }) }))),
    h('p', { class:'streak' }, ico('flame'), t('streak', { n:streak })),
    h('div', { class:'stats' }, ...[[rev, 'reviewed'], [chg, 'changed'], [skp, 'skipped'], ...(S.fWorth ? [[nw.length, 'notworth']] : [])].map(([n, k]) => h('div', { class:'stat' }, h('b', { text:String(n) }), h('span', { text:t(k) })))),
    S.fWorth ? h('p', { class:'small', text:`${t('not_worth_total')}: ${moneyTxt(nwTot)}` }) : null,
    skp ? h('div', { class:'notice info' }, ico('info'), h('div', { class:'grow' }, t('skp_note', { n:skp }), h('div', { class:'acts' }, h('button', { class:'btn btn-secondary', type:'button', 'data-act':'reskip' }, t('review_skipped'))))) : null),
    regretCard(),
    h('button', { class:'btn btn-primary block', type:'button', 'data-act':'finish' }, t('finish'))];
}

// ---- actions
const cur = () => S.items[S.idx];
function advance() { S.changing = false; S.err = false; const nx = S.items.findIndex((x, j) => j > S.idx && x.st === 'pending'); if (nx < 0) { S.phase = 'summary'; } else S.idx = nx; render(true); }
function act(a) {
  const it = cur();
  if (a === 'ok' && it.cat) { it.st = it.cat !== it.orig || it.tags.join() !== it.otags.join() ? 'changed' : 'ok'; toast(t('toast_ok', { m:it.m })); advance(); }
  else if (a === 'changed') { it.st = 'changed'; toast(t('toast_chg', { m:it.m, c:cn(it.cat || 'none') })); advance(); }
  else if (a === 'skip') { it.st = 'skipped'; toast(t('toast_skip', { m:it.m })); advance(); }
  else if (a === 'change' || a === 'pickcat') { S.changing = !S.changing || a === 'pickcat'; render(true, a === 'pickcat' ? '.pk' : '[data-act="change"]'); }
  else if (a === 'undo') { if (S.phase === 'summary') { S.phase = 'cards'; S.idx = S.items.length - 1; } else if (S.idx === 0) return; else S.idx--;
    const p = cur(); p.st = 'pending'; p.cat = p.orig; p.tags = p.otags.slice(); p.rate = p.orate; S.changing = false; toast(t('back_t', { m:p.m })); render(true); }
  else if (a === 'reskip') { const j = S.items.findIndex(x => x.st === 'skipped'); S.items.forEach(x => { if (x.st === 'skipped') x.st = 'pending'; }); S.idx = j; S.phase = 'cards'; render(true); }
  else if (a === 'finish') { S.saved = true; toast(t('saved', { n:S.streak + 1 })); S.screen = 'overview'; render(); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-act],[data-phase],[data-cat],[data-tag],[data-rate],[data-state],[data-detail]'); if (!b) return;
  if (b.getAttribute('aria-disabled') === 'true') return;
  const d = b.dataset;
  if (d.go) { S.screen = d.go; if (d.go === 'checkin' && S.phase === 'intro' && S.items.some(i => i.st !== 'pending')) S.phase = 'cards'; location.hash = d.go; render(); }
  else if (d.phase) { S.phase = d.phase; S.idx = Math.max(0, S.items.findIndex(i => i.st === 'pending')); render(true); }
  else if (d.cat) { cur().cat = d.cat; render(true, `[data-cat="${d.cat}"]`); }
  else if (d.tag) { const it = cur(), k = d.tag; it.tags = it.tags.includes(k) ? it.tags.filter(x => x !== k) : it.tags.concat(k); render(true, `[data-tag="${k}"]`); }
  else if (d.rate) { const it = cur(), v = d.rate === 'true'; it.rate = it.rate === v ? null : v; toast(it.rate == null ? t('cleared') : t('rate_set', { r:t(v ? 'wy' : 'wn') })); render(true, `[data-rate="${d.rate}"]`); }
  else if (d.state) { S.state = d.state; render(); }
  else if (d.detail) { S.detail = +d.detail; openDetail(); }
  else if (d.act) act(d.act);
});
function openDetail() {
  const it = S.items.find(x => x.id === S.detail); let dlg = $('#dlg'); if (dlg) dlg.remove();
  const close = h('button', { class:'icon-btn', type:'button', 'aria-label':t('close') }, ico('x'));
  const stat = h('p', { class:'small muted', role:'status', 'aria-live':'polite' });
  const mk = (val, key, icon, cls) => { const b = h('button', { class:`rb ${cls}`, type:'button', 'aria-pressed':String(it.rate === val) }, ico(icon), t(key));
    b.onclick = () => { it.rate = it.rate === val ? null : val; it.orate = it.rate; $('#dlg').querySelectorAll('.rb').forEach(x => x.setAttribute('aria-pressed', 'false')); if (it.rate != null) b.setAttribute('aria-pressed', 'true'); stat.textContent = t('d_save'); }; return b; };
  dlg = h('dialog', { id:'dlg', 'aria-labelledby':'dt' }, h('div', { class:'dlg-h' }, h('h2', { id:'dt', text:it.m }), close),
    h('div', { class:'dlg-b' }, h('div', { class:'row' }, cico(it.cat || 'none'), h('div', { class:'grow' }, h('b', { text:cn(it.cat || 'none') }), h('div', { class:'muted small', text:dayTxt(it.d) })), money(it.a)),
      S.fWorth ? h('div', { class:'grp', role:'group', 'aria-labelledby':'dr' }, h('span', { class:'lbl', id:'dr', text:t('d_rate') }), h('div', { class:'rate' }, mk(true, 'wy', 'up', 'up'), mk(false, 'wn', 'down', 'down')), h('span', { class:'small muted', text:t('d_hint') }), stat)
        : h('p', { class:'pnote', text:t('rate_off_note') })));
  document.body.append(dlg); close.onclick = () => { dlg.close(); dlg.remove(); render(); }; dlg.addEventListener('cancel', () => setTimeout(() => { dlg.remove(); render(); })); dlg.showModal();
}

// ---- render
function bar(sel, opts, cur_, on) { $(sel).replaceChildren(...opts.map(([v, l]) => { const b = h('button', { type:'button', 'aria-pressed':String(v === cur_), text:l }); b.onclick = () => on(v); return b; })); }
function render(focusCard, focusSel) {
  const root = document.documentElement; root.lang = S.lang; root.dir = ar() ? 'rtl' : 'ltr'; if (S.theme) root.dataset.theme = S.theme;
  $('#main').className = `wrap${S.narrow ? ' w375' : ''}`;
  $('#main').replaceChildren(...(S.screen === 'checkin' ? checkin() : overview()).filter(Boolean));
  bar('#pb-lang', [['en', 'EN'], ['ar', 'ع']], S.lang, v => { S.lang = v; render(); });
  bar('#pb-theme', [['light', t('th_l')], ['dark', t('th_d')]], S.theme, v => { S.theme = v; render(); });
  bar('#pb-width', [[false, t('full')], [true, t('n375')]], S.narrow, v => { S.narrow = v; render(); });
  bar('#pb-screen', [['overview', t('p_ov')], ['checkin', t('p_ci')]], S.screen, v => { S.screen = v; render(); });
  bar('#pb-state', ['normal', 'loading', 'empty', 'error', 'done'].map(k => [k, t('p_s_' + k)]), S.state, v => { S.state = v; S.screen = 'checkin'; render(); });
  bar('#pb-f1', [[true, t('f_on')], [false, t('f_off')]], S.fCheckin, v => { S.fCheckin = v; render(); });
  bar('#pb-f2', [[true, t('w_on')], [false, t('w_off')]], S.fWorth, v => { S.fWorth = v; render(); });
  bar('#pb-reset', [[0, t('reset')]], -1, () => { Object.assign(S, { items:fresh(), phase:'intro', idx:0, saved:false, state:'normal', changing:false, screen:'overview' }); render(); });
  if (focusCard) { const f = focusSel && document.querySelector(focusSel); (f || $('#cicard') || $('#main h1')) ?.focus(); }
}
const q = k => new URLSearchParams(location.search).get(k);
S.narrow = q('w') === '375'; if (q('lang')) S.lang = q('lang'); if (q('theme')) S.theme = q('theme'); if (q('screen')) S.screen = q('screen'); if (q('state')) S.state = q('state'); if (q('phase')) S.phase = q('phase');
if (q('flags') === 'off') S.fCheckin = false;
render();
