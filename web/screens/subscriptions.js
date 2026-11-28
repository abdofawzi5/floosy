// Subscriptions: read-only. One select, split in the browser.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date, cairoToday } from '../format.js';
import { bidi, stateLoading, stateEmpty, stateError } from '../ui.js';

const T = {
  en: { title: 'Subscriptions', cost: 'Monthly cost', cost_h: 'Yearly plans counted as one twelfth. Currencies are not added together.', no_cost: 'No active subscriptions.',
    attn: 'Needs attention', inc: 'Price increases', d7: 'Renewing in the next 7 days', d30: 'Renewing in the next 30 days',
    stopped: 'Probably stopped', failing: 'Failing (declined)', none_attn: 'Nothing needs attention.', none_inc: 'No price changes.',
    none_7: 'Nothing renews this week.', none_30: 'Nothing else renews this month.', empty: 'No subscriptions found',
    empty_b: 'Repeating charges are found automatically after a sync.', month: '/ month', year: '/ year',
    in_days: 'in {n} days', tomorrow: 'tomorrow', today: 'today' },
  ar: { title: 'الاشتراكات', cost: 'التكلفة الشهرية', cost_h: 'الخطط السنوية تُحتسب بجزء من اثني عشر. لا تُجمع العملات معًا.', no_cost: 'لا توجد اشتراكات نشطة.',
    attn: 'تحتاج إلى انتباه', inc: 'زيادات الأسعار', d7: 'تتجدد خلال 7 أيام', d30: 'تتجدد خلال 30 يومًا',
    stopped: 'يبدو أنه متوقف', failing: 'فشل (مرفوض)', none_attn: 'لا شيء يحتاج إلى انتباه.', none_inc: 'لا تغييرات في الأسعار.',
    none_7: 'لا شيء يتجدد هذا الأسبوع.', none_30: 'لا شيء آخر يتجدد هذا الشهر.', empty: 'لا توجد اشتراكات',
    empty_b: 'تُكتشف الرسوم المتكررة تلقائيًا بعد المزامنة.', month: '/ شهريًا', year: '/ سنويًا',
    in_days: 'بعد {n} يومًا', tomorrow: 'غدًا', today: 'اليوم' },
};
const tr = (k, v) => t(T, k, v);
const STOPPED = 'Probably stopped', FAILING = 'Failing (declined)';

const dayDiff = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5);

// Pure: rows (subscriptions table) and today ('YYYY-MM-DD' Cairo) -> the screen's sections.
export function split(rows, today) {
  const live = rows.filter(r => r.status !== STOPPED);
  const cost = {};
  for (const r of live) cost[r.currency] = (cost[r.currency] || 0) + Number(r.monthly_cost || 0);
  const renew = (a, b) => live.filter(r => r.status !== FAILING && r.next_renewal && dayDiff(r.next_renewal, today) >= a && dayDiff(r.next_renewal, today) <= b)
    .sort((x, y) => x.next_renewal.localeCompare(y.next_renewal));
  return {
    cost,
    attention: rows.filter(r => r.status === STOPPED || r.status === FAILING),
    increases: rows.filter(r => r.previous_price != null && Number(r.amount) > Number(r.previous_price)),
    in7: renew(0, 7), in30: renew(8, 30),
  };
}

const amt = (n, cur) => bidi(money(n, cur === 'USD' ? 'USD' : 'EGP', lang()));
const when = (d, today) => { const n = dayDiff(d, today); return n <= 0 ? tr('today') : n === 1 ? tr('tomorrow') : tr('in_days', { n }); };

function line(r, chipEl) {
  const per = r.cycle === 'Yearly' ? tr('year') : tr('month');
  return h('div', { class: 'sub' },
    h('div', { class: 'l' }, h('strong', { class: 'merch', text: r.id }),
      h('div', { class: 'small muted' }, amt(r.amount, r.currency), ` ${per}`, r.next_renewal && ` · ${date(r.next_renewal, lang())}`)),
    h('div', {}, chipEl));
}
const section = (title, rows, none) => h('section', { class: 'card' }, h('h2', { text: title }), rows.length ? rows : h('p', { class: 'muted', text: none }));

function view(rows) {
  const today = cairoToday(), s = split(rows, today);
  const costs = Object.entries(s.cost).sort(([a], [b]) => a.localeCompare(b)).map(([cur, v]) =>
    h('p', { class: 'kpi' }, h('span', { class: 'big' }, amt(v, cur))));
  const attn = s.attention.map(r => line(r, r.status === STOPPED
    ? h('span', { class: 'chip warn' }, ico('warn'), tr('stopped')) : h('span', { class: 'chip err' }, ico('x'), tr('failing'))));
  const inc = s.increases.map(r => line(r, h('span', { class: 'chip warn' }, ico('up'),
    h('span', {}, amt(r.previous_price, r.currency), ' → ', amt(r.amount, r.currency),
      ` · ${Math.round((r.amount - r.previous_price) / r.previous_price * 100)}%`))));
  const ren = list => list.map(r => line(r, h('span', { class: 'chip tint', text: when(r.next_renewal, today) })));
  return h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('h2', { text: tr('cost') }),
      costs.length ? h('div', { class: 'kpis' }, ...costs) : h('p', { class: 'muted', text: tr('no_cost') }),
      h('p', { class: 'small muted', text: tr('cost_h') })),
    section(tr('attn'), attn, tr('none_attn')), section(tr('inc'), inc, tr('none_inc')),
    section(tr('d7'), ren(s.in7), tr('none_7')), section(tr('d30'), ren(s.in30), tr('none_30')));
}

export async function render(container) {
  const head = h('div', { class: 'page-h' }, h('h1', { text: tr('title') }));
  const body = h('div');
  container.replaceChildren(head, body);
  stateLoading(body, { rows: 4 });
  const { data, error } = await db.from('subscriptions').select('*');
  if (error) return stateError(body, { onRetry: () => render(container) });
  if (!data.length) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'sub' });
  body.replaceChildren(view(data));
}
