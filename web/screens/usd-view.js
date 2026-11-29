// "Months in USD" insight card (flag usd_view): last months' EGP totals converted at each month's stored rate.
import { h } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, rate, monthLabel } from '../format.js';
import { bidi } from '../ui.js';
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
  const sec = (...kids) => h('section', { class: 'card insight usd-view', 'aria-labelledby': 'in-usd' }, h('h2', { id: 'in-usd', text: tr('title') }), ...kids);
  const { data, error } = await db.from('v_monthly_totals').select('month, spent_egp').order('month', { ascending: false }).limit(4);
  if (error) return sec(h('p', { class: 'small muted', text: tr('err') }));
  if (!data.length) return sec(h('p', { class: 'small muted', text: tr('empty') }));
  const l = lang();
  let anyEst = false;
  const rows = data.map(r => {
    const mr = monthRate(r.month), state = rateNotice(mr), usd = convert(r.spent_egp, mr?.egp_per_usd);
    anyEst ||= state === 'estimated';
    const usdCell = state === 'missing'
      ? h('td', { class: 'end' }, h('span', { class: 'chip warn', text: tr('none') }), ' ', h('a', { href: '#settings?tab=rates', text: tr('add') }))
      : h('td', { class: 'end' }, bidi(money(usd, 'USD', l)),
        state === 'estimated' ? [' ', h('span', { class: 'chip gold', title: tr('est_tip'), text: tr('est') })] : []);
    return h('tr', {}, h('th', { scope: 'row', text: monthLabel(r.month, l) }), h('td', { class: 'end' }, bidi(money(Number(r.spent_egp ?? 0), 'EGP', l))),
      h('td', { class: 'end' }, state === 'missing' ? '' : bidi(rate(mr.egp_per_usd))), usdCell);
  });
  return sec(
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
      h('thead', {}, h('tr', {}, ...['month', 'egp', 'rate', 'usd'].map((k, i) => h('th', { scope: 'col', class: i ? 'end' : '', text: tr(k) })))),
      h('tbody', {}, ...rows))),
    anyEst ? h('p', { class: 'small muted', text: tr('foot') }) : null);
}
