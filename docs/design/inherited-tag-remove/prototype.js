// Task 462 prototype. Made-up data only. No network, no innerHTML: text via textContent.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const P = { x: 'M18 6 6 18M6 6l12 12', tag: 'M20 12 12 20a2 2 0 0 1-3 0l-6-6V4h10l7 7a2 2 0 0 1 0 1zM7.5 8.5h.01', corner: 'M15 10l5 5-5 5M4 4v7a4 4 0 0 0 4 4h12', undo: 'M3 7v6h6M3 13a9 9 0 1 0 3-7', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', warn: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' };
  const ico = (n, c = '') => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('class', `ico ${c}`); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', P[n]); s.append(p); return s; };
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
      title: 'Transaction', sum: 'Corner Market, 14 Nov 2026', tags: 'Tags', hand_help: 'Tap a tag to add or remove it.',
      inh: 'Inherited tags', inh_help: 'Removing an inherited tag means it no longer applies to this transaction: not in its tags, totals, or spending rule.',
      from_cat: 'From category {c}', from_acc: 'From account {a}', from_both: 'From category {c} and account {a}',
      removed: 'Removed', remove: 'Remove tag {n} from this transaction', restore: 'Restore', restore_l: 'Restore tag {n}',
      s_rm: 'Removed tag {n} from this transaction.', s_re: 'Restored tag {n}.', saving: 'Saving...',
      fail: 'Could not change the tag. Nothing was changed.', fail_t: 'Not saved', retry: 'Try again',
      lock_t: 'Reviewed and locked', lock_b: 'You cannot change a reviewed transaction. Mark it not reviewed to edit it.',
      c: 'Groceries', a: 'Everyday card', trip: 'Trip', family: 'Family', cairo: 'Cairo', work: 'Work',
    },
    ar: {
      title: 'العملية', sum: 'سوق الزاوية، 14 نوفمبر 2026', tags: 'الوسوم', hand_help: 'اضغط على وسم لإضافته أو إزالته.',
      inh: 'وسوم موروثة', inh_help: 'إزالة وسم موروث تعني أنه لا ينطبق على هذه العملية: لا في وسومها ولا في المجاميع ولا في قاعدة الإنفاق.',
      from_cat: 'من الفئة {c}', from_acc: 'من الحساب {a}', from_both: 'من الفئة {c} والحساب {a}',
      removed: 'تمت الإزالة', remove: 'أزل الوسم {n} من هذه العملية', restore: 'استعادة', restore_l: 'استعد الوسم {n}',
      s_rm: 'تمت إزالة الوسم {n} من هذه العملية.', s_re: 'تمت استعادة الوسم {n}.', saving: 'جارٍ الحفظ...',
      fail: 'تعذّر تغيير الوسم. لم يتغيّر شيء.', fail_t: 'لم يتم الحفظ', retry: 'حاول مرة أخرى',
      lock_t: 'مراجعة ومقفلة', lock_b: 'لا يمكن تغيير عملية مراجعة. علّمها كغير مراجعة لتعديلها.',
      c: 'بقالة', a: 'البطاقة اليومية', trip: 'رحلة', family: 'عائلة', cairo: 'القاهرة', work: 'عمل',
    },
  };
  const INIT = () => [
    { id: 'trip', src: 'cat', color: 'var(--pal-1)', off: false },
    { id: 'family', src: 'acc', color: 'var(--pal-2)', off: false },
    { id: 'cairo', src: 'both', color: 'var(--pal-3)', off: true },
  ];
  let lang = 'en', reviewed = false, busy = null, failed = null, items = INIT();
  const t = (k, v = {}) => T[lang][k].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const say = m => { $('live').textContent = ''; $('live').textContent = m; };

  const chip = x => {
    const n = t(x.id), lock = reviewed || busy !== null;
    const from = t(`from_${x.src}`, { c: t('c'), a: t('a') });
    const small = x.off ? t('removed') : from;
    const kids = [ico('corner', 'corner'), ico('tag', 'tag'), h('span', { class: 'nm', text: n }), h('small', { text: `· ${small}` })];
    const style = `--c:${x.color}`;
    if (!x.off) kids.push(h('button', { type: 'button', class: 'x', 'aria-label': t('remove', { n }), disabled: lock, onclick: () => change(x, true) }, ico('x')));
    return h('li', { class: 'item' },
      h('span', { class: `chip${x.off ? ' struck' : ''}`, style }, kids),
      x.off && h('button', { type: 'button', class: 'btn', 'aria-label': t('restore_l', { n }), disabled: lock, onclick: () => change(x, false) }, ico('undo'), t('restore')),
      busy === x.id && h('span', { class: 'saving', text: t('saving') }));
  };

  function change(x, off) {
    if (busy || reviewed) return;
    failed = null; busy = x.id; render();
    const mode = $('p-save').value;
    setTimeout(() => {
      busy = null;
      if (mode === 'fail') { failed = { x, off }; say(t('fail')); } else { x.off = off; say(t(off ? 's_rm' : 's_re', { n: t(x.id) })); }
      render();
    }, mode === 'slow' ? 1500 : 300);
  }

  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $('d-title').textContent = t('title'); $('d-sum').textContent = t('sum');
    $('h-hand').textContent = t('tags'); $('hand-help').textContent = t('hand_help');
    $('h-inh').textContent = t('inh'); $('inh-help').textContent = t('inh_help');
    $('hand').replaceChildren(...['work'].map(id => h('span', { class: 'chip', style: '--c:var(--pal-4)' }, ico('tag', 'tag'), h('span', { text: t(id) }))));
    $('lock').replaceChildren(...(reviewed ? [h('div', { class: 'notice info', role: 'note' }, ico('lock'), h('div', {}, h('b', { text: t('lock_t') }), t('lock_b')))] : []));
    $('inh').replaceChildren(...items.map(chip));
    $('err').replaceChildren(...(failed ? [h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('div', {}, h('b', { text: t('fail_t') }), t('fail'), h('div', {}, h('button', { type: 'button', class: 'btn', text: t('retry'), onclick: () => change(failed.x, failed.off) }))))] : []));
  }

  $('p-lang').onchange = e => { lang = e.target.value; render(); };
  $('p-theme').onchange = e => { document.documentElement.dataset.theme = e.target.value; };
  $('p-rev').onchange = e => { reviewed = e.target.checked; render(); };
  $('p-reset').onclick = () => { items = INIT(); failed = null; busy = null; render(); };
  const q = new URLSearchParams(location.search);
  if (q.get('lang') === 'ar') { lang = 'ar'; $('p-lang').value = 'ar'; }
  if (q.get('theme') === 'dark') { document.documentElement.dataset.theme = 'dark'; $('p-theme').value = 'dark'; }
  if (q.get('reviewed') === '1') { reviewed = true; $('p-rev').checked = true; }
  render();
})();
