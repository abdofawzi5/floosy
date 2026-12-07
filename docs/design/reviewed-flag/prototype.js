// Task 442 prototype. Made-up data only. No network, no innerHTML: all text goes through textContent.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const ico = (n, c = 'ico') => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('class', c); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `#i-${n}`); s.append(u); return s; };
  const h = (tag, a = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(a)) {
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v; else if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  };

  const T = {
    en: {
      rv: 'Review', tx: 'Transactions', close: 'Close', cancel: 'Cancel', retry: 'Try again', loading: 'Loading',
      unchanged: 'Unchanged: merchant inbox and "what\'s missing" cards sit below.', inbox: 'Merchants without a category', miss: 'Needs a website',
      un_t: 'Unreviewed transactions', un_sub: 'Check each one, then mark it reviewed. A reviewed transaction is locked.', un_meta: '{n} to review', un_shown: 'Showing {a} of {n}, newest first.',
      more: 'Show {n} more', mark: 'Mark reviewed', mark_x: 'Mark {n} reviewed', marked: 'Marked reviewed. To undo, open it in Transactions.', mark_fail: 'Could not mark it reviewed. Try again.',
      all_t: 'All caught up', all_b: 'Nothing to review. New transactions appear here after a sync.', err_t: 'Could not load', err_b: 'Check your connection and try again.',
      reviewed: 'Reviewed', unrev: 'Mark not reviewed', unrev_done: 'Marked not reviewed. You can edit it again.', unrev_fail: 'Could not unlock it. Try again.',
      lock_t: 'Reviewed and locked', lock_b: 'You cannot change a reviewed transaction. Mark it not reviewed to edit it.',
      lock_toast: 'This transaction is reviewed and locked. Mark it not reviewed in Transactions first.',
      dirty: 'Save your changes first, then mark it reviewed.', saved: 'Saved', save_fail: 'Could not save. Nothing was changed.',
      d_title: 'Transaction', edit: 'Edit', delete: 'Delete', save: 'Save', cat: 'Category', note: 'Note', sub: 'Subscription', worth: 'Worth it?', yes: 'Yes', no: 'No', tags: 'Tags', auto: 'Automatic', none: 'No note',
      empty_list: 'No transactions', today: '14 Nov 2026', yest: '13 Nov 2026', older: '10 Nov 2026', manual: 'Manual',
      m1: 'Corner Market', m2: 'Metro Ride', m3: 'Nile Pharmacy', m4: 'StreamBox', m5: 'City Cafe', m6: 'Fuel Station', m7: 'Book House', m8: 'Cloud Storage', m9: 'Bakery Lane', m10: 'Online Shop', m11: 'Gym Club', m12: 'Phone Credit',
      c_groc: 'Groceries', c_trans: 'Transport', c_health: 'Health', c_ent: 'Entertainment', c_food: 'Food and dining',
      note_ph: 'Add a note', pend: 'Everyday card',
    },
    ar: {
      rv: 'المراجعة', tx: 'العمليات', close: 'إغلاق', cancel: 'إلغاء', retry: 'حاول مرة أخرى', loading: 'جارٍ التحميل',
      unchanged: 'دون تغيير: صندوق التجار وبطاقات "ما ينقص" أدناه.', inbox: 'تجار بلا فئة', miss: 'يحتاج موقعًا',
      un_t: 'عمليات غير مراجعة', un_sub: 'افحص كل عملية ثم علّمها كمراجعة. العملية المراجعة تصبح مقفلة.', un_meta: '{n} للمراجعة', un_shown: 'يظهر {a} من {n}، الأحدث أولًا.',
      more: 'اعرض {n} أخرى', mark: 'علّم كمراجعة', mark_x: 'علّم {n} كمراجعة', marked: 'تم التعليم كمراجعة. للتراجع افتحها من العمليات.', mark_fail: 'تعذّر التعليم كمراجعة. حاول مرة أخرى.',
      all_t: 'كل شيء مراجع', all_b: 'لا شيء للمراجعة. تظهر العمليات الجديدة هنا بعد المزامنة.', err_t: 'تعذّر التحميل', err_b: 'تحقق من الاتصال وحاول مرة أخرى.',
      reviewed: 'مراجعة', unrev: 'علّم كغير مراجعة', unrev_done: 'تم التعليم كغير مراجعة. يمكنك تعديلها الآن.', unrev_fail: 'تعذّر فتح القفل. حاول مرة أخرى.',
      lock_t: 'مراجعة ومقفلة', lock_b: 'لا يمكن تغيير عملية مراجعة. علّمها كغير مراجعة لتعديلها.',
      lock_toast: 'هذه العملية مراجعة ومقفلة. علّمها كغير مراجعة من العمليات أولًا.',
      dirty: 'احفظ تغييراتك أولًا، ثم علّمها كمراجعة.', saved: 'تم الحفظ', save_fail: 'تعذّر الحفظ. لم يتغيّر شيء.',
      d_title: 'العملية', edit: 'تعديل', delete: 'حذف', save: 'حفظ', cat: 'الفئة', note: 'ملاحظة', sub: 'الاشتراك', worth: 'هل تستحق؟', yes: 'نعم', no: 'لا', tags: 'الوسوم', auto: 'تلقائي', none: 'لا ملاحظة',
      empty_list: 'لا توجد عمليات', today: '14 نوفمبر 2026', yest: '13 نوفمبر 2026', older: '10 نوفمبر 2026', manual: 'يدوي',
      m1: 'سوق الزاوية', m2: 'مترو', m3: 'صيدلية النيل', m4: 'ستريم بوكس', m5: 'كافيه المدينة', m6: 'محطة وقود', m7: 'بيت الكتب', m8: 'تخزين سحابي', m9: 'مخبز الحارة', m10: 'متجر إلكتروني', m11: 'نادي رياضي', m12: 'رصيد هاتف',
      c_groc: 'بقالة', c_trans: 'مواصلات', c_health: 'صحة', c_ent: 'ترفيه', c_food: 'مطاعم',
      note_ph: 'أضف ملاحظة', pend: 'البطاقة اليومية',
    },
  };
  const S = { lang: 'en', theme: 'light', view: 'review', state: 'normal', save: 'ok', shown: 5, dirty: false, txs: [], open: null };
  const t = (k, v = {}) => (T[S.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const fmt = n => new Intl.NumberFormat(S.lang === 'ar' ? 'ar-EG' : 'en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  const amt = n => h('span', { class: 'amt' }, h('span', { class: 'cur', text: S.lang === 'ar' ? 'ج.م ' : 'EGP ' }), fmt(n));

  const seed = () => {
    const base = [['m1', 'c_groc', 312.5, 'today'], ['m2', 'c_trans', 14, 'today'], ['m3', 'c_health', 186, 'yest'], ['m4', 'c_ent', 129, 'yest'], ['m5', 'c_food', 94.75, 'yest'], ['m6', 'c_trans', 420, 'older'],
      ['m7', 'c_ent', 250, 'older'], ['m8', 'c_ent', 59.99, 'older'], ['m9', 'c_food', 38, 'older'], ['m10', 'c_groc', 780, 'older'], ['m11', 'c_health', 650, 'older'], ['m12', 'c_trans', 100, 'older']];
    S.txs = base.map(([m, c, a, d], i) => ({ id: i + 1, m, c, a, d, reviewed: i === 2 || i === 5 || i === 8, manual: i === 4, note: i === 0 ? 'Weekly shop' : '' }));
  };
  const unreviewed = () => S.txs.filter(x => !x.reviewed);

  // ---------- toast / ui helpers ----------
  const toast = s => { const el = $('toast'); el.textContent = s; clearTimeout(toast.id); toast.id = setTimeout(() => { el.textContent = ''; }, 5000); };
  const notice = (kind, title, body, ...extra) => h('div', { class: `notice ${kind}`, role: kind === 'err' ? 'alert' : 'status' }, ico(kind === 'info' ? 'info' : 'warn'),
    h('div', {}, title && h('b', { text: title }), h('p', { text: body }), ...extra));
  const stateBox = (icon, title, body, retry) => h('div', { class: 'empty' }, ico(icon, 'ico'), h('h2', { text: title }), h('p', { text: body }), retry && h('button', { class: 'btn primary', type: 'button', text: t('retry'), onclick: render }));
  const skeleton = () => h('div', { role: 'status', 'aria-label': t('loading') }, h('div', { class: 'skel' }), h('div', { class: 'skel' }), h('div', { class: 'skel' }));

  // write that may fail: returns true when ok
  const tryWrite = () => {
    if (S.save === 'fail') { toast(t('mark_fail')); return false; }
    if (S.save === 'locked') { toast(t('lock_toast')); return false; }
    return true;
  };

  // ---------- shared transaction row (TxRow) ----------
  const txRow = (x, { action, reviewedChip = false, onClick }) => {
    const title = t(x.m), meta = `${t(x.d)} · ${t(x.c)}`;
    return h('div', { class: 'txline' },
      h('button', { class: 'row tx', type: 'button', onclick: onClick, 'aria-label': `${title}, ${fmt(x.a)}, ${meta}${x.reviewed ? ', ' + t('reviewed') : ''}` },
        h('span', { class: 'tile' }, ico('card')),
        h('span', { class: 'main' }, h('span', { class: 'title', text: title }), h('span', { class: 'meta', text: meta }),
          (reviewedChip && x.reviewed) && h('span', {}, h('span', { class: 'chip ok' }, ico('check'), t('reviewed')))),
        h('span', { class: 'end' }, amt(x.a))),
      action);
  };

  // ---------- Review page ----------
  function markReviewed(x, fromDialog) {
    if (!tryWrite()) return;
    x.reviewed = true; S.dirty = false;
    if (fromDialog) $('dlg').close();
    toast(t('marked')); render(); // no Undo here: undo is only on the Transactions page
  }
  function reviewScreen() {
    const list = unreviewed();
    const stack = h('div', { class: 'stack' });
    const above = h('div', { class: 'stack' },
      h('p', { class: 'cap', text: t('unchanged') }),
      h('section', { class: 'card' }, h('h2', { text: t('inbox') }), h('div', { class: 'row static' }, h('span', { class: 'tile' }, ico('card')), h('span', { class: 'main' }, h('span', { class: 'title', text: t('m10') })))),
      h('section', { class: 'card' }, h('h2', { text: t('miss') }), h('div', { class: 'row static' }, h('span', { class: 'tile' }, ico('card')), h('span', { class: 'main' }, h('span', { class: 'title', text: t('m8') })))));
    const sec = h('section', { class: 'card', 'aria-labelledby': 'un-h' });
    sec.append(h('div', { class: 'sec-head' }, h('h2', { id: 'un-h', text: t('un_t') }), h('span', { class: 'badge', text: String(list.length) })),
      h('p', { class: 'sec-sub', text: t('un_sub') }));
    const ul = h('ul', { class: 'list' });
    for (const x of list.slice(0, S.shown)) {
      ul.append(h('li', {}, txRow(x, { onClick: () => openDetail(x), action: h('button', { class: 'btn icon ok', type: 'button', title: t('mark_x', { n: t(x.m) }), 'aria-label': t('mark_x', { n: t(x.m) }), onclick: () => markReviewed(x, false) }, ico('check')) })));
    }
    sec.append(ul);
    if (list.length > S.shown) {
      sec.append(h('p', { class: 'cap', text: t('un_shown', { a: S.shown, n: list.length }) }),
        h('button', { class: 'btn more', type: 'button', text: t('more', { n: Math.min(5, list.length - S.shown) }), onclick: () => { S.shown += 5; render(); } }));
    }
    stack.append(sec, above);
    return stack;
  }

  // ---------- Transactions page ----------
  function txScreen() {
    const out = h('div', { class: 'card' });
    for (const d of ['today', 'yest', 'older']) {
      const rows = S.txs.filter(x => x.d === d);
      if (!rows.length) continue;
      out.append(h('div', { class: 'day', text: t(d) }), h('ul', { class: 'list' }, rows.map(x => h('li', {}, txRow(x, { reviewedChip: true, onClick: () => openDetail(x) })))));
    }
    return out;
  }

  // ---------- detail dialog ----------
  function openDetail(x) { S.open = x.id; S.dirty = false; drawDialog(); const d = $('dlg'); if (!d.open) d.showModal(); }
  function drawDialog() {
    const x = S.txs.find(v => v.id === S.open), d = $('dlg'), lock = x.reviewed, dis = lock ? { disabled: true } : {};
    d.replaceChildren();
    const close = () => { d.close(); S.open = null; };
    const markBtn = lock
      ? h('button', { class: 'btn out', type: 'button', text: t('unrev'), onclick: () => {
          if (S.save === 'fail') { toast(t('unrev_fail')); return; }
          x.reviewed = false; toast(t('unrev_done')); drawDialog(); render(); } })
      : h('button', { class: 'btn out', type: 'button', disabled: S.dirty || null, onclick: () => markReviewed(x, true) }, ico('check'), t('mark'));
    const note = h('textarea', { class: 'input', id: 'f-note', rows: 2, placeholder: t('note_ph'), ...dis, oninput: e => { S.dirty = e.target.value !== x.note; markBtn.disabled = S.dirty; hint.hidden = !S.dirty; } });
    note.value = x.note;
    const hint = h('p', { class: 'hint', hidden: true }, ico('info'), t('dirty'));
    const sel = (lab, val) => h('div', { class: 'field' }, h('span', { class: 'lab', text: lab }), h('button', { type: 'button', class: 'cb-btn', ...dis }, h('span', { class: 'lbl', text: val }), ico('down')));
    const worth = h('div', { class: 'field' }, h('span', { class: 'lab', text: t('worth') }), h('div', { class: 'seg' }, h('button', { type: 'button', 'aria-pressed': 'false', ...dis, text: t('yes') }), h('button', { type: 'button', 'aria-pressed': 'false', ...dis, text: t('no') })));
    const tags = h('div', { class: 'field' }, h('span', { class: 'lab', text: t('tags') }), h('div', { class: 'ex' }, h('button', { type: 'button', class: 'chip', ...dis, text: t(x.c) })));
    const body = h('div', { class: `db${lock ? ' locked' : ''}` },
      h('div', { class: 'dsum' }, h('span', { class: 't', text: t(x.m) }), h('span', { class: 'muted' }, amt(x.a), ` · ${t(x.d)}`), h('span', { class: 'muted', text: t('pend') }),
        h('div', { class: 'ex' }, lock && h('span', { class: 'chip ok' }, ico('check'), t('reviewed')), x.manual && h('span', { class: 'chip', text: t('manual') }))),
      lock && notice('info', t('lock_t'), t('lock_b'), markBtn),     // one Notice for the whole dialog, with the unlock action
      !lock && h('div', {}, markBtn, hint),
      sel(t('cat'), t(x.c)), h('div', { class: 'field' }, h('label', { for: 'f-note', text: t('note') }), note),
      sel(t('sub'), t('auto')), worth, tags);
    d.append(h('div', { class: 'dwrap', role: 'document' },
      h('div', { class: 'dh' }, h('h2', { text: t('d_title') }), h('button', { class: 'btn icon', type: 'button', 'aria-label': t('close'), onclick: close }, ico('x'))), body,
      h('div', { class: 'df' },
        h('button', { class: 'btn', type: 'button', ...dis, text: x.manual ? t('delete') : t('edit') }),
        h('button', { class: 'btn', type: 'button', text: t('cancel'), onclick: close }),
        h('button', { class: 'btn primary', type: 'button', ...dis, text: t('save'), onclick: () => { if (S.save !== 'ok') { toast(S.save === 'locked' ? t('lock_toast') : t('save_fail')); return; } x.note = note.value; S.dirty = false; toast(t('saved')); close(); render(); } }))));
  }

  // ---------- page ----------
  function render() {
    document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.dataset.theme = S.theme;
    const app = $('app'); app.replaceChildren(h('div', { class: 'pagehead' }, h('h1', { text: S.view === 'review' ? t('rv') : t('tx') })));
    let body;
    if (S.state === 'loading') body = skeleton();
    else if (S.state === 'error') body = stateBox('warn', t('err_t'), t('err_b'), true);
    else if (S.view === 'review') body = (S.state === 'empty' || unreviewed().length === 0) ? stateBox('check', t('all_t'), t('all_b')) : reviewScreen();
    else body = S.state === 'empty' ? stateBox('card', t('empty_list'), '') : txScreen();
    app.append(body);
    $('p-note').textContent = S.view === 'review'
      ? 'Review: unreviewed section sits at the top, above the merchant inbox and missing cards. One check button per row, no checkboxes. After marking: row leaves, toast, no Undo. Tap a row to open the detail dialog and edit first. Try "Next write: Fails / Hits a locked row". All-clear shows when this section is empty too.'
      : 'Transactions: reviewed rows carry a "Reviewed" chip. Open a reviewed row (e.g. Nile Pharmacy): every control is disabled, one notice explains, "Mark not reviewed" unlocks in place. Open an unreviewed row: type in Note, then "Mark reviewed" disables until you save.';
  }

  const bind = (id, key, fn) => $(id).addEventListener('change', e => { S[key] = e.target.value; if (fn) fn(); render(); });
  bind('p-view', 'view'); bind('p-lang', 'lang'); bind('p-theme', 'theme'); bind('p-state', 'state'); bind('p-save', 'save');
  $('p-reset').addEventListener('click', () => { seed(); S.shown = 5; S.state = 'normal'; S.save = 'ok'; ['p-state', 'p-save'].forEach(i => { $(i).value = i === 'p-state' ? 'normal' : 'ok'; }); render(); });
  const q = new URLSearchParams(location.search);
  if (q.get('lang')) { S.lang = q.get('lang'); $('p-lang').value = S.lang; }
  if (q.get('theme')) { S.theme = q.get('theme'); $('p-theme').value = S.theme; }
  if (q.get('view')) { S.view = q.get('view'); $('p-view').value = S.view; }
  seed(); render();
  if (q.get('open')) openDetail(S.txs[Number(q.get('open')) - 1]);
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
})();
