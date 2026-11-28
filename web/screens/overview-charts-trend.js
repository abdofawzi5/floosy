// Overview charts 1 and 2: spending vs pace, last 6 months. Inline SVG drawn at the real pixel width, no libraries.
import { h, ico } from '../dom.js';
import { t } from '../i18n.js';
import { money, monthLabel } from '../format.js';
import { bidi } from '../ui.js';
import { monthRate } from '../data.js';
import { daysIn, forecast } from './overview-calc.js';
import { cumulative, paceLine, niceMax, dayTicks, monthValues } from './chart-trend-calc.js';

const T = {
  en: { pace: 'Spending vs pace', pace_sub: 'Day {d} of {n} · on pace for {a}', pace_closed: 'Month closed · {a} in total', actual: 'Spent so far', fc: 'Forecast to month end',
    pace_alt: 'Cumulative spending by day in {m}. {a} spent by day {d}. On pace for {f} by day {n}.', pace_alt_closed: 'Cumulative spending by day in {m}. {a} in total.',
    help: 'Hover, touch, or use the left and right arrow keys to read a day.', help6: 'Hover, touch, or tab to a bar to read it.',
    day: 'Day {d}: {a} so far', day_fc: 'Day {d}: forecast {a}', that: '{a} that day',
    table: 'View as table', chart: 'View as chart', t_day: 'Day', t_that: 'That day', t_run: 'Running total', t_month: 'Month', t_total: 'Total',
    m6: 'Last 6 months', m6_sub: 'Total spending per month, in {c}', m6_alt: 'Total spending for each of the last 6 months. {m} is highlighted: {a}.',
    m6_est: '* Uses the nearest earlier rate, so this month is an estimate.', m6_norate: '{m}: no rate and no earlier rate, so it is left out.',
    e_pace: 'No spending yet in {m}', e_pace_b: 'The line appears after the first expense.', e_6: 'No spending in the last 6 months' },
  ar: { pace: 'المصروف مقابل المعدل', pace_sub: 'اليوم {d} من {n} · بهذا المعدل {a}', pace_closed: 'الشهر مغلق · الإجمالي {a}', actual: 'المصروف حتى الآن', fc: 'التوقع حتى نهاية الشهر',
    pace_alt: 'المصروف التراكمي حسب اليوم في {m}. {a} حتى اليوم {d}. بهذا المعدل {f} حتى اليوم {n}.', pace_alt_closed: 'المصروف التراكمي حسب اليوم في {m}. الإجمالي {a}.',
    help: 'مرّر المؤشر أو المس أو استخدم مفتاحي السهم لقراءة يوم.', help6: 'مرّر المؤشر أو المس أو انتقل بمفتاح Tab إلى عمود لقراءته.',
    day: 'اليوم {d}: {a} حتى الآن', day_fc: 'اليوم {d}: التوقع {a}', that: '{a} في ذلك اليوم',
    table: 'عرض كجدول', chart: 'عرض كرسم', t_day: 'اليوم', t_that: 'في ذلك اليوم', t_run: 'الإجمالي التراكمي', t_month: 'الشهر', t_total: 'الإجمالي',
    m6: 'آخر 6 أشهر', m6_sub: 'إجمالي المصروف شهريًا، بـ {c}', m6_alt: 'إجمالي المصروف لكل شهر من آخر 6 أشهر. شهر {m} مميّز: {a}.',
    m6_est: '* يستخدم أقرب سعر سابق، لذلك هذا الشهر تقديري.', m6_norate: '{m}: لا يوجد سعر ولا سعر سابق، لذلك لم يُعرض.',
    e_pace: 'لا مصروفات بعد في {m}', e_pace_b: 'يظهر الخط بعد أول مصروف.', e_6: 'لا مصروفات في آخر 6 أشهر' },
};
const tr = (k, v) => t(T, k, v);

const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, text) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
};
const f1 = v => v.toFixed(1);
const tick = v => (v >= 10000 ? `${v / 1000}K` : v.toLocaleString('en-US', { maximumFractionDigits: 2 }));
const H = 220, ML = 46, MR = 22;

// Calls draw(width) -> svg now and on every width change; the plot div gets the new svg.
function fit(plot, draw) {
  let w = 0;
  const go = () => { const nw = Math.floor(plot.clientWidth); if (nw >= 120 && nw !== w) { w = nw; plot.replaceChildren(draw(w)); } };
  new ResizeObserver(go).observe(plot); go();
}

