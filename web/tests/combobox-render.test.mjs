// 187: a combobox with few options (no search box) and the month picker must build without throwing.
// Before the fix, search/clear were `false` and `false?.addEventListener(...)` threw, so Overview and Transactions failed.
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

const { combobox } = await import('../combobox.js');
const { monthPicker } = await import('../ui.js');

test('combobox without a search box builds', () => {
  const cb = combobox({ label: 'Show', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' });
  assert.equal(cb.value, 'a');
});

test('month picker builds (its combobox never searches)', () => {
  assert.ok(monthPicker(['2026-10', '2026-11'], '2026-11', () => {}));
});
