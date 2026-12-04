// 304: rankList renders top 5 + Other, and the empty state.
import test from 'node:test';
import assert from 'node:assert/strict';

// api.js first, before any DOM stub: in a "browser" the Supabase client starts a refresh timer that keeps node alive.
globalThis.localStorage = { getItem: () => null, setItem() {} };
await import('../api.js');

// Just enough DOM for h(), ico() and combobox().
class El {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.kids = []; this.style = { setProperty() {} }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  append(...k) { this.kids.push(...k); }
  replaceChildren(...k) { this.kids = k; }
  addEventListener() {}
  get classList() { return { add() {}, remove() {}, toggle() {} }; }
  set textContent(v) { this.kids = [String(v)]; }
}
globalThis.document = { documentElement: new El('html'), createElement: t => new El(t), createElementNS: (_, t) => new El(t) };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};

const { rankList, topWithOther } = await import('../rank-list.js');
const text = n => (typeof n === 'string' ? n : (n.kids ?? []).map(text).join(' '));
const find = (n, f, out = []) => { if (n && typeof n === 'object') { if (f(n)) out.push(n); (n.kids ?? []).forEach(k => find(k, f, out)); } return out; };

const mk = i => ({ id: `c${i}`, label: `Cat${i}`, tile: 't', colour: 'red', value: 10 - i, amount: `a${i}`, caption: 'cap', ariaLabel: `Cat${i}` });
const other = rest => ({ id: 'other', label: 'Other', tile: 't', colour: 'grey', value: rest.reduce((a, r) => a + r.value, 0), amount: 'sum', caption: rest.map(r => r.label).join(', '), ariaLabel: 'Other' });

test('7 rows give top 5 plus Other listing the rest, Other not a button', () => {
  const rows = topWithOther(Array.from({ length: 7 }, (_, i) => mk(i)), 5, other);
  assert.equal(rows.length, 6);
  assert.equal(rows[5].value, 9);
  assert.equal(rows[5].caption, 'Cat5, Cat6');
  const ul = rankList({ rows, onDrill() {}, empty: { title: 'E', body: 'B' } });
  assert.equal(ul.kids.length, 6);
  assert.equal(find(ul, n => n.tagName === 'button').length, 5);
  assert.equal(find(ul, n => n.attrs.role === 'group').length, 1);
});

test('0 rows give the empty state', () => {
  const el = rankList({ rows: [], empty: { title: 'Nothing', body: 'Later' } });
  assert.match(text(el), /Nothing/);
  assert.match(text(el), /Later/);
});

test('note shows under the list; without note the list is returned bare', () => {
  const rows = [mk(0)];
  assert.match(text(rankList({ rows, onDrill() {}, empty: { title: 'E', body: 'B' }, note: 'Overlap text' })), /Overlap text/);
  assert.equal(rankList({ rows, onDrill() {}, empty: { title: 'E', body: 'B' } }).tagName, 'ul');
});

test('empty state shows the action link only when given', () => {
  const el = rankList({ rows: [], empty: { title: 'N', body: 'L', action: { label: 'Manage', href: '#settings?tab=tags' } }, note: 'x' });
  const a = find(el, n => n.tagName === 'a');
  assert.equal(a.length, 1);
  assert.equal(a[0].attrs.href, '#settings?tab=tags');
  assert.doesNotMatch(text(el), /x$/);
  assert.equal(find(rankList({ rows: [], empty: { title: 'N', body: 'L' } }), n => n.tagName === 'a').length, 0);
});