// Horizontal gridlines with value labels on the inline-start side.
function grid(g, sc, y, w, rtl) {
  const L = rtl ? MR : ML, R = rtl ? w - ML : w - MR;
  for (let v = 0; v <= sc.max + 1e-9; v += sc.step) {
    g.append(s('line', { class: v === 0 ? 'bl' : 'gl', x1: L, x2: R, y1: f1(y(v)), y2: f1(y(v)) }),
      s('text', { class: 'ax', x: rtl ? w - ML + 8 : ML - 8, y: f1(y(v) + 4), 'text-anchor': rtl ? 'start' : 'end' }, tick(v)));
  }
  return { L, R };
}

function card(id, title, sub, cls, tbl, ...body) {
  return h('section', { class: `card chart ${cls}`, 'aria-labelledby': `h-${id}` },
    h('div', { class: 'card-h' }, h('div', {}, h('h2', { id: `h-${id}`, text: title }), sub && h('p', { class: 'small muted', text: sub })), tbl), ...body);
}
const empty = (title, body) => h('div', { class: 'chart-empty' }, ico('over'), h('div', {}, h('p', {}, h('strong', { text: title })), body && h('p', { class: 'small muted', text: body })));

// A card whose body switches between chart and table. build(showTable) -> { sub, nodes }.
function switchable(id, title, cls, build) {
  let tbl = false;
  const sec = card(id, title, '', cls, null);
  const btn = h('button', { class: 'btn btn-ghost', type: 'button', 'aria-pressed': 'false', on: { click: () => { tbl = !tbl; draw(); } } });
  function draw() {
    const { sub, nodes } = build(tbl);
    btn.textContent = tr(tbl ? 'chart' : 'table'); btn.setAttribute('aria-pressed', String(tbl));
    sec.replaceChildren(h('div', { class: 'card-h' }, h('div', {}, h('h2', { id: `h-${id}`, text: title }), sub && h('p', { class: 'small muted', text: sub })), btn), ...nodes);
  }
  draw();
  return sec;
}

const table = (alt, heads, rows) => h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('caption', { class: 'sr', text: alt }),
  h('thead', {}, h('tr', {}, ...heads.map(x => h('th', { scope: 'col', text: x })))), h('tbody', {}, ...rows)));

