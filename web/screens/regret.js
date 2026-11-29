// "Regret spending" insight card (flag worth_it): this month's spending marked not worth it, by category, from v_monthly_regret.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { cairoMonth, monthLabel } from '../format.js';
import { categoryIcon } from '../icons.js';
import { name, palVar } from '../data.js';

const T = {
  en: { title: 'Regret spending', sub: 'Spending you marked as not worth it in {m}. It is not part of the totals above.', total: 'Total', n: 'Purchases: {n}',
    empty: 'Nothing marked not worth it in {m}.', empty_b: 'Open a transaction and tap “Not worth it” to see it here.', err: 'Could not load regret spending.', uncat: 'Uncategorised' },
  ar: { title: 'مصروف ندمت عليه', sub: 'ما علّمته بأنه لا يستحق في {m}. لا يدخل في الإجماليات أعلاه.', total: 'الإجمالي', n: 'المشتريات: {n}',
    empty: 'لا شيء معلَّم بأنه لا يستحق في {m}.', empty_b: 'افتح معاملة واضغط «لا تستحق» لتظهر هنا.', err: 'تعذّر تحميل المصروف الذي ندمت عليه.', uncat: 'بدون تصنيف' },
};
const tr = (k, v) => t(T, k, v);

// ctx: { month? (YYYY-MM, wins over rows), today, rows (v_spending of the shown month), categories, M: egp -> node }. One query, only when the flag is on.
export async function render(ctx) {
  const month = ctx.month ?? (ctx.rows[0] ? cairoMonth(ctx.rows[0].occurred_at) : ctx.today.slice(0, 7)); // follows the month picker through the rows
  const m = monthLabel(month, lang());
  const sec = (...kids) => h('section', { class: 'card insight regret', 'aria-labelledby': 'in-regret' }, h('h2', { id: 'in-regret', text: tr('title') }), ...kids);
  const { data, error } = await db.from('v_monthly_regret').select('category_id, regret_egp, tx_count').eq('month', month);
  if (error) return sec(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('err') })));
  const list = data.map(r => ({ ...r, v: Number(r.regret_egp) || 0, cat: ctx.categories.find(c => c.id === r.category_id) })).sort((a, b) => b.v - a.v);
  if (!list.length) return sec(h('div', { class: 'chart-empty' }, ico('over'), h('div', {}, h('p', {}, h('strong', { text: tr('empty', { m }) })), h('p', { class: 'small', text: tr('empty_b') }))));
  const top = list[0].v || 1;
  const items = list.map(r => {
    const fill = h('i'); fill.style.setProperty('width', `${(r.v / top) * 100}%`); fill.style.setProperty('background', palVar(r.cat?.color ?? null, r.cat?.color_hex));
    return h('li', { class: 'rg-item' }, h('span', { class: 'cico', 'aria-hidden': 'true' }, categoryIcon(r.cat?.icon)),
      h('div', { class: 'grow' }, h('p', { class: 'rg-t' }, h('strong', { dir: 'auto', text: r.cat ? name(r.cat, lang()) : tr('uncat') }), ctx.M(r.v)),
        h('span', { class: 'trk', 'aria-hidden': 'true' }, fill), h('p', { class: 'small muted', text: tr('n', { n: r.tx_count }) })));
  });
  return sec(h('p', { class: 'small muted', text: tr('sub', { m }) }),
    h('p', { class: 'big' }, ctx.M(list.reduce((s, r) => s + r.v, 0)), ' ', h('span', { class: 'small muted', text: tr('total') })), h('ul', { class: 'rg-list' }, ...items));
}
