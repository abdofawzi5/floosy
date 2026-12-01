// Transactions: server-side filters and paging on v_transactions. Filter state survives re-renders until the URL params change.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, dayLabel, cairoMonth, prevMonth, monthLabel } from '../format.js';
import { chip, chipOf, monthPicker, pageHeader, listRow, moneyNode, dialogShell, dialogFooter, openDialog, stateLoading, stateEmpty, stateError } from '../ui.js';
import { categoryIcon } from '../icons.js';
import { combobox } from '../combobox.js';
import { load, category, tag, name, palVar, rowLabel, latestBankSms } from '../data.js';

const T = {
  en: { title: 'Transactions', filters: 'Filters', done: 'Done', clear_all: 'Clear all', search_c: 'Search', uncat: 'Uncategorised', active: 'Active filters', search: 'Search merchant or note', show: 'Show', cat: 'Category', acct: 'Account', tag: 'Tag',
    all: 'All activity', exp: 'Expenses', cash: 'Cash expenses', usd: 'Dollar charges', pend: 'Waiting for a rate', mov: 'Money moving', edited: 'Edited', hidden: 'Hidden', no_hidden: 'Nothing is hidden', no_hidden_b: 'Transactions you hide appear here, so you can unhide them.',
    all_cats: 'All categories', all_acc: 'All accounts', all_tags: 'All tags', no_tag: 'No tag', off: 'Disabled',
    n_shown: '{n} shown', tag_sum: 'Expenses shown: {a}', more: 'Load more', loading_more: 'Loading',
    empty: 'No transactions in {m}', empty_b: 'Add a transaction to get started.', add: 'Add transaction',
    none: 'No matching transactions', none_b: 'Try different filters.', cash_paid: 'Paid in cash',
    k_charge: 'Card charge', k_refund: 'Refund', k_declined: 'Declined', k_atm: 'Cash withdrawal', k_xfer_out: 'Transfer out',
    k_xfer_in: 'Transfer in', k_salary: 'Salary', k_card_payment: 'Card payment', k_cash_expense: 'Cash expense', k_other: 'Transaction' },
  ar: { title: 'المعاملات', filters: 'المرشحات', done: 'تم', clear_all: 'مسح الكل', search_c: 'بحث', uncat: 'بدون تصنيف', active: 'المرشحات النشطة', search: 'ابحث في التاجر أو الملاحظة', show: 'عرض', cat: 'التصنيف', acct: 'الحساب', tag: 'الوسم',
    all: 'كل النشاط', exp: 'المصروفات', cash: 'مصروفات نقدية', usd: 'مشتريات بالدولار', pend: 'بانتظار السعر', mov: 'أموال منقولة', edited: 'معدّل', hidden: 'مخفية', no_hidden: 'لا شيء مخفي', no_hidden_b: 'المعاملات التي تخفيها تظهر هنا لتتمكن من إظهارها.',
    all_cats: 'كل التصنيفات', all_acc: 'كل الحسابات', all_tags: 'كل الوسوم', no_tag: 'بدون وسم', off: 'معطّل',
    n_shown: '{n} معروضة', tag_sum: 'المصروفات المعروضة: {a}', more: 'عرض المزيد', loading_more: 'جارٍ التحميل',
    empty: 'لا توجد معاملات في {m}', empty_b: 'أضف معاملة للبدء.', add: 'إضافة معاملة',
    none: 'لا توجد معاملات مطابقة', none_b: 'جرّب مرشحات أخرى.', cash_paid: 'مدفوع نقدًا',
    k_charge: 'عملية بالبطاقة', k_refund: 'استرداد', k_declined: 'مرفوضة', k_atm: 'سحب نقدي', k_xfer_out: 'تحويل صادر',
    k_xfer_in: 'تحويل وارد', k_salary: 'راتب', k_card_payment: 'سداد بطاقة', k_cash_expense: 'مصروف نقدي', k_other: 'معاملة' },
};
const tr = (k, v) => t(T, k, v);

