// Transactions: server-side filters and paging on v_transactions. Filter state survives re-renders until the URL params change.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, dayLabel, cairoMonth, prevMonth, monthLabel } from '../format.js';
import { bidi, chip, monthPicker, tagChip, stateLoading, stateEmpty, stateError } from '../ui.js';
import { categoryIcon } from '../icons.js';
import { combobox } from '../combobox.js';
import { load, category, tag, name, palVar, rowLabel } from '../data.js';

const T = {
  en: { title: 'Transactions', search: 'Search merchant or note', show: 'Show', cat: 'Category', acct: 'Account', tag: 'Tag',
    all: 'All activity', exp: 'Expenses', cash: 'Cash expenses', usd: 'Dollar charges', pend: 'Waiting for a rate', mov: 'Money moving', edited: 'Edited', hidden: 'Hidden', no_hidden: 'Nothing is hidden', no_hidden_b: 'Transactions you hide appear here, so you can unhide them.',
    all_cats: 'All categories', all_acc: 'All accounts', all_tags: 'All tags', no_tag: 'No tag', off: 'Disabled',
    n_shown: '{n} shown', tag_sum: 'Expenses shown: {a}', more: 'Load more', loading_more: 'Loading',
    empty: 'No transactions in {m}', empty_b: 'Add a transaction to get started.', add: 'Add transaction',
    none: 'No matching transactions', none_b: 'Try different filters.', clear: 'Clear filters', cash_paid: 'Paid in cash',
    k_charge: 'Card charge', k_refund: 'Refund', k_declined: 'Declined', k_atm: 'Cash withdrawal', k_xfer_out: 'Transfer out',
    k_xfer_in: 'Transfer in', k_salary: 'Salary', k_card_payment: 'Card payment', k_cash_expense: 'Cash expense', k_other: 'Transaction' },
  ar: { title: 'المعاملات', search: 'ابحث في التاجر أو الملاحظة', show: 'عرض', cat: 'التصنيف', acct: 'الحساب', tag: 'الوسم',
    all: 'كل النشاط', exp: 'المصروفات', cash: 'مصروفات نقدية', usd: 'مشتريات بالدولار', pend: 'بانتظار السعر', mov: 'أموال منقولة', edited: 'معدّل', hidden: 'مخفية', no_hidden: 'لا شيء مخفي', no_hidden_b: 'المعاملات التي تخفيها تظهر هنا لتتمكن من إظهارها.',
    all_cats: 'كل التصنيفات', all_acc: 'كل الحسابات', all_tags: 'كل الوسوم', no_tag: 'بدون وسم', off: 'معطّل',
    n_shown: '{n} معروضة', tag_sum: 'المصروفات المعروضة: {a}', more: 'عرض المزيد', loading_more: 'جارٍ التحميل',
    empty: 'لا توجد معاملات في {m}', empty_b: 'أضف معاملة للبدء.', add: 'إضافة معاملة',
    none: 'لا توجد معاملات مطابقة', none_b: 'جرّب مرشحات أخرى.', clear: 'مسح المرشحات', cash_paid: 'مدفوع نقدًا',
    k_charge: 'عملية بالبطاقة', k_refund: 'استرداد', k_declined: 'مرفوضة', k_atm: 'سحب نقدي', k_xfer_out: 'تحويل صادر',
    k_xfer_in: 'تحويل وارد', k_salary: 'راتب', k_card_payment: 'سداد بطاقة', k_cash_expense: 'مصروف نقدي', k_other: 'معاملة' },
};
const tr = (k, v) => t(T, k, v);

const PAGE = 100, SUM_PAGE = 1000, MONTHS_BACK = 24;
const EXPENSE = ['charge', 'refund', 'cash_expense'], MOVING = ['atm', 'xfer_in', 'xfer_out', 'card_payment'];
const SHOWS = ['all', 'exp', 'cash', 'usd', 'pend', 'mov', 'edited', 'hidden'];
const KIND_ICON = { charge: 'card', refund: 'down', declined: 'x', atm: 'cash', xfer_out: 'out', xfer_in: 'down', salary: 'down', card_payment: 'card', cash_expense: 'cash' };

