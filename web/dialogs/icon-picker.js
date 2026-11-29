// Searchable icon picker pop-up: openIconPicker({ current, onPick, trigger }). onPick gets the stored icon name.
// The 16 Suggested icons are bundled; the Lucide library loads lazily (icon-lib.js).
import { h, ico } from '../dom.js';
import { lang, t } from '../i18n.js';
import { openDialog } from '../ui.js';
import { CATEGORY_ICONS, categoryIcon } from '../icons.js';
import { loadLibrary, searchIcons, libName } from '../icon-lib.js';

const T = {
  en: { title: 'Choose an icon', close: 'Close', search: 'Search icons', ph: 'Search, for example food', help: 'Search uses English words and tags.', clear: 'Clear search',
    sug: 'Suggested', all: 'All icons', res: 'Results', loading: 'Loading icons…', partial: 'Only the suggested icons are searched until the full library loads.',
    fail: 'Couldn’t load more icons. Check your connection.', retry: 'Retry', none: 'No icons match', none_h: 'Try another word, such as food or car.',
    n_all: '{n} icons', n_q: 'Showing {n} for “{q}”', more: 'Keep typing to narrow the list.', selected: 'Selected: {n}',
    utensils: 'Food', cart: 'Cart', car: 'Car', zap: 'Bills', heart: 'Health', bag: 'Shopping', sub: 'Subscriptions', terminal: 'Terminal', calendar: 'Calendar', gift: 'Gift', home: 'Home', plane: 'Travel', book: 'Education', coffee: 'Coffee', phone: 'Phone', card: 'Card' },
  ar: { title: 'اختر أيقونة', close: 'إغلاق', search: 'بحث في الأيقونات', ph: 'ابحث، مثلًا food', help: 'يعتمد البحث على كلمات ووسوم إنجليزية.', clear: 'مسح البحث',
    sug: 'مقترحة', all: 'كل الأيقونات', res: 'النتائج', loading: 'جارٍ تحميل الأيقونات…', partial: 'يشمل البحث الأيقونات المقترحة فقط حتى تكتمل المكتبة.',
    fail: 'تعذّر تحميل المزيد من الأيقونات. تحقق من اتصالك.', retry: 'إعادة المحاولة', none: 'لا توجد أيقونات مطابقة', none_h: 'جرّب كلمة أخرى مثل food أو car.',
    n_all: '{n} أيقونة', n_q: 'عرض {n} لـ «{q}»', more: 'اكتب أكثر لتضييق القائمة.', selected: 'المحددة: {n}',
    utensils: 'طعام', cart: 'عربة', car: 'سيارة', zap: 'فواتير', heart: 'صحة', bag: 'تسوق', sub: 'اشتراكات', terminal: 'طرفية', calendar: 'تقويم', gift: 'هدية', home: 'منزل', plane: 'سفر', book: 'تعليم', coffee: 'قهوة', phone: 'هاتف', card: 'بطاقة' },
};
const tr = (k, v) => t(T, k, v);
const BROWSE = 96, MAX = 120;
const SUG_BY_LIB = Object.fromEntries(CATEGORY_ICONS.map(k => [libName(k), k]));

// Pure: next roving index for an arrow key in a grid of n cells with `cols` columns (-1 = stay).
export function nextIndex(i, key, n, cols, rtl) {
  const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: cols, ArrowUp: -cols }[key];
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (step === undefined) return -1;
  const j = i + step;
  return j < 0 || j >= n ? -1 : j;
}

