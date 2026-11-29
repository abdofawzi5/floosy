// By-category bars (with budgets) and share donut. Amounts arrive in EGP; data.currency/rate decide the display.
import { h, ico } from '../dom.js';
import { t } from '../i18n.js';
import { money } from '../format.js';
import { bidi, chip } from '../ui.js';
import { categoryIcon } from '../icons.js';
import { name, palVar } from '../data.js';
import { convert } from './overview-calc.js';
import { ranked, budgetState, donutSlices } from './chart-category-calc.js';

const T = {
  en: { cat: 'By category', cat_sub: 'Largest first. The tick marks each budget.', share: 'Share by category', other: 'Other', inc: 'Includes {n}', total: 'Total',
    uncat: 'Uncategorised', disabled: 'Disabled', of: 'of {a}', over: 'Over budget by {a}', none: 'No budget set', drill: 'Open in Transactions', pct: '{p} percent',
    few: 'Too few categories for a chart. The list has every figure.', alt: 'Share of spending by category: {s}.', empty: 'No spending by category yet', empty_b: 'Categories appear here once the month has spending.' },
  ar: { cat: 'حسب التصنيف', cat_sub: 'الأكبر أولًا. العلامة تشير إلى كل ميزانية.', share: 'حصة كل تصنيف', other: 'أخرى', inc: 'تشمل {n}', total: 'الإجمالي',
    uncat: 'بدون تصنيف', disabled: 'معطّل', of: 'من {a}', over: 'تجاوز الميزانية بمقدار {a}', none: 'لا توجد ميزانية', drill: 'افتح في المعاملات', pct: '{p} بالمئة',
    few: 'عدد التصنيفات قليل لرسم بياني. القائمة فيها كل الأرقام.', alt: 'حصة المصروفات حسب التصنيف: {s}.', empty: 'لا مصروفات حسب التصنيف بعد', empty_b: 'تظهر التصنيفات هنا عند وجود مصروفات في الشهر.' },
};
const tr = (k, v) => t(T, k, v);
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

const card = (id, title, sub, ...kids) => h('section', { class: 'card chart span-half', 'aria-labelledby': `h-${id}` },
  h('div', { class: 'card-h' }, h('div', {}, h('h2', { id: `h-${id}`, text: title }), sub && h('p', { class: 'small muted', text: sub }))), ...kids);
const empty = () => h('div', { class: 'chart-empty' }, ico('over'), h('div', {}, h('p', {}, h('strong', { text: tr('empty') })), h('p', { class: 'small', text: tr('empty_b') })));

