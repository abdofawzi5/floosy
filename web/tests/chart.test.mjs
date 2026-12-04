// 311: barChart renders 3 points and the all-zero empty state (made-up data). Tiny DOM stub, as in shared-components.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {} };
await import('../api.js');

class El {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.kids = []; this.style = { setProperty() {} }; this.dataset = {}; this.ls = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  append(...k) { this.kids.push(...k); }
  prepend(...k) { this.kids.unshift(...k); }
  replaceChildren(...k) { this.kids = k; }
  addEventListener(t, f) { (this.ls[t] ??= []).push(f); }
  get classList() { const el = this; return { add(c) { el.attrs.class = `${el.attrs.class ?? ''} ${c}`; }, remove() {}, contains: c => (el.attrs.class ?? '').split(' ').includes(c), toggle() {} }; }
  set textContent(v) { this.kids = [String(v)]; }
  get textContent() { return this.kids.map(k => k.textContent ?? k).join(''); }
  get clientWidth() { return 400; }
  *walk() { for (const k of this.kids) if (k instanceof El) { yield k; yield* k.walk(); } }
  click() { (this.ls.click ?? []).forEach(f => f({ target: this })); }
}
globalThis.document = { documentElement: new El('html'), createElement: t => new El(t), createElementNS: (_, t) => new El(t) };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.ResizeObserver = class { observe() {} };
const { barChart } = await import('../chart.js');
const all = el => [el, ...el.walk()];

const labels = { table: 'View as table', chart: 'View as chart', help: 'Hover to read', period: 'Day', spent: 'Spent', count: 'Transactions' };
const base = { title: 'Spending per day', format: v => `EGP ${v}`, ariaLabel: 'Spending', labels, emptyTitle: 'Nothing', emptyBody: 'Try a wider range' };
const pt = (i, value) => ({ key: `d${i}`, value, label: `Day ${i}`, tick: String(i), count: 1 });

test('barChart draws one bar per positive point and a table twin', () => {
  const card = barChart({ ...base, points: [pt(1, 100), pt(2, 0), pt(3, 250)] });
  const nodes = all(card);
  assert.equal(nodes.filter(e => e.attrs.class === 'bar').length, 2);
  assert.ok(nodes.some(e => e.attrs.role === 'img' && e.attrs['aria-label'] === 'Spending'));
  const btn = nodes.find(e => e.tagName === 'button');
  assert.equal(btn.textContent, 'View as table');
  btn.click();
  const after = all(card);
  assert.equal(btn.textContent, 'View as chart');
  assert.equal(after.filter(e => e.tagName === 'tr').length, 4); // head + 3 rows, the zero day included
});

test('barChart with all-zero points shows the empty state', () => {
  const card = barChart({ ...base, points: [pt(1, 0), pt(2, 0)] });
  const nodes = all(card);
  assert.ok(nodes.some(e => e.attrs.class === 'chart-empty'));
  assert.ok(!nodes.some(e => e.tagName === 'button'));
});