export function openIconPicker({ current, onPick, trigger } = {}) {
  const sel = libName(current);
  const dlg = h('dialog', { class: 'ip', 'aria-labelledby': 'ip-title' });
  const label = v => (CATEGORY_ICONS.includes(v) ? tr(v) : libName(v) || v);
  const state = { lib: null, status: 'loading', q: '' };
  const foot = h('p', { class: 'ip-foot muted', 'aria-live': 'off' });
  const count = h('p', { class: 'muted ip-count', role: 'status' });
  const body = h('div', { class: 'ip-body' });
  const showSel = name => { foot.textContent = tr('selected', { n: name || (sel ? label(current) : '—') }); };

  const cell = value => {
    const name = label(value), on = libName(value) === sel;
    return h('button', { class: 'ip-cell', type: 'button', role: 'option', 'aria-selected': String(on), 'aria-label': name, title: name, tabindex: '-1', 'data-v': value,
      on: { click: () => { onPick?.(value); dlg.close(); } } },
      categoryIcon(value), on && h('span', { class: 'ip-badge' }, ico('check')));
  };
  const group = (title, values, extra) => {
    const id = `ip-g${Math.random().toString(36).slice(2, 7)}`;
    return h('section', { class: 'ip-sec' }, h('h3', { id, text: title }),
      h('div', { class: 'ip-grid', role: 'listbox', 'aria-labelledby': id }, ...values.map(cell)), extra);
  };
  const cells = () => [...body.querySelectorAll('.ip-cell')];
  const rove = el => { cells().forEach(c => c.setAttribute('tabindex', c === el ? '0' : '-1')); };

  function render() {
    const q = state.q.trim().toLowerCase(), ready = state.status === 'ready';
    const sug = CATEGORY_ICONS.filter(k => !q || [k, libName(k), tr(k)].some(s => s.toLowerCase().includes(q)));
    const parts = [];
    let n;
    if (!q) {
      parts.push(group(tr('sug'), CATEGORY_ICONS));
      if (ready) {
        const rest = Object.keys(state.lib).sort().filter(k => !SUG_BY_LIB[k]);
        parts.push(group(tr('all'), rest.slice(0, BROWSE), rest.length > BROWSE && h('p', { class: 'muted', text: tr('more') })));
      } else if (state.status === 'error') {
        parts.push(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('div', { class: 'grow' }, h('p', { text: tr('fail') }),
          h('button', { class: 'btn btn-secondary', type: 'button', text: tr('retry'), on: { click: fetchLib } }))));
      } else {
        parts.push(h('section', { class: 'ip-sec' }, h('h3', { text: tr('all') }), h('div', { class: 'ip-grid' }, ...Array.from({ length: 12 }, () => h('div', { class: 'ip-cell skel' })))));
      }
      n = CATEGORY_ICONS.length + (ready ? Object.keys(state.lib).length - Object.keys(SUG_BY_LIB).filter(k => Object.hasOwn(state.lib, k)).length : 0);
      count.textContent = ready ? tr('n_all', { n }) : state.status === 'error' ? '' : tr('loading');
    } else {
      const vals = ready ? searchIcons(state.lib, q, MAX).map(k => SUG_BY_LIB[k] || k) : sug;
      if (vals.length) parts.push(group(tr('res'), vals));
      else parts.push(h('div', { class: 'empty' }, h('h3', { text: tr('none') }), h('p', { class: 'muted', text: tr('none_h') }),
        h('button', { class: 'btn btn-secondary', type: 'button', text: tr('clear'), on: { click: () => setQuery('') } })));
      if (!ready) parts.push(state.status === 'error'
        ? h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('div', { class: 'grow' }, h('p', { text: tr('fail') }), h('button', { class: 'btn btn-secondary', type: 'button', text: tr('retry'), on: { click: fetchLib } })))
        : h('p', { class: 'muted', text: tr('partial') }));
      count.textContent = tr('n_q', { n: vals.length, q: state.q.trim() });
    }
    body.replaceChildren(...parts);
    rove(cells().find(c => c.getAttribute('aria-selected') === 'true') || cells()[0]);
  }

  function fetchLib() {
    state.status = 'loading'; render();
    loadLibrary().then(lib => { state.lib = lib; state.status = 'ready'; }, () => { state.status = 'error'; }).then(() => { if (dlg.isConnected) render(); });
  }

  const input = h('input', { class: 'input', type: 'search', id: 'ip-q', 'aria-label': tr('search'), placeholder: tr('ph'), autocomplete: 'off', 'aria-describedby': 'ip-h',
    on: { input: () => { clearBtn.hidden = !input.value; clearTimeout(timer); timer = setTimeout(() => { state.q = input.value; render(); }, 150); },
      keydown: e => { if (e.key === 'ArrowDown') { const c = body.querySelector('.ip-cell[tabindex="0"]'); if (c) { e.preventDefault(); c.focus(); } } } } });
  let timer;
  const setQuery = v => { input.value = v; clearBtn.hidden = !v; state.q = v; render(); input.focus(); };
  const clearBtn = h('button', { class: 'icon-btn ip-clear', type: 'button', hidden: true, 'aria-label': tr('clear'), on: { click: () => setQuery('') } }, ico('x'));

  body.addEventListener('keydown', e => {
    const all = cells(), i = all.indexOf(document.activeElement);
    if (i < 0) return;
    const grid = document.activeElement.parentElement;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 1;
    const j = nextIndex(i, e.key, all.length, cols, lang() === 'ar');
    if (j < 0) return;
    e.preventDefault(); rove(all[j]); all[j].focus();
  });
  const hover = e => { const c = e.target.closest?.('.ip-cell[data-v]'); showSel(c ? label(c.dataset.v) : null); };
  body.addEventListener('focusin', hover); body.addEventListener('mouseover', hover);
  body.addEventListener('focusin', e => { if (e.target.classList.contains('ip-cell')) rove(e.target); });
  body.addEventListener('mouseleave', () => showSel(null));

  dlg.append(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'ip-title', text: tr('title') }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg.close() } }, ico('x'))),
    h('div', { class: 'ip-search' }, h('div', { class: 'ip-in' }, input, clearBtn), h('span', { class: 'help muted', id: 'ip-h', text: tr('help') }), count),
    body, foot);
  dlg.addEventListener('close', () => { clearTimeout(timer); dlg.remove(); if (trigger?.isConnected) trigger.focus(); });
  document.body.append(dlg);
  showSel(null); render();
  openDialog(dlg);
  input.focus();
  fetchLib();
}
