// Bank fees insight card (flag fees). Fees are already inside Spent; this only breaks them down. Last 6 months, not tied to the month picker.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, monthLabel } from '../format.js';
import { bidi, stateLoading, stateError } from '../ui.js';
import { feeMonths } from './fees-calc.js';

const T = {
  en: { title: 'Bank fees', inc: 'Included in Spent', month: 'This month', count: '{n} fees', count1: '1 fee', last6: 'Last 6 months', none: 'No fees', total6: 'Total, 6 months', empty: 'No bank fees in the last 6 months.', empty_b: 'Fees found in your bank SMS show up here after a sync.',
    fx: 'Foreign-currency costs are not shown. Bank SMS for dollar charges give only the dollar amount, so the extra cost of converting is not visible.',
    err: 'Could not load bank fees.' },
  ar: { title: 'رسوم البنك', inc: 'مشمولة في المصروف', month: 'هذا الشهر', count: '{n} رسوم', count1: 'رسم واحد', last6: 'آخر 6 أشهر', none: 'لا رسوم', total6: 'الإجمالي، 6 أشهر', empty: 'لا رسوم بنكية في آخر 6 أشهر.', empty_b: 'تظهر هنا الرسوم الموجودة في رسائل البنك بعد المزامنة.',
    fx: 'تكاليف العملات الأجنبية غير معروضة. رسائل البنك لعمليات الدولار تذكر مبلغ الدولار فقط، فلا تظهر تكلفة التحويل الإضافية.',
    err: 'تعذر تحميل رسوم البنك.' },
};
const tr = (k, v) => t(T, k, v);
const egp = v => bidi(money(v, 'EGP', lang()));
const cnt = c => (c === 1 ? tr('count1') : tr('count', { n: c }));

// ctx.today 'YYYY-MM-DD'. One query, only when the flag is on. Returns the card at once; it fills itself (loading, error + retry).
export function render(ctx) {
  const body = h('div');
  const fx = () => h('div', { class: 'notice info', role: 'note' }, ico('info'), h('p', { class: 'grow small', text: tr('fx') }));
  const load = async () => {
    stateLoading(body, { rows: 2 });
    const { data, error } = await db.from('v_monthly_totals').select('month, fees_egp, fee_count').order('month', { ascending: false }).limit(6);
    if (error) return stateError(body, { onRetry: load, title: tr('err') });
    const r = feeMonths(data ?? [], ctx.today.slice(0, 7));
    if (!r.count && !r.total) return body.replaceChildren(h('p', { class: 'small', text: tr('empty') }), h('p', { class: 'small muted', text: tr('empty_b') }), fx());
    const rows = r.months.map(m => {
      const bar = h('i'); bar.style.setProperty('width', `${m.pct}%`);
      const cur = m.month === r.cur.month;
      return h('li', { class: `fees-row${cur ? ' cur' : ''}`, ...(cur ? { 'aria-current': 'date' } : {}) },
        h('span', { class: 'fees-m small', text: monthLabel(m.month, lang()) }),
        h('span', { class: 'bar', 'aria-hidden': 'true' }, bar),
        h('span', { class: 'fees-a' }, m.total > 0 ? egp(m.total) : h('span', { class: 'muted', text: '–', 'aria-label': tr('none') })));
    });
    body.replaceChildren(
      h('p', { class: 'big' }, egp(r.cur.total), ' ', h('span', { class: 'chip gold', text: cnt(r.cur.count) })),
      h('p', { class: 'small muted', text: tr('month') }),
      h('h3', { text: tr('last6') }), h('ul', { class: 'fees-list' }, ...rows),
      h('p', { class: 'small' }, tr('total6'), ': ', egp(r.total)), fx());
  };
  load();
  return h('section', { class: 'card insight full fees', 'aria-labelledby': 'in-fees' },
    h('div', { class: 'fees-h' }, h('h2', { id: 'in-fees', text: tr('title') }), h('span', { class: 'chip tint', text: tr('inc') })), body);
}
