// Task 320 prototype. Made-up data only. No network, no innerHTML: all text goes through textContent.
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

  // ---------- copy (EN, AR). Plural forms: EN one/other; AR zero-less set one/two/few(3-10)/many(11-99)/other ----------
  const T = {
    en: {
      rv_t: 'Review', rv_sub: '{n} things need you. Each one asks a single question.',
      g_A: 'Needs a category', g_B: 'Needs a website', g_D: 'Not linked to an app', g_H: 'Looks like an app you track', g_E: 'Price changed',
      s_H: 'These charges share one bank bill with other apps. The amount matches exactly one of them.',
      ctx: 'Other cards (unchanged, not drawn here)',
      q: 'Looks like {app}?',
      d_one: '1 charge of {a}, {first}', d_other: '{n} charges of {a}, {first} to {last}',
      show: 'Show charges of {app}', confirm: 'Yes, link', confirm_x: 'Yes, link {n} charges to {app}', not: 'Not this', not_x: 'Not {app}? Choose what these charges are',
      linking: 'Linking...', plan: '{plan}',
      t_confirm_one: 'Linked 1 charge to {app}.', t_confirm_other: 'Linked {n} charges to {app}.',
      t_new_one: 'Created {app} and linked 1 charge.', t_new_other: 'Created {app} and linked {n} charges.',
      t_norm_one: '1 charge marked as a normal transaction.', t_norm_other: '{n} charges marked as normal transactions.',
      t_err: 'Could not save. Nothing was changed. Try again.',
      t_half: 'Subscription created, but its charges were not linked. Use "Show charges" and link each one.',
      fq: 'What are these charges?', fq_h: '{n} charges of {a}, not {app}. Pick one answer.',
      a_new: 'It\'s a new subscription', a_norm: 'Just a normal transaction', a_lbl: 'Answer', cont: 'Continue', cancel: 'Cancel', close: 'Close',
      pick: 'Pick one answer.', fail: 'Could not save. Nothing was changed. Try again.',
      l_t: 'New subscription', l_name: 'Name', l_amt: 'Price', l_cur: 'Currency', l_cyc: 'Billing cycle', l_mer: 'Bank merchant', l_create: 'Create',
      l_note: 'The existing create-subscription dialog, unchanged except the same-price warning below. Prefilled from the charges.',
      warn: '{app} on this bill already charges {a}. The bank bill cannot tell the two apart, so future charges at this price will not be suggested. You can still create it.',
      c_t: 'Charges of {app}', c_total: 'Total paid',
      ld: 'Loading', none_t: 'Nothing is missing', none_b: 'No suggestions right now.',
      note: 'Nav badge: not counted. Order: A, B, D, H, E, F, G.',
      cyc: 'Monthly',
    },
    ar: {
      rv_t: 'المراجعة', rv_sub: '{n} أشياء تحتاج إليك. كل واحد يسأل سؤالًا واحدًا.',
      g_A: 'يحتاج تصنيفًا', g_B: 'يحتاج موقعًا', g_D: 'غير مرتبط بتطبيق', g_H: 'يبدو كتطبيق تتابعه', g_E: 'تغيّر السعر',
      s_H: 'هذه الخصومات تشترك في فاتورة بنك واحدة مع تطبيقات أخرى. المبلغ يطابق تطبيقًا واحدًا فقط منها.',
      ctx: 'بطاقات أخرى (دون تغيير، غير مرسومة هنا)',
      q: 'هل هذا {app}؟',
      d_one: 'خصم واحد بمبلغ {a}، {first}', d_two: 'خصمان بمبلغ {a}، من {first} إلى {last}', d_few: '{n} خصومات بمبلغ {a}، من {first} إلى {last}',
      d_many: '{n} خصمًا بمبلغ {a}، من {first} إلى {last}', d_other: '{n} خصم بمبلغ {a}، من {first} إلى {last}',
      show: 'عرض خصومات {app}', confirm: 'نعم، اربط', confirm_x: 'نعم، اربط {n} من الخصومات بـ {app}', not: 'ليس هذا', not_x: 'ليس {app}؟ اختر ما هي هذه الخصومات',
      linking: 'جارٍ الربط...', plan: '{plan}',
      t_confirm_one: 'تم ربط خصم واحد بـ {app}.', t_confirm_two: 'تم ربط خصمين بـ {app}.', t_confirm_few: 'تم ربط {n} خصومات بـ {app}.',
      t_confirm_many: 'تم ربط {n} خصمًا بـ {app}.', t_confirm_other: 'تم ربط {n} خصم بـ {app}.',
      t_new_one: 'تم إنشاء {app} وربط خصم واحد.', t_new_two: 'تم إنشاء {app} وربط خصمين.', t_new_few: 'تم إنشاء {app} وربط {n} خصومات.',
      t_new_many: 'تم إنشاء {app} وربط {n} خصمًا.', t_new_other: 'تم إنشاء {app} وربط {n} خصم.',
      t_norm_one: 'تم اعتبار خصم واحد معاملة عادية.', t_norm_two: 'تم اعتبار خصمين معاملتين عاديتين.', t_norm_few: 'تم اعتبار {n} خصومات معاملات عادية.',
      t_norm_many: 'تم اعتبار {n} خصمًا معاملات عادية.', t_norm_other: 'تم اعتبار {n} خصم معاملات عادية.',
      t_err: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.',
      t_half: 'تم إنشاء الاشتراك لكن لم تُربط خصوماته. استخدم «عرض الخصومات» واربط كل خصم.',
      fq: 'ما هذه الخصومات؟', fq_h: '{n} من الخصومات بمبلغ {a}، وليست {app}. اختر إجابة واحدة.',
      a_new: 'هذا اشتراك جديد', a_norm: 'مجرد معاملة عادية', a_lbl: 'الإجابة', cont: 'متابعة', cancel: 'إلغاء', close: 'إغلاق',
      pick: 'اختر إجابة واحدة.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.',
      l_t: 'اشتراك جديد', l_name: 'الاسم', l_amt: 'السعر', l_cur: 'العملة', l_cyc: 'دورة الفوترة', l_mer: 'تاجر البنك', l_create: 'إنشاء',
      l_note: 'نافذة إنشاء الاشتراك الحالية دون تغيير، عدا تنبيه السعر المكرر أدناه. معبّأة من الخصومات.',
      warn: '{app} على هذه الفاتورة يخصم {a} بالفعل. فاتورة البنك لا تفرّق بين الاثنين، لذلك لن تُقترح الخصومات المستقبلية بهذا السعر. يمكنك الإنشاء رغم ذلك.',
      c_t: 'خصومات {app}', c_total: 'إجمالي المدفوع',
      ld: 'جارٍ التحميل', none_t: 'لا شيء ناقص', none_b: 'لا توجد اقتراحات الآن.',
      note: 'شارة التنقل: لا تُحتسب. الترتيب: A, B, D, H, E, F, G.',
      cyc: 'شهري',
    },
  };
  const qs = new URLSearchParams(location.search);
  let lang = qs.get('lang') === 'ar' ? 'ar' : 'en';
  const plural = n => (lang === 'ar' ? ({ one: 'one', two: 'two', few: 'few', many: 'many', other: 'other', zero: 'other' })[new Intl.PluralRules('ar').select(n)] : (n === 1 ? 'one' : 'other'));
  const t = (k, v = {}) => (T[lang][k] ?? T.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const tp = (base, n, v = {}) => t(`${base}_${plural(n)}`, { n, ...v });
  const MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] };
  const mon = ym => { const [y, m] = ym.split('-'); return `${MON[lang][+m - 1]} ${y}`; };
  const money = (n, cur) => `${cur} ${n.toFixed(2)}`;
  const amt = (n, cur) => h('bdi', { class: 'amt', dir: 'ltr', text: money(n, cur) });

  // ---------- data (made up). Shared bill: APP STORE BILL ----------
  const mk = () => [
    { id: 'l1', app: 'Tunely Music', plan: 'Premium', cur: 'EGP', a: 179, ch: ['2026-09', '2026-10', '2026-11'] },
    { id: 'l2', app: 'Pixel Studio', plan: 'Pro', cur: 'EGP', a: 145, ch: ['2026-11'] },
    { id: 'l3', app: 'Orbit VPN', plan: '', cur: 'USD', a: 4.99, ch: ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
  ];
  const S = { items: mk(), state: qs.get('state') || 'normal', save: 'ok', busy: null };
  const ORDER_CTX = [['A', 3], ['B', 2], ['D', 1]], AFTER_CTX = [['E', 1]];

  const avatar = name => h('span', { class: 'avatar', 'aria-hidden': 'true', text: name[0].toUpperCase() }); // build: avatar({ linkLogo, name })
  const toast = msg => { const el = $('toast'); el.textContent = msg; clearTimeout(toast.id); toast.id = setTimeout(() => (el.textContent = ''), 3600); };
  const btn = (text, cls, onclick, extra = {}) => h('button', { type: 'button', class: `btn ${cls}`.trim(), onclick, ...extra, text });
  const span = x => (x.ch.length === 1 ? t('d_one', { a: money(x.a, x.cur), first: mon(x.ch[0]) }) : tp('d', x.ch.length, { a: money(x.a, x.cur), first: mon(x.ch[0]), last: mon(x.ch.at(-1)) }));
  const dlg = () => $('dlg');
  const write = async () => { await new Promise(r => setTimeout(r, 700)); if (S.save === 'fail') throw new Error('x'); };
  const dhead = (title, hint) => h('div', { class: 'dh' }, h('div', {}, h('h2', { id: 'dt', text: title }), hint && h('p', { class: 'muted small', text: hint })),
    h('button', { type: 'button', class: 'btn icon', 'aria-label': t('close'), onclick: () => dlg().close() }, ico('x')));
  const show = (...kids) => { dlg().replaceChildren(...kids); dlg().setAttribute('aria-labelledby', 'dt'); if (!dlg().open) dlg().showModal(); };

  // ---------- Review screen ----------
  const ctxCard = ([g, n]) => h('section', { class: 'card ro' }, h('div', { class: 'sec-head' }, h('h2', { text: t(`g_${g}`) }), h('span', { class: 'badge', text: n })));
  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $('p-note').textContent = t('note');
    const n = S.items.length;
    const head = h('div', { class: 'pagehead' }, h('div', {}, h('h1', { text: t('rv_t') }), h('p', { class: 'muted', text: t('rv_sub', { n: n + 6 }) })));
    let card = null;
    if (S.state === 'loading') card = h('section', { class: 'card' }, h('div', { role: 'status', 'aria-label': t('ld') }, [1, 2].map(() => h('div', { class: 'skel' }))));
    else if (n && S.state === 'normal') card = h('section', { class: 'card', 'aria-labelledby': 'h-H', id: 'card-H' },
      h('div', { class: 'sec-head' }, h('h2', { id: 'h-H', text: t('g_H') }), h('span', { class: 'badge', text: n })),
      h('p', { class: 'sec-sub', text: t('s_H') }), h('div', {}, S.items.map(item)));
    const empty = !card ? h('p', { class: 'muted', text: t('none_b') }) : null;
    $('app').replaceChildren(h('div', { class: 'stack' }, head, ORDER_CTX.map(ctxCard), card, empty, AFTER_CTX.map(ctxCard)));
  }
  function item(x) {
    const busy = S.busy === x.id, off = S.busy ? { disabled: true } : {};
    return h('article', { class: 'item', 'aria-labelledby': `q-${x.id}`, 'data-id': x.id },
      h('div', { class: 'top' }, avatar(x.app), h('div', { class: 'main' },
        h('span', { class: 'title', id: `q-${x.id}`, text: t('q', { app: x.app }) }),
        x.plan && h('span', { class: 'meta muted small', text: x.plan }),
        h('span', { class: 'meta small' }, h('bdi', { text: span(x) }))),
        h('button', { type: 'button', class: 'btn icon', 'aria-label': t('show', { app: x.app }), title: t('show', { app: x.app }), ...off, onclick: () => charges(x) }, ico('receipt'))),
      h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'btn primary', 'aria-label': t('confirm_x', { n: x.ch.length, app: x.app }), 'aria-busy': busy ? 'true' : null, ...off, onclick: () => confirm(x) },
          ico('check'), h('span', { text: busy ? t('linking') : t('confirm') })),
        h('button', { type: 'button', class: 'btn secondary', 'aria-label': t('not_x', { app: x.app }), ...off, onclick: ev => notThis(x, ev.currentTarget) }, h('span', { text: t('not') }))));
  }
  // After an item goes: focus the next item's Confirm, else the previous, else the page title (the card is gone).
  function removeItem(x, msg) {
    const i = S.items.indexOf(x); S.items.splice(i, 1); S.busy = null; render(); toast(msg);
    const nxt = S.items[Math.min(i, S.items.length - 1)];
    const target = nxt ? document.querySelector(`[data-id="${nxt.id}"] .btn.primary`) : document.querySelector('h1');
    if (target) { if (!nxt) target.setAttribute('tabindex', '-1'); target.focus(); }
  }
  async function run(x, okMsg) {
    S.busy = x.id; render();
    try { await write(); removeItem(x, okMsg); } catch { S.busy = null; render(); toast(t('t_err')); document.querySelector(`[data-id="${x.id}"] .btn.primary`)?.focus(); }
  }
  const confirm = x => run(x, tp('t_confirm', x.ch.length, { app: x.app }));

  // ---------- "Not this" follow-up: the existing ask-one dialog, control 'choice' ----------
  function notThis(x, opener) {
    let v = '';
    const err = h('div', { class: 'err', role: 'alert' }), segEl = h('div', { class: 'seg stack', role: 'group', 'aria-label': t('a_lbl') });
    const pick = (val, label) => h('button', { type: 'button', 'aria-pressed': 'false', 'data-v': val, text: label, onclick: () => { v = val; err.replaceChildren();
      segEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); } });
    segEl.append(pick('new', t('a_new')), pick('norm', t('a_norm')));
    const status = h('div'), save = btn(t('cont'), 'primary', async () => {
      if (!v) { err.replaceChildren(ico('warn', 'ico'), h('span', { text: t('pick') })); segEl.querySelector('button').focus(); return; }
      if (v === 'new') { dlg().close(); linkDialog(x, opener); return; }
      save.disabled = true; save.setAttribute('aria-busy', 'true');
      try { await write(); dlg().close(); removeItem(x, tp('t_norm', x.ch.length)); }
      catch { save.disabled = false; save.removeAttribute('aria-busy'); status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('div', {}, h('p', { text: t('fail') })))); }
    });
    show(h('div', { class: 'dwrap' }, dhead(t('fq'), t('fq_h', { n: x.ch.length, a: money(x.a, x.cur), app: x.app })), h('div', { class: 'db' }, segEl, err, status),
      h('div', { class: 'df' }, btn(t('cancel'), 'secondary', () => dlg().close()), save)));
    dlg().addEventListener('close', () => opener?.isConnected && S.busy === null && document.activeElement === document.body && opener.focus(), { once: true });
    segEl.querySelector('button').focus();
  }

  // ---------- answer (a): the existing create-subscription dialog, prefilled; same-price warning is the one new thing ----------
  function linkDialog(x, opener) {
    const ro = (label, val) => h('div', { class: 'field' }, h('span', { class: 'lab', text: label }), h('div', { class: 'input ro', dir: 'auto', text: val }));
    // The matched link has this exact price, so in this flow the warning always shows. Build: shown whenever another link on the merchant has the same currency and amount.
    const warn = h('div', { class: 'note-warn', role: 'status' }, ico('warn'), h('span', { text: t('warn', { app: x.app, a: money(x.a, x.cur) }) }));
    const name = h('input', { class: 'input', id: 'l-name', value: '', placeholder: '' }), status = h('div');
    const create = btn(t('l_create'), 'primary', async () => {
      const nm = name.value.trim() || `${x.app} 2`;
      create.disabled = true; create.setAttribute('aria-busy', 'true');
      try { await write(); dlg().close(); removeItem(x, tp('t_new', x.ch.length, { app: nm })); }
      catch { create.disabled = false; create.removeAttribute('aria-busy'); status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('div', {}, h('p', { text: t('fail') })))); }
    });
    show(h('div', { class: 'dwrap' }, dhead(t('l_t'), t('l_note')), h('div', { class: 'db' },
      h('div', { class: 'field' }, h('label', { for: 'l-name', text: t('l_name') }), name),
      ro(t('l_mer'), 'APP STORE BILL'), ro(t('l_amt'), money(x.a, x.cur)), ro(t('l_cyc'), t('cyc')), warn, status),
      h('div', { class: 'df' }, btn(t('cancel'), 'secondary', () => dlg().close()), create)));
    name.focus();
  }

  // ---------- existing charges dialog (unchanged) ----------
  function charges(x) {
    show(h('div', { class: 'dwrap' }, dhead(t('c_t', { app: x.app })), h('div', { class: 'db' },
      h('div', { class: 'total' }, h('span', { text: t('c_total') }), amt(x.a * x.ch.length, x.cur)),
      h('ul', { class: 'list' }, [...x.ch].reverse().map(m => h('li', {}, h('div', { class: 'row static' }, h('span', { class: 'avatar', 'aria-hidden': 'true' }, ico('card')),
        h('span', { class: 'main' }, h('span', { class: 'title', text: 'APP STORE BILL' }), h('span', { class: 'meta', text: mon(m) })), h('span', { class: 'end' }, amt(x.a, x.cur))))))),
      h('div', { class: 'df' }, btn(t('close'), 'primary', () => dlg().close()))));
  }

  // ---------- controls ----------
  $('p-lang').value = lang; $('p-theme').value = qs.get('theme') === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = $('p-theme').value; $('p-state').value = S.state;
  $('p-lang').onchange = e => { lang = e.target.value; render(); };
  $('p-theme').onchange = e => { document.documentElement.dataset.theme = e.target.value; };
  $('p-state').onchange = e => { S.state = e.target.value; render(); };
  $('p-save').onchange = e => { S.save = e.target.value; };
  $('p-reset').onclick = () => { S.items = mk(); S.busy = null; S.state = 'normal'; $('p-state').value = 'normal'; render(); };
  render();
  const step = qs.get('step'); if (step) { const x = S.items[0]; if (step === 'ask') notThis(x, null); if (step === 'link') linkDialog(x, null); if (step === 'charges') charges(x); }
})();
