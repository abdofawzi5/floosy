// Overview: totals, notices, what counts, money moving, currency. Charts mount into two empty slots (029, 030).
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, cairoToday, prevMonth, monthLabel } from '../format.js';
import { bidi, stateLoading, stateEmpty, stateError, monthPicker } from '../ui.js';
import { load, defaultCurrency, monthRate } from '../data.js';
import { totals, delta, forecast, left, convert, rateNotice, daysIn, dayTotals } from './overview-calc.js';
import { render as renderTrend } from './overview-charts-trend.js';
import { render as renderCategory } from './overview-charts-category.js';
import { mountInsights } from './overview-insights.js';

const T = {
  en: { title: 'Overview', spent: 'Spent this month', spent_in: 'Spent in {m}', salary: 'Salary', net: 'Left after spending', net_h: 'Salary minus spending. Incoming transfers are not added.',
    vs_up: '{p}% more than {m}', vs_down: '{p}% less than {m}', vs_same: 'Same as {m}', pace: 'On pace for {a} by month end', day_of: 'day {d} of {n}', closed: 'Month closed',
    incl: 'What counts as an expense', i_card: 'Card purchases', i_usd: 'Dollar purchases', i_foreign: 'Foreign purchases, in EGP', i_foreign_h: '{n} charges, each at its own rate',
    i_cash: 'Cash expenses you added', i_ref: 'Refunds', i_total: 'Total expenses',
    moving: 'Money moving, not spent', mv_note: 'These are not in the total above.', m_atm: 'Cash withdrawn', m_atm_h: 'ATM withdrawals are not expenses.',
    m_cash: 'Spent from that cash', m_cash_h: 'Cash expenses you added', m_in: 'Transfers in', m_out: 'Transfers out', m_card: 'Card repayments',
    pend_t: '{n} foreign charges waiting for a rate', pend_t1: '1 foreign charge waiting for a rate', pend_b: '{a} not in the totals yet.', set_rate: 'Set rate',
    rev_t: '{n} merchants need a category', rev_t1: '1 merchant needs a category', rev_b: 'Pick a category so they count correctly.', go_review: 'Go to Review',
    usd_info: 'Shown in US dollars at {r} EGP per 1 USD ({m} rate).', usd_open: 'Open Settings', add_rate: 'Add rate',
    est_t: 'No rate saved for {m}. Using the {m2} rate ({r}). Figures for this month are estimates.',
    miss_t: 'No rate for {m}', miss_b: 'This month cannot be shown in US dollars. Add a rate, or switch back to EGP.', switch: 'Switch to EGP',
    empty: 'No spending in {m}', empty_b: 'Spending appears here after the next sync or when you add a transaction.', add_cash: 'Add transaction' },
  ar: { title: 'نظرة عامة', spent: 'المصروف هذا الشهر', spent_in: 'المصروف في {m}', salary: 'الراتب', net: 'المتبقي بعد المصروفات', net_h: 'الراتب ناقص المصروفات. لا تُضاف التحويلات الواردة.',
    vs_up: 'أكثر بنسبة {p}% من {m}', vs_down: 'أقل بنسبة {p}% من {m}', vs_same: 'مثل {m}', pace: 'بهذا المعدل ستصل إلى {a} بنهاية الشهر', day_of: 'اليوم {d} من {n}', closed: 'الشهر مغلق',
    incl: 'ما يُحسب كمصروف', i_card: 'مشتريات البطاقة', i_usd: 'مشتريات بالدولار', i_foreign: 'مشتريات بعملة أجنبية، بالجنيه', i_foreign_h: '{n} عمليات، كل عملية بسعرها',
    i_cash: 'مصروفات نقدية أضفتها', i_ref: 'المرتجعات', i_total: 'إجمالي المصروفات',
    moving: 'أموال تتحرك، ليست مصروفًا', mv_note: 'هذه ليست ضمن الإجمالي أعلاه.', m_atm: 'النقد المسحوب', m_atm_h: 'السحب من الصراف ليس مصروفًا.',
    m_cash: 'المصروف من هذا النقد', m_cash_h: 'مصروفات نقدية أضفتها', m_in: 'تحويلات واردة', m_out: 'تحويلات صادرة', m_card: 'سداد البطاقة',
    pend_t: '{n} عمليات بعملة أجنبية تنتظر سعر الصرف', pend_t1: 'عملية بعملة أجنبية تنتظر سعر الصرف', pend_b: '{a} غير محسوبة في الإجماليات بعد.', set_rate: 'حدد السعر',
    rev_t: '{n} تجار يحتاجون إلى تصنيف', rev_t1: 'تاجر واحد يحتاج إلى تصنيف', rev_b: 'اختر تصنيفًا ليُحسبوا بشكل صحيح.', go_review: 'اذهب إلى المراجعة',
    usd_info: 'المبالغ بالدولار الأمريكي بسعر {r} جنيه لكل دولار ({m}).', usd_open: 'افتح الإعدادات', add_rate: 'أضف سعرًا',
    est_t: 'لا يوجد سعر محفوظ لشهر {m}. نستخدم سعر {m2} ({r}). أرقام هذا الشهر تقديرية.',
    miss_t: 'لا يوجد سعر لشهر {m}', miss_b: 'لا يمكن عرض هذا الشهر بالدولار. أضف سعرًا أو عد إلى الجنيه.', switch: 'التبديل إلى الجنيه',
    empty: 'لا مصروفات في {m}', empty_b: 'تظهر المصروفات هنا بعد المزامنة التالية أو عند إضافة معاملة.', add_cash: 'إضافة معاملة' },
};
const tr = (k, v) => t(T, k, v);
const num = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const get = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };

