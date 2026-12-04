// By-category bars (with budgets) and share donut. Amounts arrive in EGP; data.currency/rate decide the display.
import { h, ico } from '../dom.js';
import { t } from '../i18n.js';
import { money } from '../format.js';
import { chip, card, moneyNode } from '../ui.js';
import { rankList, topWithOther } from '../rank-list.js';
import { categoryIcon } from '../icons.js';
import { name, palVar, tag } from '../data.js';
import { convert } from './overview-calc.js';
import { breakdown, isSpending } from './breakdown-calc.js';
import { ranked, budgetState, donutSlices } from './chart-category-calc.js';

const T = {
  en: { cat: 'Where it went', cat_sub: 'Largest first. The tick marks each budget.', all: 'All categories', share: 'Share by category', other: 'Other', inc: 'Includes {n}', total: 'Total',
    uncat: 'Uncategorised', disabled: 'Disabled', of: 'of {a}', over: 'Over budget by {a}', none: 'No budget set', drill: 'Open in Transactions', pct: '{p} percent',
    few: 'Too few categories for a chart. The list has every figure.', alt: 'Share of spending by category: {s}.', empty: 'No spending by category yet', empty_b: 'Categories appear here once the month has spending.',
    tags: 'Spending by tag', all_tags: 'All tags', tag_n: '{n} transactions', tag_n1: '1 transaction', tag_note: 'A purchase with two tags counts under both, so these rows do not add up to your total spending. Spending with no tag is not listed.',
    tag_empty: 'No tags used this month', tag_empty_b: 'Tag your purchases to see them grouped here.', tag_manage: 'Manage tags' },
  ar: { cat: 'أين ذهب المال', cat_sub: 'الأكبر أولًا. العلامة تشير إلى كل ميزانية.', all: 'كل التصنيفات', share: 'حصة كل تصنيف', other: 'أخرى', inc: 'تشمل {n}', total: 'الإجمالي',
    uncat: 'بدون تصنيف', disabled: 'معطّل', of: 'من {a}', over: 'تجاوز الميزانية بمقدار {a}', none: 'لا توجد ميزانية', drill: 'افتح في المعاملات', pct: '{p} بالمئة',
    few: 'عدد التصنيفات قليل لرسم بياني. القائمة فيها كل الأرقام.', alt: 'حصة المصروفات حسب التصنيف: {s}.', empty: 'لا مصروفات حسب التصنيف بعد', empty_b: 'تظهر التصنيفات هنا عند وجود مصروفات في الشهر.',
    tags: 'المصروف حسب الوسم', all_tags: 'كل الوسوم', tag_n: '{n} معاملة', tag_n1: 'معاملة واحدة', tag_note: 'العملية ذات الوسمين تُحسب تحت كليهما، فلا يساوي مجموع هذه الصفوف إجمالي مصروفاتك. المصروف بلا وسم غير معروض.',
    tag_empty: 'لا وسوم مستخدمة هذا الشهر', tag_empty_b: 'أضف وسومًا لمشترياتك لتراها مجمّعة هنا.', tag_manage: 'إدارة الوسوم' },
};
const tr = (k, v) => t(T, k, v);
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

const empty = () => ({ title: tr('empty'), body: tr('empty_b') });

function prep(data) {
  const { month, lang, currency, rate } = data;
  const rows = ranked(data.summary ?? [], data.categories ?? []);
  const conv = v => (currency === 'USD' ? convert(v, rate) : v);
  const fmt = v => money(conv(v), currency, lang);
  const M = v => moneyNode(conv(v), currency);
  const label = (cat, id) => (id === 'other' ? tr('other') : cat ? name(cat, lang) : tr('uncat'));
  const drill = id => { location.hash = `#transactions?category=${encodeURIComponent(id)}&month=${month}`; };
  const colour = (e, c, hex) => (e.style.setProperty('--c', palVar(c, hex)), e);
  return { lang, rows, fmt, M, label, drill, colour };
}

