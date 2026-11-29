// "Left to spend today" insight card (flag left_today). Current month only.
import { h, ico } from '../dom.js';
import { lang, t } from '../i18n.js';
import { leftToday } from './left-today-calc.js';

const T = {
  en: { title: 'Left to spend today', per_day: 'per day', spread: 'Remaining budget spread over {n} days left, today included.', spread1: 'Remaining budget for the last day of the month.',
    totals: 'Budgets {b}, spent in those categories {s}', today: 'Spent today: {a}', over: 'You are over your monthly budgets. Nothing is left to spend.',
    none_t: 'No budgets set', none_b: 'Set a monthly budget on a category to see what you can spend each day.', set: 'Set a budget', bar: 'Share of budgets spent' },
  ar: { title: 'المتبقي للإنفاق اليوم', per_day: 'في اليوم', spread: 'باقي الميزانية موزع على {n} أيام متبقية، شاملة اليوم.', spread1: 'باقي الميزانية لآخر يوم في الشهر.',
    totals: 'الميزانيات {b}، المصروف في هذه التصنيفات {s}', today: 'المصروف اليوم: {a}', over: 'تجاوزت ميزانياتك الشهرية. لم يتبق شيء للإنفاق.',
    none_t: 'لا توجد ميزانيات', none_b: 'حدد ميزانية شهرية لتصنيف لتعرف كم تنفق كل يوم.', set: 'حدد ميزانية', bar: 'نسبة المصروف من الميزانيات' },
};
const tr = (k, v) => t(T, k, v);
const cairoDay = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(ts)); // YYYY-MM-DD

// ctx: { isCur, today 'YYYY-MM-DD', dim, rows (v_spending: category_id, spend_amount, occurred_at), categories, M: egp -> node }
export function render(ctx) {
  if (!ctx.isCur) return null;
  const day = Number(ctx.today.slice(8));
  const budgets = ctx.categories.map(c => ({ id: c.id, budget: c.monthly_budget_egp }));
  const rows = ctx.rows.map(r => ({ category_id: r.category_id, amount: r.spend_amount, today: cairoDay(r.occurred_at) === ctx.today }));
  const r = leftToday(budgets, rows, day, ctx.dim);
  const sec = (...kids) => h('section', { class: 'card insight', 'aria-labelledby': 'in-left' }, h('h2', { id: 'in-left', text: tr('title') }), ...kids);
  if (r.state === 'none') {
    return sec(h('div', { class: 'notice info', role: 'note' }, ico('info'), h('div', { class: 'grow' }, h('h3', { text: tr('none_t') }), h('p', { class: 'small', text: tr('none_b') }),
      h('div', { class: 'acts' }, h('a', { class: 'btn btn-secondary', href: '#settings?tab=categories', text: tr('set') })))));
  }
  const text = (k, a) => { const [pre, post] = tr(k, { a: '\u0000' }).split('\u0000'); return h('p', { class: 'small' }, pre, a, post); };
  if (r.state === 'over') return sec(h('div', { class: 'notice err', role: 'note' }, ico('warn'), h('p', { class: 'grow', text: tr('over') })));
  const bar = h('i'); bar.style.setProperty('width', `${Math.min(r.spent / r.budget, 1) * 100}%`);
  const [bPre, bMid, bPost] = tr('totals', { b: '\u0000', s: '\u0001' }).split(/[\u0000\u0001]/);
  return sec(
    h('p', { class: 'big' }, ctx.M(r.perDay), ' ', h('span', { class: 'small muted', text: tr('per_day') })),
    h('p', { class: 'small muted', text: r.daysLeft === 1 ? tr('spread1') : tr('spread', { n: r.daysLeft }) }),
    h('div', { class: 'meter', role: 'img', 'aria-label': tr('bar') }, bar),
    h('p', { class: 'small' }, bPre, ctx.M(r.budget), bMid, ctx.M(r.spent), bPost),
    text('today', ctx.M(r.today)));
}