const blank = month => ({ month, q: '', show: 'all', cat: '', acct: '', tag: '' });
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

const amt = (n, cur, o) => bidi(money(n, cur, lang(), o));

function amountCell(x, spend) {
  if (x.kind === 'declined') return amt(x.amount, x.currency);
  if (x.rate_pending) return chip.ratePending();
  const e = Number(x.amount_egp ?? x.amount);
  if (x.kind === 'refund') return h('span', { class: 'plus' }, amt(e, 'EGP', { sign: true }));
  if (x.kind === 'salary' || x.kind === 'xfer_in') return h('span', { class: 'plus' }, amt(e, 'EGP', { sign: true }));
  return spend ? amt(-e, 'EGP', { sign: true }) : amt(e, 'EGP');
}

function row(x, accounts) {
  const spend = EXPENSE.includes(x.kind);
  const cat = spend ? category(x.category_id) : null;
  const kindName = tr(`k_${x.kind}`) === `k_${x.kind}` ? tr('k_other') : tr(`k_${x.kind}`);
  const title = rowLabel(x) || kindName;
  const acct = accounts.get(x.account_id);
  const tagIds = x.tag_ids ?? [], inh = new Set(x.inherited_tag_ids ?? []);
  const tags = tagIds.map(tag).filter(Boolean);
  const icon = spend ? h('span', { class: 'cico' }, categoryIcon(cat?.icon)) : h('span', { class: 'ic mv' }, ico(KIND_ICON[x.kind] || 'list'));
  if (spend) icon.style.setProperty('--c', palVar(cat?.color, cat?.color_hex));
  const second = x.kind === 'declined' ? [chip.declined()] : spend
    ? [cat ? name(cat, lang()) : '', cat?.disabled && chip.disabled()] : [`${kindName} · `, chip.notExpense()];
  const where = x.account_id ? (acct ? acct.label || acct.id : x.account_id) : x.kind === 'cash_expense' ? tr('cash_paid') : '';
  const usdLine = x.currency && x.currency !== 'EGP' && h('span', { class: 'usdline' }, chip.usd(x.amount, x.currency), !x.rate_pending && x.fx_rate != null && chip.rate(x.fx_rate, x.fx_source));
  const dim = !spend || x.kind === 'declined' || x.hidden;
  const btn = h('button', { type: 'button', class: `tx${dim ? ' dim' : ''}${x.kind === 'declined' ? ' declined' : ''}`,
    'aria-label': `${title}, ${kindName}`, on: { click: () => (x.hidden ? openForm(x.id) : openDetail(x.id)) } },
    icon,
    h('span', { class: 'mid' },
      h('span', { class: 'n' }, h('span', { class: 'merch', dir: 'auto', text: title }), x.source === 'manual' && chip.manual(), x.edited && chip.edited(), x.hidden && chip.hidden()),
      h('span', { class: 'm' }, ...second, where && ` · ${where}`),
      tags.length > 0 && h('span', { class: 'tgs' },
        ...tags.slice(0, 2).map(g => tagChip(g, { inherited: inh.has(g.id), fromCategory: cat ? name(cat, lang()) : '' })),
        tags.length > 2 && h('span', { class: 'chip', text: `+${tags.length - 2}` }))),
    h('span', { class: 'end' }, h('span', { class: 'a' }, amountCell(x, spend)), usdLine));
  return btn;
}

// Option from a categories/tags row: EN and AR names (the combobox picks one and searches both); switched-off rows get a chip.
const rowOpt = (x, extra) => ({ value: x.id, label: x.name, labelAr: x.name_ar, chip: x.disabled ? tr('off') : undefined, ...extra });
const select = (label, value, options, onChange) => h('div', { class: 'field' }, combobox({ label, value, options, onChange }));

