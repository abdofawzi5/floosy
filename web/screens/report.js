// Report: spending over any date range, filtered by categories, tags and merchants. All maths in report-calc.js; this file reads, wires and lays out.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, cairoToday, date, monthLabel } from '../format.js';
import { stateLoading, stateEmpty, stateError, notice, card, kpiCard, pageHeader, moneyNode, avatar, dateRange, rangePresets } from '../ui.js';
import { combobox } from '../combobox.js';
import { rankList } from '../rank-list.js';
import { barChart } from '../chart.js';
import { txRow } from '../tx-row.js';
import { categoryIcon } from '../icons.js';
import { load, tags, merchants, categoryOptions, merchantName, monthRate, defaultCurrency, name, palVar, tag } from '../data.js';
import { rangeError } from '../day-check.js';
import { days, fmtRange } from './tag-range-calc.js';
import { select, summary, trend, byCategory, byTag, byMerchant, biggest, toUsd } from './report-calc.js';

const T = {
  en: { title: 'Report', filters: 'Filters', clear: 'Clear filters', rule: 'Within one filter, any match counts. Across filters, all must match.',
    f_cat: 'Categories', f_tag: 'Tags', f_mer: 'Merchants', all_cat: 'All categories', all_tag: 'All tags', all_mer: 'All merchants',
    sel_n: '{n} selected', remove: 'Remove {l}', clr: 'Clear', done: 'Done',
    group: 'Date range', invalid: 'Enter valid dates.', p_month: 'This month', p_last: 'Last month', p_three: 'Last 3 months', p_year: 'This year', presets: 'Quick ranges', from: 'From', to: 'To', incl: 'Both dates are included.',
    miss_from: 'Choose a start date.', miss_to: 'Choose an end date.', reversed: 'The end date is before the start date. Swap them or pick another date.', showing: 'Showing the last valid range: {r}.',
    k_total: 'Total spent', k_over: 'Over {d} days', k_tx: 'Transactions', k_tx_h: 'Purchases and fees in this range', k_avg: 'Average per day', k_far: 'Over {d} days so far',
    k_txn: 'Average per transaction', k_txn_h: 'Total divided by count',
    t_day: 'Spending per day', t_month: 'Spending per month', t_table: 'View as table', t_chart: 'View as chart', t_help: 'Hover or use the arrow keys to read a value.', t_period: 'Period', t_spent: 'Spent', t_count: 'Transactions',
    t_alt: 'Spending from {r}. Highest: {p}, {a}.', t_empty: 'No spending to chart',
    by_cat: 'Spending by category', by_tag: 'Spending by tag', by_mer: 'Top merchants', other: 'Other', inc: 'Includes {n}', n: '{n} transactions', n1: '1 transaction', open: 'Open in Transactions',
    tag_note: 'A purchase with two tags counts under both, so these rows do not add up to your total. Spending with no tag is not listed.', mer_note: 'Spending with no merchant, such as cash, is not listed.',
    tag_empty: 'No tags used in this range', tag_empty_b: 'Tag your purchases to see them grouped here.', tag_manage: 'Manage tags', mer_empty: 'No merchants in this range', mer_empty_b: 'Cash spending has no merchant.',
    big: 'Biggest transactions', see_all: 'See all in Transactions',
    empty: 'No spending in this range', empty_b: 'Try a wider range or fewer filters.',
    usd_t: 'No USD rate for {m}', usd_b: '{n} transactions are left out of every figure on this page. Switch to EGP to include them.', add_rate: 'Add rate', switch: 'Switch to EGP',
    err: 'Could not load the report', err_b: 'Check your connection and try again.' },
  ar: { title: 'التقرير', filters: 'التصفية', clear: 'مسح التصفية', rule: 'داخل التصفية الواحدة يكفي تطابق واحد. بين التصفيات يجب أن تتطابق كلها.',
    f_cat: 'التصنيفات', f_tag: 'الوسوم', f_mer: 'التجار', all_cat: 'كل التصنيفات', all_tag: 'كل الوسوم', all_mer: 'كل التجار',
    sel_n: '{n} محدد', remove: 'إزالة {l}', clr: 'مسح', done: 'تم',
    group: 'نطاق التاريخ', invalid: 'أدخل تواريخ صحيحة.', p_month: 'هذا الشهر', p_last: 'الشهر الماضي', p_three: 'آخر 3 أشهر', p_year: 'هذه السنة', presets: 'نطاقات سريعة', from: 'من', to: 'إلى', incl: 'التاريخان محسوبان.',
    miss_from: 'اختر تاريخ البداية.', miss_to: 'اختر تاريخ النهاية.', reversed: 'تاريخ النهاية قبل تاريخ البداية. بدّلهما أو اختر تاريخًا آخر.', showing: 'يُعرض آخر نطاق صالح: {r}.',
    k_total: 'إجمالي المصروف', k_over: 'على مدى {d} يومًا', k_tx: 'المعاملات', k_tx_h: 'مشتريات ورسوم في هذا النطاق', k_avg: 'المتوسط اليومي', k_far: 'على مدى {d} يومًا حتى الآن',
    k_txn: 'متوسط المعاملة', k_txn_h: 'الإجمالي مقسومًا على العدد',
    t_day: 'المصروف يوميًا', t_month: 'المصروف شهريًا', t_table: 'عرض كجدول', t_chart: 'عرض كرسم', t_help: 'مرّر أو استخدم الأسهم لقراءة قيمة.', t_period: 'الفترة', t_spent: 'المصروف', t_count: 'المعاملات',
    t_alt: 'المصروف من {r}. الأعلى: {p}، {a}.', t_empty: 'لا مصروف لرسمه',
    by_cat: 'المصروف حسب التصنيف', by_tag: 'المصروف حسب الوسم', by_mer: 'أكثر التجار', other: 'أخرى', inc: 'تشمل {n}', n: '{n} معاملة', n1: 'معاملة واحدة', open: 'افتح في المعاملات',
    tag_note: 'العملية ذات الوسمين تُحسب تحت كليهما، فلا يساوي مجموع هذه الصفوف إجمالي مصروفاتك. المصروف بلا وسم غير معروض.', mer_note: 'المصروف بلا تاجر، مثل النقد، غير معروض.',
    tag_empty: 'لا وسوم مستخدمة في هذا النطاق', tag_empty_b: 'أضف وسومًا لمشترياتك لتراها مجمّعة هنا.', tag_manage: 'إدارة الوسوم', mer_empty: 'لا تجار في هذا النطاق', mer_empty_b: 'المصروف النقدي بلا تاجر.',
    big: 'أكبر المعاملات', see_all: 'عرض الكل في المعاملات',
    empty: 'لا مصروفات في هذا النطاق', empty_b: 'جرّب نطاقًا أوسع أو تصفيات أقل.',
    usd_t: 'لا يوجد سعر دولار لشهر {m}', usd_b: '{n} معاملة خارج كل أرقام هذه الصفحة. بدّل إلى الجنيه لتشملها.', add_rate: 'أضف سعرًا', switch: 'التبديل إلى الجنيه',
    err: 'تعذّر تحميل التقرير', err_b: 'تحقق من اتصالك وحاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const PAGE = 1000;
const COLS = 'id,occurred_at,month,kind,currency,amount,amount_egp,spend_amount,category_id,merchant_id,account_id,source,rate_pending,tag_ids,description,is_spend';

// All rows of the months the range touches. PostgREST caps a response at 1000 rows, so page until a short page.
async function fetchRows(from, to) {
  const out = [];
  for (let at = 0; ; at += PAGE) {
    const { data, error } = await db.from('v_transactions').select(COLS).gte('month', from.slice(0, 7)).lte('month', to.slice(0, 7)).neq('spend_amount', 0).order('id').range(at, at + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...data);
    if (data.length < PAGE) return out;
  }
}

const tile = (icon, color, hex) => { const e = h('span', { class: 'cico' }, icon); e.style.setProperty('--c', palVar(color, hex)); return e; };
const openDetail = id => import('../dialogs/transaction-detail.js').then(m => m.open(id)).catch(() => {});

export async function render(container, params = {}) {
  const { categories } = await load();
  const byId = new Map(categories.map(c => [c.id, c]));
  const today = cairoToday(), usd = defaultCurrency() === 'USD', cur = usd ? 'USD' : 'EGP';
  const catOpts = categoryOptions(null), tagList = tags(), merList = merchants();
  const tagOpts = tagList.map(x => ({ value: x.id, label: x.name, labelAr: x.name_ar || x.name, color: x.color, colorHex: x.color_hex }));
  const merOpts = merList.map(m => ({ value: m.id, label: merchantName(m.id) })).sort((a, b) => a.label.localeCompare(b.label, lang()));
  const known = opts => new Set(opts.map(o => o.value));
  const list = (s, opts) => { const ok = known(opts); return (s || '').split(',').filter(x => ok.has(x)); };

  const start = rangePresets(today, {}).find(p => p.value === 'month').range();
  const okRange = !rangeError(params.from, params.to) && params.from && params.to;
  const st = { from: okRange ? params.from : start.from, to: okRange ? params.to : start.to, cat: list(params.cat, catOpts), tag: list(params.tag, tagOpts), merchant: list(params.merchant, merOpts) };
  let raw = [], seq = 0, loaded = false; // loaded: raw matches the range now in st

  const anyFilter = () => st.cat.length + st.tag.length + st.merchant.length > 0;
  const hash = () => {
    const q = new URLSearchParams({ from: st.from, to: st.to });
    for (const [k, v] of [['cat', st.cat], ['tag', st.tag], ['merchant', st.merchant]]) if (v.length) q.set(k, v.join(','));
    history.replaceState(null, '', `#report?${q.toString().replace(/%2C/g, ',')}`);
  };
  // Transactions has only a month and one id per filter: drill to the month of `from`, plus a filter when exactly one is picked.
  const txLink = extra => `#transactions?${new URLSearchParams({ month: st.from.slice(0, 7), ...(st.cat.length === 1 && { category: st.cat[0] }), ...(st.tag.length === 1 && { tag: st.tag[0] }), ...(st.merchant.length === 1 && { merchant: st.merchant[0] }), ...extra })}`;

  const res = h('div'), filters = h('div', { class: 'filters' });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: tr('clear'), hidden: true, on: { click: () => { st.cat = []; st.tag = []; st.merchant = []; drawFilters(); changed(); } } });
  const multi = (label, all, options, key) => h('div', { class: 'field' }, combobox({ label, options, value: st[key], placeholder: all, multiple: true,
    countLabel: n => tr('sel_n', { n }), removeLabel: l => tr('remove', { l }), clearLabel: tr('clr'), doneLabel: tr('done'), onChange: v => { st[key] = v; changed(); } }));
  const drawFilters = () => filters.replaceChildren(multi(tr('f_cat'), tr('all_cat'), catOpts, 'cat'), multi(tr('f_tag'), tr('all_tag'), tagOpts, 'tag'), multi(tr('f_mer'), tr('all_mer'), merOpts, 'merchant'));
  const names = { month: tr('p_month'), last: tr('p_last'), three: tr('p_three'), year: tr('p_year') };
  const range = dateRange({ from: st.from, to: st.to, presets: rangePresets(today, names), id: 'rp',
    labels: { from: tr('from'), to: tr('to'), incl: tr('incl'), missingFrom: tr('miss_from'), missingTo: tr('miss_to'), reversed: tr('reversed'), invalid: tr('invalid'), group: tr('group'), presets: tr('presets'),
      get showing() { return tr('showing', { r: fmtRange(st.from, st.to, lang(), today) }); } },
    onChange: r => { Object.assign(st, r); hash(); fetchAndDraw(); } });
  drawFilters();

  function changed() { hash(); clearBtn.hidden = !anyFilter(); if (loaded) draw(); }

  function draw() {
    const M = v => moneyNode(v, cur), fmt = v => money(v, cur, lang());
    let sel = select(raw, { from: st.from, to: st.to, cats: st.cat, tags: st.tag, merchants: st.merchant }, byId), notes = [];
    if (usd) {
      const u = toUsd(sel, m => monthRate(m)?.egp_per_usd);
      sel = u.rows;
      if (u.missing.length) notes.push(notice({ kind: 'warn', icon: 'warn', title: tr('usd_t', { m: u.missing.map(x => monthLabel(x.month, lang())).join(lang() === 'ar' ? '، ' : ', ') }),
        body: tr('usd_b', { n: u.missing.reduce((a, x) => a + x.count, 0) }), actions: [h('a', { class: 'btn btn-secondary', href: '#settings', text: tr('add_rate') })] }));
    }
    const noteBox = notes.length ? h('div', { class: 'stack' }, ...notes) : null;
    if (!sel.length) {
      const e = h('div'); stateEmpty(e, { title: tr('empty'), body: tr('empty_b'), icon: 'report', action: anyFilter() && h('button', { class: 'btn btn-secondary', type: 'button', text: tr('clear'), on: { click: () => clearBtn.click() } }) });
      return res.replaceChildren(...[noteBox, ...e.childNodes].filter(Boolean));
    }
    const k = summary(sel, { from: st.from, to: st.to, today }), span = days(st.from, st.to);
    const kpis = h('div', { class: 'kpi-row full' },
      kpiCard({ label: tr('k_total'), value: M(k.total), hint: tr('k_over', { d: span }), href: txLink() }),
      kpiCard({ label: tr('k_tx'), value: String(k.count), hint: tr('k_tx_h'), href: txLink() }),
      kpiCard({ label: tr('k_avg'), value: k.perDay == null ? '—' : M(k.perDay), hint: k.perDay == null ? null : tr(st.to > today ? 'k_far' : 'k_over', { d: k.days }) }),
      kpiCard({ label: tr('k_txn'), value: k.perTxn == null ? '—' : M(k.perTxn), hint: tr('k_txn_h') }));

    const tre = trend(sel, st.from, st.to), byDay = tre.unit === 'day', L = lang();
    const points = tre.buckets.map((b, i) => byDay
      ? { key: b.key, value: b.value, count: b.count, label: date(b.key, L, { weekday: 'short', day: 'numeric', month: 'short' }), tick: String(Number(b.key.slice(8))), tickSub: i === 0 || b.key.endsWith('-01') ? date(b.key, L, { month: 'short' }) : null }
      : { key: b.key, value: b.value, count: b.count, label: monthLabel(b.key, L), tick: date(`${b.key}-01`, L, { month: 'short' }), tickSub: i === 0 || b.key.endsWith('-01') ? b.key.slice(0, 4) : null });
    const top = points.reduce((a, p) => (p.value > a.value ? p : a), points[0]);
    const chart = barChart({ title: tr(byDay ? 't_day' : 't_month'), points, format: fmt, emptyTitle: tr('t_empty'),
      ariaLabel: tr('t_alt', { r: fmtRange(st.from, st.to, L, today), p: top.label, a: fmt(top.value) }),
      labels: { table: tr('t_table'), chart: tr('t_chart'), help: tr('t_help'), period: tr('t_period'), spent: tr('t_spent'), count: tr('t_count') } });
    chart.classList.add('full');

    const cap = n => (n === 1 ? tr('n1') : tr('n', { n }));
    const row = (r, label, tl, colour, caption, disabled) => ({ id: r.id, label, tile: tl, colour, value: r.spent, amount: M(r.spent), caption, isOther: r.isOther, disabled,
      ariaLabel: `${label}: ${fmt(r.spent)}. ${caption}.${r.isOther ? '' : ` ${tr('open')}`}` });
    const sep = L === 'ar' ? '، ' : ', ';
    // Rows of one breakdown. Other lists the names it folds in (the calc's top-N cut, asked again with no cut).
    const rows = (top, all, n, nameOf, look) => top.map(r => {
      if (r.isOther) return row(r, tr('other'), tile(categoryIcon(undefined), null), 'var(--other)', tr('inc', { n: all.slice(n).map(x => nameOf(x.id)).join(sep) }));
      const x = look(r.id);
      return row(r, nameOf(r.id), tile(x.icon, x.color, x.hex), palVar(x.color, x.hex), cap(r.count), x.disabled);
    });
    const catName = id => { const c = byId.get(id); return c ? name(c, L) : id; };
    const tagName = id => { const x = tag(id); return x ? name(x, L) : id; };
    const cats = rows(byCategory(sel), byCategory(sel, Infinity), 5, catName, id => { const c = byId.get(id); return { icon: categoryIcon(c?.icon), color: c?.color ?? null, hex: c?.color_hex, disabled: c?.disabled }; });
    const tgs = rows(byTag(sel), byTag(sel, Infinity), 5, tagName, id => { const x = tag(id); return { icon: ico('tag'), color: x?.color ?? null, hex: x?.color_hex, disabled: x?.disabled }; });
    const mers = byMerchant(sel).map(r => row(r, merchantName(r.id), avatar({ name: merchantName(r.id) }, { size: 'sm' }), 'var(--color-primary)', cap(r.count)));
    const go = key => id => { location.hash = txLink({ [key]: id }); };

    const big = biggest(sel);
    res.replaceChildren(...[noteBox, h('div', { class: 'grid ov' }, kpis, chart,
      h('div', { class: 'narrow' }, card({ title: tr('by_cat') }, rankList({ rows: cats, onDrill: go('category'), empty: { title: tr('empty'), body: tr('empty_b') } }))),
      h('div', { class: 'narrow' }, card({ title: tr('by_tag') }, rankList({ rows: tgs, onDrill: go('tag'), note: tr('tag_note'),
        empty: { title: tr('tag_empty'), body: tr('tag_empty_b'), action: { label: tr('tag_manage'), href: '#settings?tab=tags' } } }))),
      h('div', { class: 'narrow' }, card({ title: tr('by_mer') }, rankList({ rows: mers, onDrill: go('merchant'), note: tr('mer_note'), empty: { title: tr('mer_empty'), body: tr('mer_empty_b') } }))),
      h('div', { class: 'full' }, card({ title: tr('big'), action: h('a', { class: 'btn btn-ghost', href: txLink(), text: tr('see_all') }) },
        h('div', { class: 'lrows' }, ...big.map(x => txRow(x, { showDate: true, spent: { amount: Number(x.spend_amount), currency: cur }, onClick: r => openDetail(r.id) }))))))].filter(Boolean));
  }

  async function fetchAndDraw() {
    const mine = ++seq;
    loaded = false;
    stateLoading(res, { rows: 4 });
    try {
      const rows = await fetchRows(st.from, st.to);
      if (mine !== seq) return;
      raw = rows; loaded = true; draw();
    } catch { if (mine === seq) stateError(res, { title: tr('err'), body: tr('err_b'), onRetry: fetchAndDraw }); }
  }

  const filterCard = card({ title: tr('filters'), action: clearBtn }, range, filters, h('p', { class: 'small muted' }, ico('info'), ' ', tr('rule')));
  container.replaceChildren(pageHeader({ title: tr('title') }), filterCard, res);
  clearBtn.hidden = !anyFilter();
  hash();
  fetchAndDraw();
}
