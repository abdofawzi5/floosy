// "Months in USD" insight card (flag usd_view): last months' EGP totals converted at each month's stored rate.
import { h } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { rate, monthLabel } from '../format.js';
import { bidi, card, chipOf, dataTable, moneyNode, stateEmpty, stateError } from '../ui.js';
import { monthRate } from '../data.js';
import { convert, rateNotice } from './overview-calc.js';

const T = {
  en: { title: 'Months in USD', month: 'Month', egp: 'EGP spent', rate: 'Rate (EGP per 1 USD)', usd: 'USD', est: 'Estimated rate',
    est_tip: 'No rate stored for this month. The latest earlier rate is used.', none: 'No rate', add: 'Add a rate in Settings',
    foot: 'Estimated rate: the month has no stored rate, so the latest earlier one is used.', empty: 'No months to show yet.', err: 'Could not load the monthly totals.' },
  ar: { title: 'الأشهر بالدولار', month: 'الشهر', egp: 'المصروف بالجنيه', rate: 'السعر (جنيه لكل 1 دولار)', usd: 'دولار', est: 'سعر تقديري',
    est_tip: 'لا يوجد سعر محفوظ لهذا الشهر. يُستخدم آخر سعر سابق.', none: 'لا يوجد سعر', add: 'أضف سعرًا في الإعدادات',
    foot: 'سعر تقديري: لا يوجد سعر محفوظ لهذا الشهر فيُستخدم آخر سعر سابق.', empty: 'لا توجد أشهر لعرضها بعد.', err: 'تعذر تحميل إجماليات الأشهر.' },
};
const tr = (k, v) => t(T, k, v);

// Rates are already cached by data.js load(); only the totals need a query (sent only when the flag is on).
export async function render() {
  const sec = (...kids) => card({ title: tr('title'), cls: 'insight usd-view' }, ...kids);
  const { data, error } = await db.from('v_monthly_totals').select('month, spent_egp').order('month', { ascending: false }).limit(4);
  if (error) { const b = h('div'), c = sec(b); stateError(b, { title: tr('err'), onRetry: async () => c.replaceWith(await render()) }); return c; }
  if (!data.length) { const b = h('div'), c = sec(b); stateEmpty(b, { title: tr('empty'), compact: true }); return c; }
  const l = lang();
  let anyEst = false;
  const rows = data.map(r => {
    const mr = monthRate(r.month), state = rateNotice(mr), usd = convert(r.spent_egp, mr?.egp_per_usd);
    anyEst ||= state === 'estimated';
    const est = chipOf('', 'info', tr('est')); est.title = tr('est_tip');
    const usdCell = state === 'missing'
      ? h('span', {}, chipOf('warn', 'warn', tr('none')), ' ', h('a', { href: '#settings?tab=rates', text: tr('add') }))
      : h('span', {}, moneyNode(usd, 'USD'), state === 'estimated' ? [' ', est] : []);
    return [monthLabel(r.month, l), moneyNode(Number(r.spent_egp ?? 0), 'EGP'), state === 'missing' ? '' : bidi(rate(mr.egp_per_usd)), usdCell];
  });
  return sec(h('div', { class: 'tbl-wrap' }, dataTable({ caption: tr('title'), heads: ['month', 'egp', 'rate', 'usd'].map(tr), rows, numericCols: [1, 2, 3] })),
    anyEst ? h('p', { class: 'small muted', text: tr('foot') }) : null);
}