// Main view: top 5 categories plus one "Other" row, each opens Transactions.
export function whereCard(data) {
  const { lang, rows: all, fmt, M, label, drill, colour } = prep(data);
  const rows = topWithOther(all.map(r => {
    const nm = label(r.cat, r.id), b = budgetState(r.spent, r.budget), off = r.cat?.disabled;
    const caption = b.kind === 'over' ? tr('over', { a: fmt(b.diff) }) : b.kind === 'of' ? tr('of', { a: fmt(r.budget) }) : tr('none');
    const ariaLabel = [`${nm}${off ? `, ${tr('disabled')}` : ''}: ${fmt(r.spent)}`, caption, tr('drill')].join('. ');
    return { id: r.id, label: nm, tile: colour(h('span', { class: 'cico' }, categoryIcon(r.cat?.icon)), r.cat?.color ?? null, r.cat?.color_hex),
      colour: palVar(r.cat?.color ?? null, r.cat?.color_hex), value: r.spent, amount: M(r.spent), budget: r.budget, caption, ariaLabel,
      captionIcon: b.kind === 'over' && 'warn', disabled: off, muted: r.id === 'uncategorised' };
  }), 5, rest => {
    const spent = rest.reduce((a, r) => a + r.value, 0), inc = tr('inc', { n: rest.map(r => r.label).join(lang === 'ar' ? '، ' : ', ') });
    return { id: 'other', label: tr('other'), tile: colour(h('span', { class: 'cico' }, categoryIcon(undefined)), null), colour: 'var(--other)', value: spent, amount: M(spent),
      budget: null, caption: inc, ariaLabel: `${tr('other')}: ${fmt(spent)}. ${inc}` };
  });
  const body = rankList({ rows, onDrill: drill, empty: empty() });
  if (!all.length) return card({ title: tr('cat') }, body);
  return card({ title: tr('cat'), action: h('a', { class: 'btn btn-ghost', href: `#transactions?month=${data.month}`, text: tr('all') }) }, body);
}

// "More detail": share donut and legend (5 slices + Other come from donutSlices as before).
export function shareBody(data) {
  const { rows, fmt, M, label, drill, colour, lang } = prep(data);
  if (!rows.length) return rankList({ rows, empty: empty() });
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
      : h('button', { type: 'button', class: 'lg-row', 'aria-label': `${s.nm}, ${tr('pct', { p: s.p })}, ${fmt(s.v)}. ${tr('drill')}`, on: { ...on, click: () => drill(s.id) } }, ...kids));
  }));

  return h('div', {}, donut, legend);
}

// "Spending by tag": data.tagRows = the month's v_transactions rows (null when that optional read failed -> no card).
export function tagCard(data) {
  if (!data.tagRows) return null;
  const { lang, fmt, M, colour } = prep(data);
  const byId = new Map(data.categories.map(c => [c.id, c]));
  const found = breakdown(data.tagRows.filter(r => isSpending(r, byId)), r => r.tag_ids ?? []);
  const sep = lang === 'ar' ? '، ' : ', ';
  const rows = topWithOther(found.map(r => {
    const tg = tag(r.id), nm = tg ? name(tg, lang) : r.id, caption = r.count === 1 ? tr('tag_n1') : tr('tag_n', { n: r.count });
    return { id: r.id, label: nm, tile: colour(h('span', { class: 'cico' }, ico('tag')), tg?.color ?? null, tg?.color_hex), colour: palVar(tg?.color ?? null, tg?.color_hex),
      value: r.spent, amount: M(r.spent), caption, disabled: tg?.disabled, ariaLabel: `${nm}${tg?.disabled ? `, ${tr('disabled')}` : ''}: ${fmt(r.spent)}. ${caption}. ${tr('drill')}` };
  }), 5, rest => {
    const spent = rest.reduce((a, r) => a + r.value, 0), inc = tr('inc', { n: rest.map(r => r.label).join(sep) });
    return { id: 'other', label: tr('other'), tile: colour(h('span', { class: 'cico' }, categoryIcon(undefined)), null), colour: 'var(--other)', value: spent, amount: M(spent),
      caption: inc, ariaLabel: `${tr('other')}: ${fmt(spent)}. ${inc}` };
  });
  const list = rankList({ rows, onDrill: id => { location.hash = `#transactions?tag=${encodeURIComponent(id)}&month=${data.month}`; }, empty: { title: tr('tag_empty'), body: tr('tag_empty_b'), action: { label: tr('tag_manage'), href: '#settings?tab=tags' } },
    note: tr('tag_note') });
  return card({ title: tr('tags'), action: h('a', { class: 'btn btn-ghost', href: '#settings?tab=tags', text: tr('all_tags') }) },
    list);
}
