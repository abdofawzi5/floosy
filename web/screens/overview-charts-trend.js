// Overview charts 1 and 2: spending vs pace, last 6 months. Inline SVG drawn at the real pixel width, no libraries.
import { h, ico } from '../dom.js';
import { t } from '../i18n.js';
import { money, monthLabel } from '../format.js';
import { bidi, card as uiCard, dataTable } from '../ui.js';
import { monthRate } from '../data.js';
import { daysIn, forecast } from './overview-calc.js';
import { cumulative, paceLine, niceMax, dayTicks, monthValues } from './chart-trend-calc.js';

const T = {
  en: { pace: 'This month so far', pace_sub: 'Day {d} of {n} · on pace for {a}', pace_closed: 'Month closed · {a} in total', actual: 'Spent so far', fc: 'Forecast to month end',
    pace_alt: 'Cumulative spending by day in {m}. {a} spent by day {d}. On pace for {f} by day {n}.', pace_alt_closed: 'Cumulative spending by day in {m}. {a} in total.',
    help: 'Hover, touch, or use the left and right arrow keys to read a day.',
    day: 'Day {d}: {a} so far', day_fc: 'Day {d}: forecast {a}', that: '{a} that day',
    table: 'View as table', chart: 'View as chart', t_day: 'Day', t_that: 'That day', t_run: 'Running total', t_month: 'Month', t_total: 'Total',
    m6: 'Last 6 months', m6_sub: 'Total spending per month, in {c}',
    m6_est: '* Uses the nearest earlier rate, so this month is an estimate.', m6_norate: '{m}: no rate and no earlier rate, so it is left out.',
    e_pace: 'No spending yet in {m}', e_pace_b: 'The line appears after the first expense.', e_6: 'No spending in the last 6 months' },
  ar: { pace: 'هذا الشهر حتى الآن', pace_sub: 'اليوم {d} من {n} · بهذا المعدل {a}', pace_closed: 'الشهر مغلق · الإجمالي {a}', actual: 'المصروف حتى الآن', fc: 'التوقع حتى نهاية الشهر',
    pace_alt: 'المصروف التراكمي حسب اليوم في {m}. {a} حتى اليوم {d}. بهذا المعدل {f} حتى اليوم {n}.', pace_alt_closed: 'المصروف التراكمي حسب اليوم في {m}. الإجمالي {a}.',
    help: 'مرّر المؤشر أو المس أو استخدم مفتاحي السهم لقراءة يوم.',
    day: 'اليوم {d}: {a} حتى الآن', day_fc: 'اليوم {d}: التوقع {a}', that: '{a} في ذلك اليوم',
    table: 'عرض كجدول', chart: 'عرض كرسم', t_day: 'اليوم', t_that: 'في ذلك اليوم', t_run: 'الإجمالي التراكمي', t_month: 'الشهر', t_total: 'الإجمالي',
    m6: 'آخر 6 أشهر', m6_sub: 'إجمالي المصروف شهريًا، بـ {c}',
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

const empty = (title, body) => h('div', { class: 'chart-empty' }, ico('over'), h('div', {}, h('p', {}, h('strong', { text: title })), body && h('p', { class: 'small muted', text: body })));

// A card whose body switches between chart and table. build(showTable) -> { sub, nodes }.
function switchable(title, build) {
  let tbl = false;
  const body = h('div'), btn = h('button', { class: 'btn btn-ghost', type: 'button', on: { click: () => { tbl = !tbl; draw(); } } });
  const sec = uiCard({ title, action: btn }, body);
  sec.classList.add('chart');
  function draw() {
    const { sub, nodes } = build(tbl);
    btn.textContent = tr(tbl ? 'chart' : 'table');
    body.replaceChildren(sub && h('p', { class: 'small muted', text: sub }), ...nodes);
  }
  draw();
  return sec;
}

function paceCard(d) {
  const rtl = d.lang === 'ar', usd = d.currency === 'USD', k = usd ? 1 / d.rate : 1, cur = d.currency;
  const dim = daysIn(d.month), isCur = d.month === d.today.slice(0, 7);
  const cum = cumulative(d.days, dim, isCur ? Number(d.today.slice(8)) : null), day = cum.length - 1;
  const total = cum[day] * k, fcEnd = isCur && day > 0 ? forecast(cum[day], day, dim) * k : null, pl = isCur ? paceLine(cum, dim) : null;
  const m = monthLabel(d.month, d.lang), P = v => money(v, cur, d.lang), iso = v => `⁦${P(v)}⁩`;
  if (!(total > 0)) return uiCard({ title: tr('pace') }, empty(tr('e_pace', { m }), tr('e_pace_b')));
  const alt = pl ? tr('pace_alt', { m, a: iso(total), d: day, f: iso(pl.end * k), n: dim }) : tr('pace_alt_closed', { m, a: iso(total) });

  return switchable(tr('pace'), showTable => {
    const sub = pl ? tr('pace_sub', { d: day, n: dim, a: iso(pl.end * k) }) : tr('pace_closed', { a: iso(total) });
    if (showTable) {
      const rows = [];
      for (let i = 1; i <= day; i++) { const v = Number(d.days[i - 1]?.spent_egp) * k; if (v) rows.push([String(i), bidi(P(v)), bidi(P(cum[i] * k))]); }
      if (pl) rows.push([String(dim), h('span', {}, `${tr('fc')}: `, bidi(P(pl.end * k))), '']);
      return { sub, nodes: [h('div', { class: 'tbl-wrap' }, dataTable({ caption: alt, heads: [tr('t_day'), tr('t_that'), tr('t_run')], rows, numericCols: [1, 2] }))] };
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

// "More detail": the last 6 months as a table (nothing is drawn).
export function monthsBody(d) {
  const usd = d.currency === 'USD', P = v => money(v, d.currency, d.lang), name = mm => monthLabel(mm, d.lang);
  const V = monthValues(d.months6, usd, mm => monthRate(mm)?.estimated);
  if (V.every(x => !x.v)) return empty(tr('e_6'), tr('e_pace_b'));
  const notes = [V.some(x => x.est) && tr('m6_est'), ...V.filter(x => x.v === null).map(x => tr('m6_norate', { m: name(x.month) }))].filter(Boolean).map(x => h('p', { class: 'small muted', text: x }));
  return h('div', {}, dataTable({ caption: tr('m6_sub', { c: d.currency }), heads: [tr('t_month'), tr('t_total')], numericCols: [1],
    rows: V.map(x => [name(x.month) + (x.est ? ' *' : ''), x.v === null ? '—' : bidi(P(x.v))]) }), ...notes);
}

export function paceChart(data) {
  return data.currency === 'USD' && !(data.rate > 0) ? null : paceCard(data);
}
