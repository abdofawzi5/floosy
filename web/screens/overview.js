// Overview: totals, notices, what counts, money moving, currency. Charts mount into two empty slots (029, 030).
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, cairoToday, prevMonth, monthLabel } from '../format.js';
import { stateLoading, stateEmpty, stateError, monthPicker, notice, card, listRow, pageHeader, meter, dataTable, moneyNode, chipOf, disclosure } from '../ui.js';
import { load, defaultCurrency, monthRate } from '../data.js';
import { totals, delta, forecast, left, convert, rateNotice, daysIn, dayTotals } from './overview-calc.js';
import { paceChart, monthsBody } from './overview-charts-trend.js';
import { whereCard, shareBody } from './overview-charts-category.js';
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
    needs: 'Needs a look', more: 'More detail', ideas: 'Ideas for this month', share: 'Share by category', m6: 'Last 6 months', of_sal: 'of {a} salary', see_tx: 'See these transactions',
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
    needs: 'يحتاج إلى نظرة', more: 'مزيد من التفاصيل', ideas: 'أفكار لهذا الشهر', share: 'حصة كل تصنيف', m6: 'آخر 6 أشهر', of_sal: 'من راتب {a}', see_tx: 'عرض هذه المعاملات',
    empty: 'لا مصروفات في {m}', empty_b: 'تظهر المصروفات هنا بعد المزامنة التالية أو عند إضافة معاملة.', add_cash: 'إضافة معاملة' },
};
const tr = (k, v) => t(T, k, v);
const num = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const get = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };

const link = (cls, href, text) => h('a', { class: `btn ${cls}`, href, text });

const cls = (n, c) => (n.classList.add(c), n);
const go = hash => () => { location.hash = hash; };
// One "More detail" item: a disclosure button over a panel. Starts closed.
function more(title, content) {
  const btn = h('button', { class: 'disc-btn', type: 'button' }, title, ico('chev')), panel = h('div', { class: 'disc-panel' }, content);
  disclosure(btn, panel);
  return h('div', { class: 'disc' }, btn, panel);
}

