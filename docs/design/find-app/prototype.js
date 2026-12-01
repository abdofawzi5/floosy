// Task 286 prototype. Made-up data only. No network (the "search" is a timer), no innerHTML.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const ico = name => {
    const s = document.createElementNS(SVGNS, 'svg'), u = document.createElementNS(SVGNS, 'use');
    s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `#i-${name}`); s.append(u);
    return s;
  };
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v; else if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  };

  const T = {
    en: {
      page: 'Subscriptions', open: 'Add or edit a link', note_open: 'Opens the existing link dialog (task 203). Only the Name field changes.',
      title: 'Link to an app', name: 'Name', plan: 'Plan', price: 'Price', dom: 'App website', dom_ph: 'example.com',
      find: 'Find app', finding: 'Searching', privacy: 'The name you typed is sent to Brandfetch only when you press Find app. Nothing is sent while you type.',
      e_empty: 'Type the app name first, then press Find app.',
      head_one: '1 app found for "{q}"', head_many: '{n} apps found for "{q}"', close: 'Close the list', close_b: 'Close',
      pick: 'Use {n}, {d}', picked: 'Filled the name and website from {n}. You can edit both.',
      s_search: 'Searching for "{q}"', s_count_one: '1 app found. Press Tab to open the list.', s_count: '{n} apps found. Press Tab to open the list.',
      none_t: 'No app found for "{q}"', none_b: 'Check the spelling, or type the name and website yourself.',
      net_t: 'Could not search', net_b: 'Check your connection. You can still type the name and website yourself.',
      rl_t: 'Too many searches', rl_b: 'Brandfetch asked us to slow down. Wait a minute, then try again, or type the website yourself.',
      to_t: 'The search took too long', to_b: 'Try again, or type the website yourself.',
      retry: 'Try again', cancel: 'Cancel', save: 'Save', hidden_note: 'Brandfetch client ID not set: the Find app button and the privacy text are not shown. The dialog is exactly as today.',
      cur: 'Last pressed with the Name above.',
    },
    ar: {
      page: 'الاشتراكات', open: 'إضافة رابط أو تعديله', note_open: 'يفتح مربع الرابط الحالي (المهمة 203). الذي يتغير هو حقل الاسم فقط.',
      title: 'ربط بتطبيق', name: 'الاسم', plan: 'الخطة', price: 'السعر', dom: 'موقع التطبيق', dom_ph: 'example.com',
      find: 'ابحث عن التطبيق', finding: 'جارٍ البحث', privacy: 'يُرسل الاسم الذي كتبته إلى Brandfetch فقط عند الضغط على «ابحث عن التطبيق». لا يُرسل شيء أثناء الكتابة.',
      e_empty: 'اكتب اسم التطبيق أولًا ثم اضغط «ابحث عن التطبيق».',
      head_one: 'تطبيق واحد لـ «{q}»', head_many: '{n} تطبيقات لـ «{q}»', close: 'إغلاق القائمة', close_b: 'إغلاق',
      pick: 'استخدم {n}، {d}', picked: 'تمت تعبئة الاسم والموقع من {n}. يمكنك تعديلهما.',
      s_search: 'جارٍ البحث عن «{q}»', s_count_one: 'وُجد تطبيق واحد. اضغط Tab لفتح القائمة.', s_count: 'وُجد {n} تطبيقات. اضغط Tab لفتح القائمة.',
      none_t: 'لم يُعثر على تطبيق باسم «{q}»', none_b: 'راجع الإملاء، أو اكتب الاسم والموقع بنفسك.',
      net_t: 'تعذّر البحث', net_b: 'تحقق من الاتصال. ما زال بإمكانك كتابة الاسم والموقع بنفسك.',
      rl_t: 'عدد كبير من عمليات البحث', rl_b: 'طلبت Brandfetch التمهّل. انتظر دقيقة ثم حاول مرة أخرى، أو اكتب الموقع بنفسك.',
      to_t: 'استغرق البحث وقتًا طويلًا', to_b: 'حاول مرة أخرى، أو اكتب الموقع بنفسك.',
      retry: 'حاول مرة أخرى', cancel: 'إلغاء', save: 'حفظ', hidden_note: 'معرّف Brandfetch غير مضبوط: لا يظهر زر البحث ولا نص الخصوصية. يبقى المربع كما هو اليوم.',
      cur: 'ضُغط الزر مع الاسم أعلاه.',
    },
  };
  let lang = 'en';
  const t = (k, v = {}) => (T[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

  const MANY = [['Netflix', 'netflix.com'], ['Netflix Games', 'netflixgames.com'], ['Netflix Partner Network', 'partner.netflix.net'], ['NetflixDVD', 'dvd.netflix.com'], ['Netflix Life', 'netflixlife.example'], ['Netflix Fans', 'netflixfans.example']];
  const SCN = { many: MANY, one: [MANY[0]] };
  const letter = n => ([...n.trim()][0] || '?').toUpperCase();
  const avatar = n => h('span', { class: 'avatar' }, h('span', { text: letter(n) }));

  // ---------- the dialog ----------
  let timer = null, seq = 0;
  const live = () => $('fa-live');
  const say = m => { live().textContent = m; };

  function openDialog() {
    const dlg = $('dlg'); dlg.setAttribute('aria-labelledby', 'dlgt');
    const hasId = $('p-id').value === 'set';
    const name = h('input', { class: 'input', id: 'sl-name', type: 'text', autocomplete: 'off', dir: 'auto', value: '' });
    const err = h('span', { class: 'err', id: 'sl-name-e', role: 'alert', hidden: true }, ico('warn'), h('span'));
    const panel = h('div', { id: 'fa-panel' });
    const btn = h('button', { class: 'btn secondary fa-btn', type: 'button', id: 'fa-btn', 'aria-describedby': 'fa-priv', onclick: () => search() }, ico('globe'), h('span', { text: t('find') }));
    const dom = h('input', { class: 'input', id: 'sl-dom', type: 'text', dir: 'ltr', autocomplete: 'off', placeholder: t('dom_ph') });
    const setErr = m => { name.setAttribute('aria-invalid', String(!!m)); m ? name.setAttribute('aria-describedby', 'sl-name-e') : name.removeAttribute('aria-describedby'); err.hidden = !m; err.lastChild.textContent = m || ''; };
    const busy = on => { btn.disabled = on; btn.setAttribute('aria-busy', String(on)); btn.lastChild.textContent = on ? `${t('finding')}...` : t('find'); };
    const stop = () => { clearTimeout(timer); seq++; busy(false); };
    const closePanel = (focus) => { stop(); panel.replaceChildren(); say(''); if (focus) btn.focus(); };
    const q = () => name.value.trim();

    const shell = (head, body) => panel.replaceChildren(h('div', { class: 'fa-panel', role: 'group', 'aria-labelledby': 'fa-h',
      onkeydown: e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePanel(true); } } },
      h('div', { class: 'fa-head' }, h('span', { id: 'fa-h', text: head }),
        h('button', { type: 'button', class: 'btn icon', 'aria-label': t('close'), onclick: () => closePanel(true) }, ico('x'))), body));
    const msg = (kind, title, body, retry) => {
      shell(title, h('div', { class: 'fa-body' }, h('div', { class: `notice ${kind}`, role: kind === 'err' ? 'alert' : null }, ico(kind === 'info' ? 'info' : 'warn'), h('div', {}, h('p', { text: body }),
        h('div', { class: 'fa-acts' }, retry && h('button', { type: 'button', class: 'btn secondary', text: t('retry'), onclick: () => search() }),
          h('button', { type: 'button', class: 'btn', text: t('close_b'), onclick: () => closePanel(true) }))))));
      if (kind !== 'err') say(`${title}. ${body}`);
    };
    const results = list => {
      const head = list.length === 1 ? t('head_one', { q: q() }) : t('head_many', { n: list.length, q: q() });
      shell(head, h('ul', { class: 'fa-list' }, ...list.map(([n, d]) => h('li', {}, h('button', { type: 'button', class: 'row', 'aria-label': t('pick', { n, d }), onclick: () => pick(n, d) },
        avatar(n), h('span', { class: 'main' }, h('span', { class: 'title', dir: 'auto', text: n }), h('span', { class: 'meta', dir: 'ltr', text: d })))))));
      say(list.length === 1 ? t('s_count_one') : t('s_count', { n: list.length }));
    };
    const pick = (n, d) => { name.value = n; dom.value = d; setErr(''); dom.removeAttribute('aria-invalid'); closePanel(false); name.focus(); say(t('picked', { n })); toast(t('picked', { n })); };

    function search() {
      if (!q()) { closePanel(false); setErr(t('e_empty')); name.focus(); return; }
      setErr(''); stop(); const my = seq; busy(true);
      shell(t('s_search', { q: q() }), h('div', { class: 'fa-body', role: 'status' }, h('span', { class: 'vh', text: t('finding') }), h('div', { class: 'skel' }), h('div', { class: 'skel' }), h('div', { class: 'skel' })));
      say(t('s_search', { q: q() }));
      const scn = $('p-scn').value; if (scn === 'hang') return;
      timer = setTimeout(() => {
        if (my !== seq) return; busy(false);
        if (scn === 'none') return msg('info', t('none_t', { q: q() }), t('none_b'));
        if (scn === 'net') return msg('err', t('net_t'), t('net_b'), true);
        if (scn === '429') return msg('warn', t('rl_t'), t('rl_b'), true);
        if (scn === 'time') return msg('warn', t('to_t'), t('to_b'), true);
        results(SCN[scn] || MANY);
      }, scn === 'time' ? 1800 : 800);
    }
    // Typing in Name drops any open list (it would be stale) and cancels a search in flight.
    name.addEventListener('input', () => { setErr(''); if (panel.firstChild) closePanel(false); });
    window.faRun = () => { name.value = $('p-scn').value === 'empty' ? '' : 'netflix'; search(); };

    const priv = hasId && h('p', { class: 'hint', id: 'fa-priv' }, ico('info'), h('span', { text: t('privacy') }));
    dlg.replaceChildren(h('form', { novalidate: true, onsubmit: e => e.preventDefault() },
      h('div', { class: 'dh' }, h('h2', { id: 'dlgt', text: t('title') }), h('button', { type: 'button', class: 'btn icon', 'aria-label': t('cancel'), onclick: () => dlg.close() }, ico('x'))),
      h('div', { class: 'db' },
        h('div', { class: 'field' }, h('label', { for: 'sl-name', text: t('name') }), name, hasId && btn, priv, hasId && panel, err),
        h('div', { class: 'field' }, h('label', { for: 'sl-plan', text: t('plan') }), h('input', { class: 'input', id: 'sl-plan', type: 'text', dir: 'auto' })),
        h('div', { class: 'field' }, h('label', { for: 'sl-price', text: t('price') }), h('input', { class: 'input', id: 'sl-price', type: 'text', dir: 'ltr', inputmode: 'decimal' })),
        h('div', { class: 'field' }, h('label', { for: 'sl-dom', text: t('dom') }), dom)),
      h('div', { class: 'df' }, h('button', { type: 'button', class: 'btn', text: t('cancel'), onclick: () => dlg.close() }, ), h('button', { type: 'submit', class: 'btn primary', text: t('save') })),
      h('div', { id: 'fa-live', class: 'vh', role: 'status', 'aria-live': 'polite' })));
    dlg.showModal();
  }

  let toastT = null;
  function toast(m) { const el = $('toast'); el.textContent = m; clearTimeout(toastT); toastT = setTimeout(() => { el.textContent = ''; }, 3500); }

  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = $('p-theme').value;
    $('app').replaceChildren(h('div', { class: 'card page-card' }, h('h2', { text: t('page') }), h('p', { class: 'muted', text: t('note_open') }),
      h('button', { type: 'button', class: 'btn primary', text: t('open'), onclick: openDialog })));
    $('p-note').textContent = $('p-id').value === 'set' ? t('cur') : t('hidden_note');
  }
  $('p-lang').addEventListener('change', e => { lang = e.target.value; $('dlg').open && $('dlg').close(); render(); });
  $('p-theme').addEventListener('change', render);
  $('p-id').addEventListener('change', () => { $('dlg').open && $('dlg').close(); render(); openDialog(); });
  $('p-run').addEventListener('click', () => { if (!$('dlg').open) openDialog(); window.faRun(); });
  $('p-reset').addEventListener('click', () => { $('dlg').open && $('dlg').close(); $('p-scn').value = 'many'; render(); });
  render();
})();