export async function render(container, params = {}) {
  await load();
  const cur = cairoMonth(new Date());
  const key = JSON.stringify(params);
  if (!f || key !== paramsKey) {
    paramsKey = key;
    f = blank(/^\d{4}-\d{2}$/.test(params.month) ? params.month : cur);
    if (SHOWS.includes(params.show)) f.show = params.show;
    f.cat = params.category || ''; f.tag = params.tag || '';
  }
  const months = [cur]; while (months.length < MONTHS_BACK) months.unshift(prevMonth(months[0]));
  if (!months.includes(f.month)) { months.push(f.month); months.sort(); }

  const { categories, tags, accounts } = await load();
  const accMap = new Map(accounts.map(a => [a.id, a]));
  const byName = (a, b) => name(a, lang()).localeCompare(name(b, lang()), lang());

  const status = h('p', { class: 'small muted', role: 'status', 'aria-live': 'polite' });
  const list = h('div');
  let token = 0, rows = [], total = 0;

  const draw = () => {
    const kids = []; let last = null;
    for (const x of rows) {
      const d = dayLabel(x.occurred_at, lang());
      if (d !== last) { last = d; kids.push(h('h2', { class: 'day', text: d })); }
      kids.push(row(x, accMap));
    }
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
      const [page, spend] = await Promise.all([fetchPage(f, 0, true), f.tag && f.tag !== '_none' && f.show !== 'hidden' ? fetchSpend(f) : null]);
      if (mine !== token) return;
      rows = page.data; total = page.n ?? rows.length;
      status.textContent = tr('n_shown', { n: total }) + (spend != null ? ` · ${tr('tag_sum', { a: money(spend, 'EGP', lang()) })}` : '');
      if (!total) {
        status.textContent = '';
        return f.show === 'hidden' ? stateEmpty(list, { title: tr('no_hidden'), body: tr('no_hidden_b'), icon: 'list' })
          : isFiltered(f)
          ? stateEmpty(list, { title: tr('none'), body: tr('none_b'), icon: 'list', action: h('button', { class: 'btn btn-secondary', type: 'button', text: tr('clear'),
            on: { click: () => { f = blank(f.month); render(container, params); } } }) })
          : stateEmpty(list, { title: tr('empty', { m: monthLabel(f.month, lang()) }), body: tr('empty_b'), icon: 'list',
            action: h('button', { class: 'btn btn-primary', type: 'button', on: { click: openAdd } }, ico('plus'), tr('add')) });
      }
      draw();
    } catch { if (mine === token) { status.textContent = ''; stateError(list, { onRetry: reload }); } }
  }

  const set = k => v => { f[k] = v; if (k === 'show') paintHidden(); reload(); };
  const paintHidden = () => { for (const n of idle) n.hidden = f.show === 'hidden'; }; // the Hidden list ignores month, search and these filters
  let timer;
  const search = h('input', { class: 'input', type: 'search', 'aria-label': tr('search'), placeholder: tr('search'), autocomplete: 'off', maxlength: '100', value: f.q,
    on: { input: e => { clearTimeout(timer); timer = setTimeout(() => set('q')(e.target.value), 300); } } });
  const picker = monthPicker(months, f.month, m => { f.month = m; reload(); });
  const searchBox = h('div', { class: 'field search' }, search);
  const [catSel, acctSel, tagSel] = [
    select(tr('cat'), f.cat, [{ value: '', label: tr('all_cats') }, ...[...categories].sort(byName).map(c => rowOpt(c, { icon: c.icon, color: c.color, colorHex: c.color_hex }))], set('cat')),
    select(tr('acct'), f.acct, [{ value: '', label: tr('all_acc') }, ...accounts.map(a => ({ value: a.id, label: a.label || a.id }))], set('acct')),
    select(tr('tag'), f.tag, [{ value: '', label: tr('all_tags') }, { value: '_none', label: tr('no_tag') }, ...[...tags].sort(byName).map(g => rowOpt(g, { color: g.color, colorHex: g.color_hex }))], set('tag'))];
  const idle = [picker, searchBox, catSel, acctSel, tagSel];
  const filters = h('div', { class: 'filters', role: 'search' }, searchBox,
    select(tr('show'), f.show, SHOWS.map(s => ({ value: s, label: tr(s) })), set('show')), catSel, acctSel, tagSel);

  const head = h('div', { class: 'page-h' }, h('h1', { text: tr('title') }),
    picker,
    h('button', { class: 'btn btn-secondary', type: 'button', on: { click: openAdd } }, ico('plus'), tr('add')));
  container.replaceChildren(head, filters, status, list);
  paintHidden();
  reload();
}