function paceCard(d) {
  const rtl = d.lang === 'ar', usd = d.currency === 'USD', k = usd ? 1 / d.rate : 1, cur = d.currency;
  const dim = daysIn(d.month), isCur = d.month === d.today.slice(0, 7);
  const cum = cumulative(d.days, dim, isCur ? Number(d.today.slice(8)) : null), day = cum.length - 1;
  const total = cum[day] * k, fcEnd = isCur && day > 0 ? forecast(cum[day], day, dim) * k : null, pl = isCur ? paceLine(cum, dim) : null;
  const m = monthLabel(d.month, d.lang), P = v => money(v, cur, d.lang), iso = v => `⁦${P(v)}⁩`;
  if (!(total > 0)) return card('pace', tr('pace'), m, 'span-wide', null, empty(tr('e_pace', { m }), tr('e_pace_b')));
  const alt = pl ? tr('pace_alt', { m, a: iso(total), d: day, f: iso(pl.end * k), n: dim }) : tr('pace_alt_closed', { m, a: iso(total) });

  return switchable('pace', tr('pace'), 'span-wide', showTable => {
    const sub = pl ? tr('pace_sub', { d: day, n: dim, a: iso(pl.end * k) }) : tr('pace_closed', { a: iso(total) });
    if (showTable) {
      const rows = [];
      for (let i = 1; i <= day; i++) { const v = Number(d.days[i - 1]?.spent_egp) * k; if (v) rows.push(h('tr', {}, h('th', { scope: 'row', text: String(i) }), h('td', {}, bidi(P(v))), h('td', {}, bidi(P(cum[i] * k))))); }
      if (pl) rows.push(h('tr', { class: 'fc-row' }, h('th', { scope: 'row', text: String(dim) }), h('td', { colspan: 2 }, `${tr('fc')}: `, bidi(P(pl.end * k)))));
      return { sub, nodes: [table(alt, [tr('t_day'), tr('t_that'), tr('t_run')], rows)] };
    }
    const key = dash => h('span', {}, (() => { const v = s('svg', { class: 'key', width: 22, height: 10, 'aria-hidden': 'true' }); v.append(s('line', { x1: 0, x2: 22, y1: 5, y2: 5, class: `k-line${dash ? ' dash' : ''}` })); return v; })(), tr(dash ? 'fc' : 'actual'));
    const ro = h('p', { class: 'readout small muted', id: 'ov-ro-pace', 'aria-live': 'polite', text: tr('help') });
    const plot = h('div', { class: 'plot', tabindex: 0, role: 'group', 'aria-label': alt, 'aria-describedby': 'ov-ro-pace' });
    let geo = null, sel = day;
    const sc = niceMax([total, pl ? pl.end * k : 0]);

    function drawSvg(w) {
      const mt = 14, mb = 28, pw = w - ML - MR, ph = H - mt - mb, x = i => (rtl ? w - ML : ML) + (rtl ? -1 : 1) * ((i - 1) / (dim - 1)) * pw, y = v => mt + ph * (1 - v / sc.max);
      geo = { x, y, mt, bot: H - mb };
      const svg = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}`, 'aria-hidden': 'true', focusable: 'false' }), g = svg;
      grid(g, sc, y, w, rtl);
      for (const i of dayTicks(dim)) g.append(s('text', { class: 'ax', x: f1(x(i)), y: H - 8, 'text-anchor': 'middle' }, String(i)));
      const pts = []; for (let i = 1; i <= day; i++) pts.push(`${f1(x(i))},${f1(y(cum[i] * k))}`);
      const line = `M${pts.join('L')}`, base = f1(y(0));
      g.append(s('path', { class: 'area', d: `${line}L${f1(x(day))},${base}L${f1(x(1))},${base}Z` }), s('path', { class: 'ln', d: line }));
      if (pl) {
        g.append(s('path', { class: 'ln dash', d: `M${f1(x(day))},${f1(y(cum[day] * k))}L${f1(x(dim))},${f1(y(pl.end * k))}` }),
          s('circle', { class: 'dot hollow', cx: f1(x(dim)), cy: f1(y(pl.end * k)), r: 5 }),
          s('text', { class: 'ax lab', x: f1(x(dim)), y: f1(y(pl.end * k) - 12), 'text-anchor': rtl ? 'start' : 'end' }, `≈ ${tick(Math.round(pl.end * k))}`));
      }
      g.append(s('circle', { class: 'dot', cx: f1(x(day)), cy: f1(y(cum[day] * k)), r: 5 }),
        s('line', { class: 'xh', y1: mt, y2: H - mb, hidden: '' }), s('circle', { class: 'dot xd', r: 5, hidden: '' }));
      return svg;
    }
    function at(i) {
      if (!geo) return;
      i = Math.max(1, Math.min(dim, i)); sel = i;
      const v = i <= day ? cum[i] : cum[day] + (pl.end - cum[day]) * (i - day) / (dim - day);
      const X = geo.x(i), xh = plot.querySelector('.xh'), xd = plot.querySelector('.xd');
      xh.setAttribute('x1', X); xh.setAttribute('x2', X); xd.setAttribute('cx', X); xd.setAttribute('cy', geo.y(v * k)); xh.removeAttribute('hidden'); xd.removeAttribute('hidden');
      let label = tr(i <= day ? 'day' : 'day_fc', { d: i, a: iso(v * k) });
      const one = i <= day ? Number(d.days[i - 1]?.spent_egp) * k : 0;
      if (one) label += ` · ${tr('that', { a: iso(one) })}`;
      ro.textContent = label;
    }
    fit(plot, w => { const svg = drawSvg(w); queueMicrotask(() => { if (geo && plot.firstChild === svg && plot.dataset.read) at(sel); }); return svg; });
    const dayAt = ev => { const r = plot.getBoundingClientRect(), p = rtl ? r.right - ev.clientX - ML : ev.clientX - r.left - ML; return Math.round(p / (r.width - ML - MR) * (dim - 1)) + 1; };
    plot.addEventListener('pointermove', ev => { plot.dataset.read = '1'; at(dayAt(ev)); });
    plot.addEventListener('focus', () => { plot.dataset.read = '1'; at(sel); });
    plot.addEventListener('keydown', ev => {
      const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[ev.key];
      if (step === undefined && ev.key !== 'Home' && ev.key !== 'End') return;
      ev.preventDefault(); plot.dataset.read = '1'; at(ev.key === 'Home' ? 1 : ev.key === 'End' ? dim : sel + step);
    });
    return { sub, nodes: [h('div', { class: 'legend' }, key(false), pl && key(true)), plot, ro] };
  });
}

function monthsCard(d) {
  const rtl = d.lang === 'ar', usd = d.currency === 'USD', cur = d.currency, P = v => money(v, cur, d.lang), iso = v => `⁦${P(v)}⁩`;
  const V = monthValues(d.months6, usd, mm => monthRate(mm)?.estimated), name = mm => monthLabel(mm, d.lang);
  if (V.every(x => !x.v)) return card('m6', tr('m6'), '', 'span-narrow', null, empty(tr('e_6'), tr('e_pace_b')));
  const selV = V.find(x => x.month === d.month), alt = tr('m6_alt', { m: name(d.month), a: selV?.v == null ? '—' : iso(selV.v) });
  const notes = [V.some(x => x.est) && tr('m6_est'), ...V.filter(x => x.v === null).map(x => tr('m6_norate', { m: name(x.month) }))].filter(Boolean).map(x => h('p', { class: 'small muted', text: x }));

  return switchable('m6', tr('m6'), 'span-narrow', showTable => {
    const sub = tr('m6_sub', { c: cur });
    if (showTable) {
      return { sub, nodes: [table(alt, [tr('t_month'), tr('t_total')], V.map(x => h('tr', {}, h('th', { scope: 'row', text: name(x.month) + (x.est ? ' *' : '') }), h('td', {}, x.v === null ? '—' : bidi(P(x.v)))))), ...notes] };
    }
    const ro = h('p', { class: 'readout small muted', id: 'ov-ro-m6', 'aria-live': 'polite', text: tr('help6') });
    const plot = h('div', { class: 'plot', role: 'group', 'aria-label': alt });
    const sc = niceMax(V.map(x => x.v));
    fit(plot, w => {
      const mt = 26, mb = 28, pw = w - ML - MR, ph = H - mt - mb, band = pw / 6, bw = Math.min(24, band * 0.5), y = v => mt + ph * (1 - v / sc.max);
      const svg = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}`, focusable: 'false' }), { L } = grid(svg, sc, y, w, rtl);
      V.forEach((x, i) => {
        const cx = L + band * (rtl ? 5 - i : i) + band / 2, on = x.month === d.month, lab = `${name(x.month)}: ${x.v === null ? '—' : iso(x.v)}${x.est ? ' *' : ''}`;
        const g = s('g', { class: 'bargrp', tabindex: 0, role: 'img', 'aria-label': lab }), cls = on ? ' sel' : '';
        g.append(s('rect', { class: 'hit', x: f1(L + band * (rtl ? 5 - i : i)), y: mt, width: f1(band), height: ph + mb }));
        if (x.v !== null) {
          const top = y(x.v);
          g.append(s('rect', { class: `mbar${cls}`, x: f1(cx - bw / 2), y: f1(top), width: f1(bw), height: f1(Math.max(1, y(0) - top)), rx: 4 }),
            s('rect', { class: `mbar-flat${cls}`, x: f1(cx - bw / 2), y: f1(y(0) - 4), width: f1(bw), height: 4 }));
          if (on) g.append(s('text', { class: 'ax lab', x: f1(cx), y: f1(top - 6), 'text-anchor': 'middle' }, Math.round(x.v).toLocaleString('en-US')));
        } else g.append(s('text', { class: 'ax', x: f1(cx), y: f1(y(0) - 8), 'text-anchor': 'middle' }, '—'));
        g.append(s('text', { class: `ax${on ? ' lab' : ''}`, x: f1(cx), y: H - 8, 'text-anchor': 'middle' },
          new Intl.DateTimeFormat(d.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'short', timeZone: 'UTC' }).format(new Date(`${x.month}-01T00:00:00Z`)) + (x.est ? '*' : '')));
        const read = () => { ro.textContent = lab; };
        g.addEventListener('pointerover', read); g.addEventListener('focus', read);
        svg.append(g);
      });
      return svg;
    });
    return { sub, nodes: [plot, ro, ...notes] };
  });
}

export function render(el, data) {
  const usd = data.currency === 'USD';
  if (usd && !(data.rate > 0)) return;
  el.append(paceCard(data), monthsCard(data));
}