const PAGE = 100, SUM_PAGE = 1000, MONTHS_BACK = 24;
const EXPENSE = ['charge', 'refund', 'cash_expense'], MOVING = ['atm', 'xfer_in', 'xfer_out', 'card_payment'];
const SHOWS = ['all', 'exp', 'cash', 'usd', 'pend', 'mov', 'edited', 'hidden'];
const KIND_ICON = { charge: 'card', refund: 'down', declined: 'x', atm: 'cash', xfer_out: 'out', xfer_in: 'down', salary: 'down', card_payment: 'card', cash_expense: 'cash' };

const blank = month => ({ month, q: '', show: 'all', cat: '', acct: '', tag: '' });
const FILTER_KEYS = ['show', 'cat', 'acct', 'tag'];
let f = null, paramsKey = null;
addEventListener('hashchange', () => { if (!location.hash.startsWith('#transactions')) { f = null; paramsKey = null; } });

// Search text goes in as a quoted value; LIKE wildcards are escaped so it matches literally ("*" is PostgREST's own wildcard).
const likePattern = q => `%${q.replace(/\*/g, '_').replace(/[\\%_]/g, '\\$&')}%`.replace(/[\\"]/g, '\\$&');

function apply(q, f) {
  q = q.eq('month', f.month);
  const s = f.q.trim().slice(0, 100);
  if (s) { const p = `"${likePattern(s)}"`; q = q.or(`merchant_id.ilike.${p},description.ilike.${p},note.ilike.${p}`); }
  if (f.cat) q = q.eq('category_id', f.cat);
  if (f.acct) q = q.eq('account_id', f.acct);
  if (f.tag === '_none') q = q.eq('tag_ids', '{}'); else if (f.tag) q = q.contains('tag_ids', [f.tag]);
  if (f.show === 'exp') q = q.in('kind', EXPENSE);
  else if (f.show === 'cash') q = q.eq('kind', 'cash_expense');
  else if (f.show === 'usd') q = q.eq('currency', 'USD');
  else if (f.show === 'pend') q = q.eq('rate_pending', true);
  else if (f.show === 'mov') q = q.in('kind', MOVING);
  else if (f.show === 'edited') q = q.eq('edited', true);
  return q;
}
const isFiltered = f => !!(f.q.trim() || f.cat || f.acct || f.tag || f.show !== 'all');
const URL_KEY = { cat: 'category', acct: 'account' }; // hash names; the others match their state key

// Hidden rows are not in v_transactions; they are read from the table, all months, other filters off.
const HIDDEN_COLS = 'id, source, kind, occurred_at, amount, currency, description, merchant_id, account_id, hidden';
const source = f => f.show === 'hidden'
  ? db.from('transactions').select(HIDDEN_COLS, { count: 'exact' }).eq('hidden', true)
  : null;

async function fetchPage(f, from, count) {
  const hid = source(f);
  const { data, error, count: n } = await (hid ? hid : apply(db.from('v_transactions').select('*', count ? { count: 'exact' } : {}), f))
    .order('occurred_at', { ascending: false }).order('id', { ascending: false }).range(from, from + PAGE - 1);
  if (error) throw error;
  return { data, n };
}

async function fetchSpend(f) {
  let sum = 0;
  for (let from = 0; ; from += SUM_PAGE) {
    const { data, error } = await apply(db.from('v_transactions').select('spend_amount'), f).order('id').range(from, from + SUM_PAGE - 1);
    if (error) throw error;
    for (const r of data) sum += Number(r.spend_amount || 0);
    if (data.length < SUM_PAGE) return sum;
  }
}

const openDetail = id => import('../dialogs/transaction-detail.js').then(m => m.open(id)).catch(() => {}); // 032 provides the dialog
const openForm = id => import('../dialogs/manual-transaction.js').then(m => m.open({ id })).catch(() => {}); // hidden rows are not in v_transactions, so the detail dialog cannot load them
const openAdd = () => import('../dialogs/manual-transaction.js').then(m => m.open()).catch(() => {});

// What the amount column shows: value, currency, sign, and a class (plus = money in; dim = not counted; declined = struck through).
function amountOf(x, spend) {
  if (x.kind === 'declined') return { n: x.amount, cur: x.currency, cls: 'dim declined' };
  if (x.rate_pending) return { n: x.amount, cur: x.currency, cls: 'dim' };
  const e = Number(x.amount_egp ?? x.amount);
  if (x.kind === 'refund' || x.kind === 'salary' || x.kind === 'xfer_in') return { n: e, cur: 'EGP', sign: true, cls: 'plus' };
  return spend ? { n: -e, cur: 'EGP', sign: true, cls: x.hidden ? 'dim' : '' } : { n: e, cur: 'EGP', cls: 'dim' };
}

// One chip at most (declined, rate pending, hidden, not an expense, manual); tags, USD rate and "edited" live in the row dialog.
const rowChip = (x, spend) => x.kind === 'declined' ? chip.declined() : x.rate_pending ? chip.ratePending() : x.hidden ? chip.hidden()
  : !spend ? chip.notExpense() : x.source === 'manual' ? chip.manual() : null;

function row(x, accounts) {
  const spend = EXPENSE.includes(x.kind);
  const cat = spend ? category(x.category_id) : null;
  const kindName = tr(`k_${x.kind}`) === `k_${x.kind}` ? tr('k_other') : tr(`k_${x.kind}`);
  const title = rowLabel(x) || kindName;
  const acct = accounts.get(x.account_id);
  const where = x.account_id ? (acct ? acct.label || acct.id : x.account_id) : x.kind === 'cash_expense' ? tr('cash_paid') : '';
  const first = x.kind === 'declined' ? '' : spend ? (cat ? name(cat, lang()) : tr('uncat')) : kindName;
  const meta = [first, where].filter(Boolean).join(' · ');
  const icon = h('span', { class: 'cico tx-ic' }, spend ? categoryIcon(cat?.icon) : ico(KIND_ICON[x.kind] || 'list'));
  if (spend) icon.style.setProperty('--c', palVar(cat?.color, cat?.color_hex));
  const a = amountOf(x, spend), c = rowChip(x, spend);
  const label = [title, money(a.n, a.cur, lang(), { sign: a.sign }), meta, c?.textContent].filter(Boolean).join(', ');
  return listRow({ lead: icon, title: h('span', { class: 'merch', dir: 'auto', text: title }), meta, chip: c,
    end: h('span', { class: `tx-a ${a.cls}`.trim() }, moneyNode(a.n, a.cur, { sign: a.sign })), label,
    onClick: () => (x.hidden ? openForm(x.id) : openDetail(x.id)) });
}

// Option from a categories/tags row: EN and AR names (the combobox picks one and searches both); switched-off rows get a chip.
const rowOpt = (x, extra) => ({ value: x.id, label: x.name, labelAr: x.name_ar, chip: x.disabled ? tr('off') : undefined, ...extra });
const select = (label, value, options, onChange, searchMin) => h('div', { class: 'field' }, combobox({ label, value, options, onChange, searchMin }));

export async function render(container, params = {}) {
  const [, latest] = await Promise.all([load(), latestBankSms()]);
  const cur = cairoMonth(new Date());
  const key = JSON.stringify(params);
  if (!f || key !== paramsKey) {
    paramsKey = key;
    f = blank(/^\d{4}-\d{2}$/.test(params.month) ? params.month : cur);
    if (SHOWS.includes(params.show)) f.show = params.show;
    f.cat = params.category || ''; f.acct = params.account || ''; f.tag = params.tag || ''; f.q = (params.q || '').slice(0, 100);
  }
  const months = [cur]; while (months.length < MONTHS_BACK) months.unshift(prevMonth(months[0]));
  if (!months.includes(f.month)) { months.push(f.month); months.sort(); }

  const { categories, tags, accounts } = await load();
  const accMap = new Map(accounts.map(a => [a.id, a]));
  const byName = (a, b) => name(a, lang()).localeCompare(name(b, lang()), lang());

  const status = h('p', { class: 'small muted', role: 'status', 'aria-live': 'polite' });
  const list = h('div');
  let token = 0, rows = [], total = 0;

  // Filter state lives in the hash, so Back restores it. Typing replaces the entry instead of adding one per pause.
  const sync = replace => {
    const p = { ...(f.month !== cur && { month: f.month }), ...(f.show !== 'all' && { show: f.show }), ...(f.cat && { category: f.cat }),
      ...(f.acct && { account: f.acct }), ...(f.tag && { tag: f.tag }), ...(f.q.trim() && { q: f.q.trim() }) };
    const qs = new URLSearchParams(p).toString(), hash = `#transactions${qs ? `?${qs}` : ''}`;
    paramsKey = JSON.stringify(Object.fromEntries(new URLSearchParams(qs)));
    if (hash !== location.hash) history[replace ? 'replaceState' : 'pushState'](null, '', hash);
  };

  const dayGroup = (d, items) => {
    const sum = items.reduce((a, x) => a + Number(x.spend_amount || 0), 0);
    return [h('h2', { class: 'day' }, h('span', { text: d }), sum > 0 && moneyNode(sum, 'EGP')), h('div', { class: 'card lrows' }, ...items.map(x => row(x, accMap)))];
  };
  const draw = () => {
    const kids = []; let last = null, items = [];
    const flush = () => { if (items.length) kids.push(...dayGroup(last, items)); items = []; };
    for (const x of rows) {
      const d = dayLabel(x.occurred_at, lang());
      if (d !== last) { flush(); last = d; }
      items.push(x);
    }
    flush();
    if (rows.length < total) {
      const more = h('button', { class: 'btn btn-secondary block tx-more', type: 'button', text: tr('more') });
      more.addEventListener('click', async () => {
        more.disabled = true; more.textContent = tr('loading_more');
        const mine = token;
        try { const { data } = await fetchPage(f, rows.length, false);
          if (mine !== token) return;
          const seen = new Set(rows.map(r => r.id)); rows = rows.concat(data.filter(r => !seen.has(r.id))); draw();
        } catch { more.disabled = false; more.textContent = tr('more'); }
      });
      kids.push(more);
    }
    list.replaceChildren(...kids);
  };

  async function reload() {
    const mine = ++token;
    stateLoading(list, { rows: 4 });
    try {
      const [page, spend] = await Promise.all([fetchPage(f, 0, true), f.show !== 'hidden' ? fetchSpend(f) : null]);
      if (mine !== token) return;
      rows = page.data; total = page.n ?? rows.length;
      status.textContent = tr('n_shown', { n: total }) + (spend ? ` · ${tr('tag_sum', { a: money(spend, 'EGP', lang()) })}` : '');
      if (!total) {
        status.textContent = '';
        return f.show === 'hidden' ? stateEmpty(list, { title: tr('no_hidden'), body: tr('no_hidden_b'), icon: 'list' })
          : isFiltered(f)
          ? stateEmpty(list, { title: tr('none'), body: tr('none_b'), icon: 'list', action: h('button', { class: 'btn btn-secondary', type: 'button', text: tr('clear_all'), on: { click: clearAll } }) })
          : stateEmpty(list, { title: tr('empty', { m: monthLabel(f.month, lang()) }), body: tr('empty_b'), icon: 'list',
            action: h('button', { class: 'btn btn-primary', type: 'button', on: { click: openAdd } }, ico('plus'), tr('add')) });
      }
      draw();
    } catch { if (mine === token) { status.textContent = ''; stateError(list, { onRetry: reload }); } }
  }

  // Toolbar: search, Filters button (count badge), then removable chips with Clear all.
  let timer, sheetIdle = [];
  const search = h('input', { class: 'input', type: 'search', dir: 'auto', 'aria-label': tr('search'), placeholder: tr('search'), autocomplete: 'off', maxlength: '100', value: f.q,
    on: { input: e => { clearTimeout(timer); timer = setTimeout(() => change('q', e.target.value, true), 300); } } });
  const searchBox = h('div', { class: 'field search' }, search);
  const picker = monthPicker(months, f.month, m => { f.month = m; sync(); reload(); });
  const filtersBtn = h('button', { class: 'btn btn-secondary', type: 'button', 'aria-haspopup': 'dialog', on: { click: openSheet } });
  const chipRow = h('div', { class: 'tx-chips', role: 'group', 'aria-label': tr('active') });

  const valueText = k => k === 'show' ? tr(f.show) : k === 'cat' ? name(category(f.cat) ?? { name: f.cat }, lang()) : k === 'tag' ? (f.tag === '_none' ? tr('no_tag') : name(tag(f.tag) ?? { name: f.tag }, lang()))
    : k === 'acct' ? (accMap.get(f.acct)?.label || f.acct) : f.q.trim();
  const LABEL = { show: 'show', cat: 'cat', acct: 'acct', tag: 'tag', q: 'search_c' };
  const active = () => (f.show === 'hidden' ? ['show'] : [...FILTER_KEYS, 'q']).filter(k => (k === 'show' ? f.show !== 'all' : f[k] && String(f[k]).trim()));
  const paint = () => {
    const keys = active(), hidden = f.show === 'hidden', count = keys.filter(k => k !== 'q').length;
    filtersBtn.replaceChildren(ico('sliders'), tr('filters'), count > 0 && h('span', { class: 'badge', text: count }));
    chipRow.hidden = !keys.length;
    chipRow.replaceChildren(...keys.map(k => chipOf('', null, `${tr(LABEL[k])}: ${valueText(k)}`, { onRemove: () => { change(k, k === 'show' ? 'all' : ''); filtersBtn.focus(); } })),
      h('button', { class: 'btn btn-ghost', type: 'button', text: tr('clear_all'), on: { click: () => { clearAll(); filtersBtn.focus(); } } }));
    for (const el of [picker, searchBox, ...sheetIdle.slice(1)]) el.hidden = hidden; // the Hidden list ignores month, search and the other filters
  };
  function change(k, v, replace) { f[k] = v; if (k === 'q' && !v) search.value = ''; sync(replace); paint(); reload(); }
  function clearAll() { f = blank(f.month); search.value = ''; sync(); paint(); reload(); }

  const select = (label, value, options, onChange, searchMin) => h('div', { class: 'field' }, combobox({ label, value, options, onChange, searchMin }));
  function openSheet() {
    const dlg = document.getElementById('dlg');
    const [showSel, ...rest] = [
      select(tr('show'), f.show, SHOWS.map(s => ({ value: s, label: tr(s) })), v => change('show', v)),
      select(tr('cat'), f.cat, [{ value: '', label: tr('all_cats') }, ...[...categories].sort(byName).map(c => rowOpt(c, { icon: c.icon, color: c.color, colorHex: c.color_hex }))], v => change('cat', v), 0),
      select(tr('acct'), f.acct, [{ value: '', label: tr('all_acc') }, ...accounts.map(a => ({ value: a.id, label: a.label || a.id }))], v => change('acct', v)),
      select(tr('tag'), f.tag, [{ value: '', label: tr('all_tags') }, { value: '_none', label: tr('no_tag') }, ...[...tags].sort(byName).map(g => rowOpt(g, { color: g.color, colorHex: g.color_hex }))], v => change('tag', v))];
    sheetIdle = [showSel, ...rest]; paint();
    const clear = h('button', { class: 'btn btn-ghost', type: 'button', text: tr('clear_all'), on: { click: () => { clearAll(); dlg.close(); } } });
    dialogShell(dlg, tr('filters'), showSel, ...rest,
      dialogFooter(dlg, { lead: clear, cancel: false, primary: h('button', { class: 'btn btn-primary', type: 'button', text: tr('done'), on: { click: () => dlg.close() } }) }));
    openDialog(dlg);
  }

  container.replaceChildren(pageHeader({ title: tr('title'), month: picker, updated: latest,
    actions: h('button', { class: 'btn btn-secondary', type: 'button', on: { click: openAdd } }, ico('plus'), tr('add')) }),
    h('div', { class: 'tx-bar', role: 'search' }, searchBox, filtersBtn), chipRow, status, list);
  paint();
  reload();
}