export function render(el, data) {
  const { month, lang, currency, rate } = data;
  const rows = ranked(data.summary ?? [], data.categories ?? []);
  const conv = v => (currency === 'USD' ? convert(v, rate) : v);
  const fmt = v => money(conv(v), currency, lang);
  const M = v => bidi(fmt(v));
  const label = (cat, id) => (id === 'other' ? tr('other') : cat ? name(cat, lang) : tr('uncat'));
  const drill = id => () => { location.hash = `#transactions?category=${encodeURIComponent(id)}&month=${month}`; };
  const colour = (e, c, hex) => (e.style.setProperty('--c', palVar(c, hex)), e);

  if (!rows.length) { el.append(card('cat', tr('cat'), '', empty()), card('share', tr('share'), '', empty())); return; }

  // ---- by category
  const scale = Math.max(...rows.map(r => Math.max(r.spent, r.budget ?? 0)));
  const list = h('ul', { class: 'catlist' }, rows.map(r => {
    const nm = label(r.cat, r.id), b = budgetState(r.spent, r.budget), off = r.cat?.disabled;
    const al = [`${nm}${off ? `, ${tr('disabled')}` : ''}: ${fmt(r.spent)}`,
      b.kind === 'over' ? tr('over', { a: fmt(b.diff) }) : b.kind === 'of' ? tr('of', { a: fmt(r.budget) }) : tr('none'), tr('drill')].join('. ');
    const fill = h('i'); fill.style.setProperty('width', `${(r.spent / scale) * 100}%`); fill.style.setProperty('background', palVar(r.cat?.color ?? null, r.cat?.color_hex));
    const trk = h('span', { class: 'trk', 'aria-hidden': 'true' }, fill);
    if (r.budget) { const tick = h('b'); tick.style.setProperty('inset-inline-start', `calc(${(r.budget / scale) * 100}% - 1px)`); trk.append(tick); }
    return h('li', {}, h('button', { type: 'button', class: 'catrow', 'aria-label': al, on: { click: drill(r.id) } },
      colour(h('span', { class: 'cico' }, categoryIcon(r.cat?.icon)), r.cat?.color ?? null, r.cat?.color_hex),
      h('span', { class: 'cr-main' },
        h('span', { class: 'cr-t' }, h('span', { class: `cr-n${r.id === 'uncategorised' ? ' muted' : ''}` }, h('strong', { text: nm }), off && chip.disabled()), M(r.spent)),
        trk,
        h('span', { class: 'cap muted' },
          b.kind === 'over' && h('span', { class: 'chip err' }, ico('warn'), tr('over', { a: fmt(b.diff) })), b.kind === 'over' && ' ',
          b.kind === 'none' ? tr('none') : tr('of', { a: fmt(r.budget) })))));
  }));

  // ---- share
  const d = donutSlices(rows.map(r => ({ id: r.id, v: r.spent })));
  const byId = new Map(rows.map(r => [r.id, r]));
  const sep = lang === 'ar' ? '، ' : ', ';
  const info = d.slices.map(s => ({ ...s, nm: label(byId.get(s.id)?.cat, s.id), cat: byId.get(s.id)?.cat,
    inc: s.other?.map(id => label(byId.get(id).cat, id)).join(sep) }));
  const grey = s => (s.id === 'other' ? 'var(--other)' : palVar(s.cat?.color ?? null, s.cat?.color_hex));
  const alt = tr('alt', { s: info.map(s => `${s.nm} ${tr('pct', { p: s.p })} ${fmt(s.v)}`).join('; ') });

  let donut = h('p', { class: 'small muted', text: tr('few') }), setCentre = () => {}, hi = () => {};
  if (d.chart) {
    const R = 70, C = 2 * Math.PI * R, gap = 2;
    let off = 0;
    const circles = info.map(s => {
      const len = s.v / d.total * C, vis = Math.max(0, len - gap);
      const c = svg('circle', { class: 'slice', r: R, cx: 100, cy: 100, stroke: grey(s), 'stroke-dasharray': `${vis.toFixed(2)} ${(C - vis).toFixed(2)}`, 'stroke-dashoffset': (-off - gap / 2).toFixed(2) });
      off += len; return c;
    });
    const g = svg('g', { transform: 'rotate(-90 100 100)', fill: 'none', 'stroke-width': 26 }); g.append(...circles);
    const root = svg('svg', { viewBox: '0 0 200 200', width: 200, height: 200, role: 'img', 'aria-label': alt }); root.append(g);
    const cl = h('span', { class: 'dc-l small muted', text: tr('total') }), cv = h('span', { class: 'dc-v' }, M(d.total));
    donut = h('div', { class: 'donut' }, root, h('div', { class: 'dcenter', 'aria-hidden': 'true' }, cl, cv));
    hi = i => circles.forEach((c, j) => c.classList.toggle('hi', j === i));
    setCentre = i => { cl.textContent = i == null ? tr('total') : `${info[i].nm} ${info[i].p}%`; cv.replaceChildren(M(i == null ? d.total : info[i].v)); hi(i); };
  }

  const legend = h('ul', { class: 'lglist' }, info.map((s, i) => {
    const isOther = s.id === 'other';
    const kids = [colour(h('span', { class: 'sw-c' }), null),
      h('span', { class: 'lg-n' }, h('span', { class: 'lg-name' }, s.nm, s.cat?.disabled && [' ', chip.disabled()]), s.inc && h('span', { class: 'small muted', text: tr('inc', { n: s.inc }) })),
      h('span', { class: 'lg-p amt', text: `${s.p}%` }), h('span', { class: 'lg-a' }, M(s.v))];
    kids[0].style.setProperty('background', grey(s));
    const on = { mouseenter: () => setCentre(i), mouseleave: () => setCentre(null), focus: () => setCentre(i), blur: () => setCentre(null) };
    return h('li', {}, isOther ? h('div', { class: 'lg-row' }, ...kids)
      : h('button', { type: 'button', class: 'lg-row', 'aria-label': `${s.nm}, ${tr('pct', { p: s.p })}, ${fmt(s.v)}. ${tr('drill')}`, on: { ...on, click: drill(s.id) } }, ...kids));
  }));

  el.append(card('cat', tr('cat'), tr('cat_sub'), list), card('share', tr('share'), '', donut, legend));
}