function view({ month, row, prev, rows, days, review, summary, months, categories }) {
  const usd = defaultCurrency() === 'USD', cur = usd ? 'USD' : 'EGP', mr = monthRate(month), rate = usd ? mr?.egp_per_usd : null;
  const m = monthLabel(month, lang());
  const mk = rateNotice(mr);
  if (usd && mk === 'missing') {
    return notice({ kind: 'warn', icon: 'warn', title: tr('miss_t', { m }), body: tr('miss_b'), actions: [link('btn-secondary', '#settings', tr('add_rate')), link('btn-ghost', '#settings', tr('switch'))] });
  }
  const x = totals(row), p = prev ? totals(prev) : null;
  const M = v => moneyNode(usd ? convert(v, rate) : v, cur);
  const today = cairoToday(), isCur = month === today.slice(0, 7), day = Number(today.slice(8)), dim = daysIn(month);
  const pct = p && delta(x.spent, p.spent), pm = p ? monthLabel(prevMonth(month), lang()) : '';
  const chip = pct == null ? null : chipOf('', pct === 0 ? null : pct < 0 ? 'down' : 'up', tr(pct === 0 ? 'vs_same' : pct < 0 ? 'vs_down' : 'vs_up', { p: Math.abs(pct), m: pm }));
  const pace = tr('pace', { a: '\u0000' }).split('\u0000');
  const net = left(x.salary, x.spent);

  const notices = [];
  if (usd) {
    notices.push(mk === 'estimated'
      ? notice({ kind: 'warn', icon: 'warn', title: tr('est_t', { m, m2: monthLabel(mr.rate_month, lang()), r: num(mr.egp_per_usd) }), actions: [link('btn-secondary', '#settings', tr('add_rate')), link('btn-ghost', '#settings', tr('usd_open'))] })
      : notice({ kind: 'info', icon: 'info', body: tr('usd_info', { r: num(mr.egp_per_usd), m }), actions: [link('btn-ghost', '#settings', tr('usd_open'))] }));
  }
  const needs = [];
  if (review) {
    const title = review === 1 ? tr('rev_t1') : tr('rev_t', { n: review });
    needs.push(listRow({ lead: ico('review'), title, meta: tr('rev_b'), end: ico('chev'), onClick: go('#review'), label: `${title}. ${tr('rev_b')}` }));
  }
  if (x.pendingCount) {
    const amounts = Object.entries(x.pending).map(([c, a]) => `${c} ${num(Number(a))}`).join(', ');
    const title = x.pendingCount === 1 ? tr('pend_t1') : tr('pend_t', { n: x.pendingCount }), body = tr('pend_b', { a: amounts });
    needs.push(listRow({ lead: ico('info'), title, meta: body, end: ico('chev'), onClick: go(`#transactions?show=pend&month=${month}`), label: `${title}. ${body}` }));
  }

  // 048: "Dollar purchases" only when every foreign charge (rated or pending) is USD.
  const allUsd = rows.every(r => r.currency === 'EGP' || r.currency === 'USD') && Object.keys(x.pending).every(c => c === 'USD');
  const lab = (k, hint) => h('span', {}, k, hint && h('small', { class: 'muted', text: ` ${hint}` }));

  const data = { month, lang: lang(), currency: cur, rate: rate ?? null, today, days, summary, categories,
    months6: months.slice(-6).map(r => ({ month: r.month, spent_egp: Number(r.spent_egp ?? 0), rate: usd ? monthRate(r.month)?.egp_per_usd ?? null : null })) };
  const safe = (fn, cls) => { try { const n = fn(data); if (cls) n?.classList.add(cls); return n; } catch { return null; } }; // a chart failure must not break the totals

  const ideas = more(tr('ideas'), h('div'));
  ideas.hidden = true; // insight cards (flag-gated); shown only if one renders
  mountInsights({ isCur, today, dim, rows, categories, M: v => M(v) }).then(el => { if (el && ideas.isConnected) { ideas.hidden = false; ideas.lastChild.replaceChildren(el); } }).catch(() => {});

  const hero = card({ title: isCur ? tr('spent') : tr('spent_in', { m }), id: 'ov-spent' },
    h('a', { class: 'big', href: `#transactions?month=${month}` }, M(x.spent)), chip && h('div', {}, chip),
    h('div', { class: 'hero-left' }, h('p', { class: 'kv-row' }, h('span', { text: tr('net') }), h('strong', {}, M(net))),
      x.salary > 0 && meter({ value: x.spent, max: x.salary, label: tr('net') }),
      h('p', { class: 'small muted' }, tr('of_sal', { a: '\u0000' }).split('\u0000')[0], M(x.salary), tr('of_sal', { a: '\u0000' }).split('\u0000')[1],
        isCur ? [' · ', pace[0], M(forecast(x.spent, day, dim)), pace[1], ` · ${tr('day_of', { d: day, n: dim })}`] : ` · ${tr('closed')}`)),
    link('btn-ghost', `#transactions?month=${month}`, tr('see_tx')));
  hero.classList.add('hero');

  return h('div', { class: 'grid ov' },
    notices.length ? h('div', { class: 'stack full' }, ...notices) : null,
    hero,
    needs.length ? cls(card({ title: tr('needs') }, h('div', { class: 'lrows' }, ...needs)), 'span-narrow') : null,
    safe(whereCard, 'span-wide'), safe(paceChart, 'span-narrow'),
    cls(card({ title: tr('more') },
      more(tr('incl'), dataTable({ numericCols: [1], rows: [
        [tr('i_card'), M(x.card)], [lab(allUsd ? tr('i_usd') : tr('i_foreign'), x.foreignCount ? tr('i_foreign_h', { n: x.foreignCount }) : ''), M(x.foreign)],
        [tr('i_cash'), M(x.cash)], [tr('i_ref'), M(-x.refunds)], [h('strong', { text: tr('i_total') }), h('strong', {}, M(x.spent))]] })),
      more(tr('moving'), h('div', {}, h('p', { class: 'small muted', text: tr('mv_note') }), dataTable({ numericCols: [1], rows: [
        [lab(tr('m_atm'), tr('m_atm_h')), M(x.withdrawn)], [lab(tr('m_cash'), tr('m_cash_h')), M(x.cash)], [tr('m_in'), M(x.xIn)], [tr('m_out'), M(x.xOut)], [tr('m_card'), M(x.repaid)]] }))),
      more(tr('m6'), safe(monthsBody)), more(tr('share'), safe(shareBody)), ideas), 'full'));
}

export async function render(container, params = {}) {
  const body = h('div');
  container.replaceChildren(pageHeader({ title: tr('title') }), body);
  stateLoading(body, { rows: 4 });
  let all, shared, latest = null;
  try {
    [shared, all, latest] = await Promise.all([load(), get(db.from('v_monthly_totals').select('*').order('month')),
      db.from('v_transactions').select('occurred_at').neq('source', 'manual').order('occurred_at', { ascending: false }).limit(1).then(r => r.data?.[0]?.occurred_at?.slice(0, 10) ?? null, () => null)]);
  } catch { return stateError(body, { onRetry: () => render(container, params) }); }
  const months = all.map(r => r.month);
  const now = cairoToday().slice(0, 7);
  const first = months.includes(params.month) ? params.month : months.includes(now) ? now : months.at(-1) ?? now;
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
  container.replaceChildren(pageHeader({ title: tr('title'), month: months.length ? monthPicker(months, first, draw) : null, updated: latest }), body);
  draw(first);
}
