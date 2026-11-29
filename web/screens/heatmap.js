// "Spending heatmap" insight card (flag heatmap): daily spending calendar, Monday first, and no-spend streaks.
import { h } from '../dom.js';
import { lang, t } from '../i18n.js';
import { date, cairoMonth } from '../format.js';
import { dayTotals } from './overview-calc.js';
import { heat, startOffset } from './heatmap-calc.js';

const T = {
  en: { title: 'Spending heatmap', sub: 'Daily spending. Darker means more spent.', streak: 'No-spend streak now', longest: 'Longest this month', days: '{n} days', day1: '1 day',
    as_table: 'Show as table', as_cal: 'Show as calendar', day: 'Day', spent: 'Spent', none: 'No spending', pick: 'Select a day to see what was spent.',
    on: '{d}: {a}', less: 'Less', more: 'More', empty: 'No spending this month yet.', up_to: 'up to {a}', over: 'over {a}', zero: '0', cal: 'Calendar of daily spending' },
  ar: { title: 'خريطة الإنفاق', sub: 'الإنفاق اليومي. الأغمق يعني إنفاقا أكثر.', streak: 'أيام بلا إنفاق حاليا', longest: 'الأطول هذا الشهر', days: '{n} أيام', day1: 'يوم واحد',
    as_table: 'عرض كجدول', as_cal: 'عرض كتقويم', day: 'اليوم', spent: 'المصروف', none: 'بلا إنفاق', pick: 'اختر يوما لمعرفة المصروف.',
    on: '{d}: {a}', less: 'أقل', more: 'أكثر', empty: 'لا يوجد إنفاق هذا الشهر بعد.', up_to: 'حتى {a}', over: 'أكثر من {a}', zero: '0', cal: 'تقويم الإنفاق اليومي' },
};
const tr = (k, v) => t(T, k, v);
const cairoDay = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(ts));
const nDays = n => (n === 1 ? tr('day1') : tr('days', { n }));
const marks = l => (l ? '▪'.repeat(l) : '·');

// ctx: { isCur, today 'YYYY-MM-DD', dim, rows (v_spending of the shown month), M: egp -> node }. No extra query: reuses the month rows.
export function render(ctx) {
  const sec = (...kids) => h('section', { class: 'card insight full heatmap', 'aria-labelledby': 'in-heat' }, h('h2', { id: 'in-heat', text: tr('title') }), ...kids);
  const month = ctx.isCur ? ctx.today.slice(0, 7) : ctx.rows[0] && cairoMonth(ctx.rows[0].occurred_at);
  if (!month || !ctx.rows.length) return sec(h('p', { class: 'small muted', text: tr('empty') }));
  const l = lang(), last = ctx.isCur ? Number(ctx.today.slice(8)) : ctx.dim;
  const spent = dayTotals(ctx.rows, month).map(d => d.spent_egp);
  const { levels, cuts, now, longest } = heat(spent, last);
  const egp = v => `EGP ${Math.round(v).toLocaleString('en-US')}`; // text for aria-label and live region
  const label = d => tr('on', { d: date(`${month}-${String(d).padStart(2, '0')}`, l), a: spent[d - 1] ? egp(spent[d - 1]) : tr('none') });

  const sel = h('p', { class: 'sel small', 'aria-live': 'polite', text: tr('pick') });
  const cells = [];
  const grid = h('div', { class: 'cal', role: 'group', 'aria-label': tr('cal') });
  const monday = new Date(Date.UTC(2024, 0, 1)); // a Monday
  for (let i = 0; i < 7; i++) grid.append(h('div', { class: 'dow', 'aria-hidden': 'true', text: new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en', { weekday: 'short', timeZone: 'UTC' }).format(new Date(monday.getTime() + i * 864e5)) }));
  for (let i = startOffset(month); i > 0; i--) grid.append(h('div'));
  for (let d = 1; d <= ctx.dim; d++) {
    const fut = d > last, lv = fut ? 0 : levels[d - 1];
    const b = h('button', { type: 'button', class: `cell${fut ? ' fut' : ''}${month === ctx.today.slice(0, 7) && d === Number(ctx.today.slice(8)) ? ' today' : ''}`, 'data-l': lv, 'aria-pressed': 'false', disabled: fut,
      'aria-label': fut ? null : label(d), on: { click: () => { cells.forEach(c => c.setAttribute('aria-pressed', String(c === b))); sel.textContent = label(d); } } },
    h('span', { class: 'd', text: String(d) }), h('span', { class: 'lv', 'aria-hidden': 'true', text: marks(lv) }));
    cells.push(b); grid.append(b);
  }

  const body = [];
  for (let d = 1; d <= last; d++) body.push(h('tr', {}, h('th', { scope: 'row', text: date(`${month}-${String(d).padStart(2, '0')}`, l) }), h('td', { class: 'end', text: spent[d - 1] ? egp(spent[d - 1]) : tr('none') })));
  const table = h('div', { class: 'tbl-wrap', hidden: true }, h('table', { class: 'tbl' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: tr('day') }), h('th', { scope: 'col', class: 'end', text: tr('spent') }))), h('tbody', {}, ...body)));

  const toggle = h('button', { type: 'button', class: 'btn btn-secondary', 'aria-pressed': 'false', text: tr('as_table') });
  const cal = h('div', {}, grid, sel);
  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(on)); toggle.textContent = tr(on ? 'as_cal' : 'as_table');
    table.hidden = !on; cal.hidden = on;
  });

  const range = [tr('zero'), ...[...cuts.map(c => tr('up_to', { a: egp(c) })), cuts.length ? tr('over', { a: egp(cuts[cuts.length - 1]) }) : null]].filter(Boolean);
  const legend = h('div', { class: 'legend' }, h('span', { text: tr('less') }),
    ...[0, 1, 2, 3, 4].map(lv => h('span', { class: 'cell', 'data-l': lv, title: range[lv] ?? '' }, h('span', { class: 'lv', 'aria-hidden': 'true', text: marks(lv) }))),
    h('span', { text: tr('more') }), h('span', { class: 'muted', text: range.join(' / ') }));
  const stat = (k, v) => h('div', {}, h('p', { class: 'small muted', text: k }), h('p', { class: 'big', text: nDays(v) }));
  return sec(h('p', { class: 'small muted', text: tr('sub') }), h('div', { class: 'stats' }, stat(tr('streak'), now), stat(tr('longest'), longest)), toggle, cal, table, legend);
}