const notice = (kind, icon, title, body, ...acts) => h('div', { class: `notice ${kind}`, role: 'note' }, ico(icon),
  h('div', { class: 'grow' }, title && h('h3', { text: title }), body && h('p', { class: 'small', text: body }), h('div', { class: 'acts' }, ...acts)));
const link = (cls, href, text) => h('a', { class: `btn ${cls}`, href, text });

function view({ month, row, prev, rows, days, review, summary, months, categories }) {
  const usd = defaultCurrency() === 'USD', cur = usd ? 'USD' : 'EGP', mr = monthRate(month), rate = usd ? mr?.egp_per_usd : null;
  const m = monthLabel(month, lang());
  const mk = rateNotice(mr);
  if (usd && mk === 'missing') {
    return notice('warn', 'warn', tr('miss_t', { m }), tr('miss_b'), link('btn-secondary', '#settings', tr('add_rate')), link('btn-ghost', '#settings', tr('switch')));
  }
  const x = totals(row), p = prev ? totals(prev) : null;
  const M = (v, o) => bidi(money(usd ? convert(v, rate) : v, cur, lang(), o));
  const today = cairoToday(), isCur = month === today.slice(0, 7), day = Number(today.slice(8)), dim = daysIn(month);
  const pct = p && delta(x.spent, p.spent), pm = p ? monthLabel(prevMonth(month), lang()) : '';
  const chip = pct == null ? null : h('span', { class: 'chip' }, pct !== 0 && ico(pct < 0 ? 'down' : 'up'),
    tr(pct === 0 ? 'vs_same' : pct < 0 ? 'vs_down' : 'vs_up', { p: Math.abs(pct), m: pm }));
  const bar = h('i'); bar.style.setProperty('width', `${Math.min(day / dim, 1) * 100}%`);
  const pace = tr('pace', { a: '\u0000' }).split('\u0000');
  const net = left(x.salary, x.spent);

  const notices = [];
  if (usd) {
    notices.push(mk === 'estimated'
      ? notice('warn', 'warn', tr('est_t', { m, m2: monthLabel(mr.rate_month, lang()), r: num(mr.egp_per_usd) }), '', link('btn-secondary', '#settings', tr('add_rate')), link('btn-ghost', '#settings', tr('usd_open')))
      : notice('info', 'info', '', tr('usd_info', { r: num(mr.egp_per_usd), m }), link('btn-ghost', '#settings', tr('usd_open'))));
  }
  if (x.pendingCount) {
    const amounts = Object.entries(x.pending).map(([c, a]) => `${c} ${num(Number(a))}`).join(', ');
    notices.push(notice('info', 'info', x.pendingCount === 1 ? tr('pend_t1') : tr('pend_t', { n: x.pendingCount }), tr('pend_b', { a: amounts }),
      link('btn-secondary', `#transactions?show=pend&month=${month}`, tr('set_rate'))));
  }
  if (review) notices.push(notice('warn', 'review', review === 1 ? tr('rev_t1') : tr('rev_t', { n: review }), tr('rev_b'), link('btn-secondary', '#review', tr('go_review'))));

  // 048: "Dollar purchases" only when every foreign charge (rated or pending) is USD.
  const allUsd = rows.every(r => r.currency === 'EGP' || r.currency === 'USD') && Object.keys(x.pending).every(c => c === 'USD');
  const kv = (k, v, hint, cls) => h('div', { class: cls }, h('span', { class: 'k' }, k, hint && h('small', { text: hint })), h('span', {}, v));

  const data = { month, lang: lang(), currency: cur, rate: rate ?? null, today, days, summary, categories,
    months6: months.slice(-6).map(r => ({ month: r.month, spent_egp: Number(r.spent_egp ?? 0), rate: usd ? monthRate(r.month)?.egp_per_usd ?? null : null })) };
  const slot = fn => { const el = h('div', { class: 'full grid ov' }); try { fn(el, data); } catch { /* a chart failure must not break the totals */ } return el; };

  const ins = h('div', { class: 'full', hidden: true }); // insight cards (flag-gated); shown only if one renders
  mountInsights({ isCur, today, dim, rows, categories, M: v => M(v) }).then(el => { if (el && ins.isConnected) { ins.hidden = false; ins.replaceChildren(el); } }).catch(() => {});

  return h('div', { class: 'grid ov' },
    h('section', { class: 'card hero', 'aria-labelledby': 'ov-spent' },
      h('p', { class: 'lab', id: 'ov-spent', text: isCur ? tr('spent') : tr('spent_in', { m }) }), h('p', { class: 'big' }, M(x.spent)), h('div', {}, chip),
      isCur
        ? [h('div', { class: 'pace', role: 'img', 'aria-label': tr('day_of', { d: day, n: dim }) }, bar),
          h('p', { class: 'small' }, pace[0], M(forecast(x.spent, day, dim)), pace[1], ` · ${tr('day_of', { d: day, n: dim })}`)]
        : h('p', { class: 'small', text: tr('closed') })),
    h('div', { class: 'kpis' },
      h('section', { class: 'card kpi' }, h('p', { class: 'small muted', text: tr('salary') }), h('p', { class: 'big' }, M(x.salary))),
      h('section', { class: `card kpi ${net >= 0 ? 'pos' : 'neg'}` }, h('p', { class: 'small muted', text: tr('net') }), h('p', { class: 'big' }, M(net)), h('p', { class: 'cap muted', text: tr('net_h') }))),
    notices.length ? h('div', { class: 'stack full' }, ...notices) : null,
    ins,
    slot(renderTrend), slot(renderCategory),
    h('section', { class: 'card span-half', 'aria-labelledby': 'ov-incl' }, h('h2', { id: 'ov-incl', text: tr('incl') }), h('div', { class: 'kv' },
      kv(tr('i_card'), M(x.card)), kv(allUsd ? tr('i_usd') : tr('i_foreign'), M(x.foreign), x.foreignCount ? tr('i_foreign_h', { n: x.foreignCount }) : ''),
      kv(tr('i_cash'), M(x.cash)), kv(tr('i_ref'), M(-x.refunds)), kv(tr('i_total'), M(x.spent), '', 'tot'))),
    h('section', { class: 'card span-half', 'aria-labelledby': 'ov-mv' }, h('h2', { id: 'ov-mv', text: tr('moving') }), h('p', { class: 'small muted', text: tr('mv_note') }), h('div', { class: 'kv' },
      kv(tr('m_atm'), M(x.withdrawn), tr('m_atm_h')), kv(tr('m_cash'), M(x.cash), tr('m_cash_h')), kv(tr('m_in'), M(x.xIn)), kv(tr('m_out'), M(x.xOut)), kv(tr('m_card'), M(x.repaid)))));
}

