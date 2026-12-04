// Shared chart-card pieces: SVG helpers, fit, grid, switchable (chart <-> table card) and barChart. No screen text, no data fetching.
import { h, ico, kids } from './dom.js';
import { bidi, card as uiCard, dataTable } from './ui.js';
import { niceMax } from './screens/chart-trend-calc.js';

const SVG = 'http://www.w3.org/2000/svg';
export const s = (tag, attrs = {}, text) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
};
export const f1 = v => v.toFixed(1);
export const tick = v => (v >= 10000 ? `${v / 1000}K` : v.toLocaleString('en-US', { maximumFractionDigits: 2 }));
export const H = 220, ML = 46, MR = 22;

// Calls draw(width) -> svg now and on every width change; the plot div gets the new svg.
export function fit(plot, draw) {
  let w = 0;
  const go = () => { const nw = Math.floor(plot.clientWidth); if (nw >= 120 && nw !== w) { w = nw; plot.replaceChildren(draw(w)); } };
  new ResizeObserver(go).observe(plot); go();
}

// Horizontal gridlines with value labels on the inline-start side.
export function grid(g, sc, y, w, rtl) {
  const L = rtl ? MR : ML, R = rtl ? w - ML : w - MR;
  for (let v = 0; v <= sc.max + 1e-9; v += sc.step) {
    g.append(s('line', { class: v === 0 ? 'bl' : 'gl', x1: L, x2: R, y1: f1(y(v)), y2: f1(y(v)) }),
      s('text', { class: 'ax', x: rtl ? w - ML + 8 : ML - 8, y: f1(y(v) + 4), 'text-anchor': rtl ? 'start' : 'end' }, tick(v)));
  }
  return { L, R };
}

export const empty = (title, body) => h('div', { class: 'chart-empty' }, ico('over'), h('div', {}, h('p', {}, h('strong', { text: title })), body && h('p', { class: 'small muted', text: body })));

// A card whose body switches between chart and table. build(showTable) -> { sub, nodes }. labels: { table, chart } button texts.
export function switchable(title, build, labels) {
  let tbl = false;
  const body = h('div'), btn = h('button', { class: 'btn btn-ghost', type: 'button', on: { click: () => { tbl = !tbl; draw(); } } });
  const sec = uiCard({ title, action: btn }, body);
  sec.classList.add('chart');
  function draw() {
    const { sub, nodes } = build(tbl);
    btn.textContent = tbl ? labels.chart : labels.table;
    body.replaceChildren(...kids(sub && h('p', { class: 'small muted', text: sub }), ...nodes));
  }
  draw();
  return sec;
}

// Bar chart card. points: [{ key, value, label (readout and table), tick (x label), tickSub?, count? }]. Time runs left to right, also in Arabic.
// labels: { table, chart, help, period, spent, count? }. format(value) -> money text. Values <= 0 draw no bar (the table still shows them).
let seq = 0;
export function barChart({ title, sub, points, format, ariaLabel, labels, emptyTitle, emptyBody }) {
  if (!points.some(p => p.value > 0)) return uiCard({ title }, empty(emptyTitle, emptyBody));
  const id = `bar-ro-${++seq}`, n = points.length, sc = niceMax(points.map(p => p.value)), iso = v => `⁦${format(v)}⁩`;
  const hasCount = points.some(p => p.count != null);

  return switchable(title, showTable => {
    if (showTable) {
      const rows = points.map(p => [p.label, bidi(format(p.value)), ...(hasCount ? [String(p.count ?? '')] : [])]);
      const heads = [labels.period, labels.spent, ...(hasCount ? [labels.count] : [])];
      return { sub, nodes: [h('div', { class: 'tbl-wrap' }, dataTable({ caption: ariaLabel, heads, rows, numericCols: hasCount ? [1, 2] : [1] }))] };
    }
    const ro = h('p', { class: 'readout small muted', id, 'aria-live': 'polite', text: labels.help });
    const plot = h('div', { class: 'plot', tabindex: 0, role: 'img', 'aria-label': ariaLabel, 'aria-describedby': id });
    let sel = null, geo = null;

    function draw(w) {
      const mt = 14, mb = points.some(p => p.tickSub) ? 40 : 28, pw = w - ML - MR, ph = H - mt - mb, slot = pw / n, bw = Math.min(24, slot * 0.7);
      const x = i => ML + slot * (i + 0.5), y = v => mt + ph * (1 - v / sc.max);
      geo = { slot };
      const svg = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
      grid(svg, sc, y, w, false);
      const every = Math.max(1, Math.ceil(46 / slot));
      points.forEach((p, i) => {
        if (p.value > 0) {
          const x0 = x(i) - bw / 2, top = y(p.value), r = Math.min(4, bw / 2, y(0) - top), b = f1(y(0));
          svg.append(s('path', { class: 'bar', style: 'fill:var(--color-primary)', 'data-i': i,
            d: `M${f1(x0)},${b}V${f1(top + r)}Q${f1(x0)},${f1(top)} ${f1(x0 + r)},${f1(top)}H${f1(x0 + bw - r)}Q${f1(x0 + bw)},${f1(top)} ${f1(x0 + bw)},${f1(top + r)}V${b}Z` }));
        }
        if (i % every === 0) {
          svg.append(s('text', { class: 'ax', x: f1(x(i)), y: H - mb + 16, 'text-anchor': 'middle' }, p.tick));
          if (p.tickSub) svg.append(s('text', { class: 'ax', x: f1(x(i)), y: H - mb + 32, 'text-anchor': 'middle' }, p.tickSub));
        }
      });
      queueMicrotask(() => { if (sel !== null && plot.firstChild === svg) mark(); });
      return svg;
    }
    function mark() { for (const b of plot.querySelectorAll('.bar')) b.style.opacity = Number(b.getAttribute('data-i')) === sel ? '1' : '.55'; }
    function at(i) {
      sel = Math.max(0, Math.min(n - 1, i)); mark();
      ro.textContent = `${points[sel].label} · ${iso(points[sel].value)}`;
    }
    fit(plot, draw);
    plot.addEventListener('pointermove', ev => { const r = plot.getBoundingClientRect(); at(Math.floor((ev.clientX - r.left - ML) / geo.slot)); });
    plot.addEventListener('focus', () => at(sel ?? 0));
    plot.addEventListener('keydown', ev => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      if (step === undefined && ev.key !== 'Home' && ev.key !== 'End') return;
      ev.preventDefault(); at(ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 : (sel ?? 0) + step);
    });
    return { sub, nodes: [plot, ro] };
  }, labels);
}