export async function render(container, params = {}) {
  const body = h('div');
  container.replaceChildren(h('div', { class: 'page-h' }, h('h1', { text: tr('title') })), body);
  stateLoading(body, { rows: 4 });
  let all, shared;
  try {
    [shared, all] = await Promise.all([load(), get(db.from('v_monthly_totals').select('*').order('month'))]);
  } catch { return stateError(body, { onRetry: () => render(container, params) }); }
  const months = all.map(r => r.month);
  const now = cairoToday().slice(0, 7);
  const first = months.includes(params.month) ? params.month : months.includes(now) ? now : months.at(-1) ?? now;
  const head = container.querySelector('.page-h');
  let seq = 0;

  async function draw(month) {
    const mine = ++seq;
    stateLoading(body, { rows: 4 });
    try {
      const [rows, review, summary] = await Promise.all([
        get(db.from('v_spending').select('occurred_at,spend_amount,currency,category_id').eq('month', month).limit(5000)),
        db.from('v_review').select('*', { count: 'exact', head: true }).then(r => r.count ?? 0),
        get(db.from('v_monthly_summary').select('*').eq('month', month))]);
      if (mine !== seq) return;
      const row = all.find(r => r.month === month);
      if (!row || !Number(row.tx_count)) {
        return stateEmpty(body, { title: tr('empty', { m: monthLabel(month, lang()) }), body: tr('empty_b'), icon: 'over',
          action: h('button', { class: 'btn btn-secondary', type: 'button', text: tr('add_cash'), on: { click: () => import('../dialogs/manual-transaction.js').then(d => d.open()) } }) });
      }
      body.replaceChildren(view({ month, row, prev: all.find(r => r.month === prevMonth(month)), rows, days: dayTotals(rows, month), review, summary,
        months: all.filter(r => r.month <= month), categories: shared.categories }));
    } catch { if (mine === seq) stateError(body, { onRetry: () => draw(month) }); }
  }
  if (months.length) head.append(monthPicker(months, first, draw));
  draw(first);
}
