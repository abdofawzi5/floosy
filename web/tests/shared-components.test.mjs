// 214: shared components (made-up data). Tiny DOM stub, as in combobox-render.test.mjs.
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
  get classList() { const el = this; return { add(c) { el.attrs.class = `${el.attrs.class ?? ''} ${c}`; }, remove(c) { el.attrs.class = (el.attrs.class ?? '').split(' ').filter(x => x !== c).join(' '); }, contains: c => (el.attrs.class ?? '').split(' ').includes(c), toggle() {} }; }
  set textContent(v) { this.kids = [String(v)]; }
  get textContent() { return this.kids.map(k => k.textContent ?? k).join(''); }
  *walk() { for (const k of this.kids) if (k instanceof El) { yield k; yield* k.walk(); } }
  querySelector() { const k = this.kids.find(x => x.dataset?.stale); if (k) k.remove = () => { this.kids = this.kids.filter(x => x !== k); }; return k ?? null; }
  click() { (this.ls.click ?? []).forEach(f => f({ target: this })); }
}
const toastEl = new El('div');
globalThis.document = { documentElement: new El('html'), createElement: t => new El(t), createElementNS: (_, t) => new El(t), getElementById: id => (id === 'toast' ? toastEl : null) };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};

const ui = await import('../ui.js');
const { combobox, filterOptions } = await import('../combobox.js');
const all = el => [el, ...el.walk()];

test('combobox searchMin 0 is searchable even with one option; default hides search for few options', () => {
  const opt = [{ value: 'a', label: 'Food', labelAr: 'طعام', icon: 'food', color: 1 }];
  assert.ok(all(combobox({ label: 'Category', options: opt, searchMin: 0 })).some(e => e.attrs.class === 'cb-q'));
  assert.ok(!all(combobox({ label: 'Show', options: opt })).some(e => e.attrs.class === 'cb-q'));
});

test('combobox search matches English and Arabic names', () => {
  const o = [{ value: 'a', label: 'Groceries', labelAr: 'بقالة' }, { value: 'b', label: 'Fuel', labelAr: 'وقود' }];
  assert.deepEqual(filterOptions(o, 'groc').map(x => x.value), ['a']);
  assert.deepEqual(filterOptions(o, 'وقود').map(x => x.value), ['b']);
});

test('avatar falls back: link logo, merchant logo, icon, letter; rejects svg and http', () => {
  const png = 'data:image/png;base64,AAAA';
  const img = a => all(ui.avatar(a)).find(e => e.tagName === 'img');
  assert.equal(img({ linkLogo: png, merchantLogo: 'data:image/webp;base64,BBBB', name: 'x' }).attrs.src, png);
  assert.equal(img({ linkLogo: 'data:image/svg+xml;base64,AAAA', merchantLogo: 'https://x.test/a.png', name: 'x' }), undefined);
  assert.ok(all(ui.avatar({ icon: 'food', name: 'tunely' })).some(e => e.attrs.class === 'av-ic'));
  assert.equal(all(ui.avatar({ name: ' tunely' })).find(e => e.attrs.class === 'av-l').textContent, 'T');
});

test('avatar: merchant logo when no link logo; broken images fall through each step in order', () => {
  const png = 'data:image/png;base64,AAAA', gif = 'data:image/gif;base64,BBBB';
  const a1 = ui.avatar({ merchantLogo: png, icon: 'food', name: 'x' });
  assert.equal(all(a1).find(e => e.tagName === 'img').attrs.src, png);
  const a2 = ui.avatar({ linkLogo: png, merchantLogo: gif, icon: 'food', name: 'x' });
  const img = () => all(a2).find(e => e.tagName === 'img');
  assert.equal(img().attrs.src, png);
  img().ls.error[0]();
  assert.equal(img().attrs.src, gif);
  img().ls.error[0]();
  assert.equal(img(), undefined); assert.ok(all(a2).some(e => e.attrs.class === 'av-ic'));
  const a3 = ui.avatar({ linkLogo: png, name: 'zed' });
  all(a3).find(e => e.tagName === 'img').ls.error[0]();
  assert.equal(all(a3).find(e => e.attrs.class === 'av-l').textContent, 'Z');
  assert.equal(all(ui.avatar()).find(e => e.attrs.class === 'av-l').textContent, '?');
});

test('notice maps kind to role and icon; stateError stale keeps the old data', () => {
  assert.equal(ui.notice({ kind: 'err', body: 'x' }).attrs.role, 'alert');
  assert.equal(ui.notice({ kind: 'info', body: 'x' }).attrs.role, undefined);
  const box = new El('div'); box.append('old');
  ui.stateError(box, { stale: true }); ui.stateError(box, { stale: true });
  assert.equal(box.kids.length, 2); assert.equal(box.kids[1], 'old');
  ui.stateError(box); assert.equal(box.kids.length, 1);
});

test('chipOf removable has a labelled 44px-class remove button; plain chip has none', () => {
  let n = 0;
  const c = ui.chipOf('', 'x', 'Groceries', { onRemove: () => n++ });
  const btn = c.kids.find(k => k.attrs?.class === 'chip-x');
  assert.match(btn.attrs['aria-label'], /Groceries/); btn.click(); assert.equal(n, 1);
  assert.ok(!ui.chipOf('', null, 'Plain').kids.some(k => k.attrs?.class === 'chip-x'));
});

test('moneyNode isolates the number and keeps the currency outside it', () => {
  const m = ui.moneyNode(-1234.5, 'EGP');
  assert.equal(m.textContent, '−EGP 1,234.50');
  assert.equal(all(m).find(e => e.attrs.class === 'amt').textContent, '1,234.50');
});

test('meter clamps and exposes meter semantics; dataTable aligns numeric columns', () => {
  const m = ui.meter({ value: 150, max: 100, label: 'Used' });
  assert.equal(m.attrs.role, 'meter'); assert.equal(m.attrs['aria-valuemax'], '100');
  const t = ui.dataTable({ caption: 'c', heads: ['Name', 'Amt'], rows: [['a', '1']], numericCols: [1] });
  assert.ok(all(t).filter(e => e.tagName === 'td')[1].attrs.class === 'num');
});

test('toast: action button runs and hides; node stays in the DOM', () => {
  let undone = 0;
  ui.toast('Deleted', { action: { label: 'Undo', onClick: () => undone++ } });
  assert.ok(toastEl.classList.contains('show'));
  all(toastEl).find(e => e.tagName === 'button').click();
  assert.equal(undone, 1); assert.ok(!toastEl.classList.contains('show'));
});

test('segmented shows a count; listRow with onClick is a button named by label', () => {
  const s = ui.segmented([{ value: 'a', label: 'All', count: 5 }], 'a', () => {});
  assert.equal(s.textContent, 'All5');
  const r = ui.listRow({ title: 'Shop', end: '10', onClick: () => {}, label: 'Shop, EGP 10' });
  assert.equal(r.tagName, 'button'); assert.equal(r.attrs['aria-label'], 'Shop, EGP 10');
});

test('ask-one checkDomain trims, lowercases and rejects bad values', async () => {
  const { checkDomain } = await import('../dialogs/ask-one.js');
  assert.equal(checkDomain('  Example.COM ').value, 'example.com');
  assert.equal(checkDomain('').value, '');
  for (const bad of ['https://example.com', 'a b.com', 'example', 'x.com/path', `${'a'.repeat(250)}.com`]) assert.ok(checkDomain(bad).error, bad);
});

test('toast without an action prints no stray "false" or "undefined" text', () => {
  ui.toast('Saved');
  assert.ok(!toastEl.kids.some(k => k === false || k == null), 'only real nodes are inserted');
});

test('kids() drops null, undefined and false but keeps 0 and text', async () => {
  const { kids } = await import('../dom.js');
  assert.deepEqual(kids('a', null, [undefined, false, 0], 'b'), ['a', 0, 'b']);
});

test('kpiCard: plain div without link/chip/hint; link card is one <a> holding label, value, chip and hint', () => {
  const v = new El('span'); v.textContent = 'EGP 5';
  const plain = ui.kpiCard({ label: 'Salary', value: v });
  assert.equal(plain.tagName, 'div'); assert.equal(plain.textContent, 'SalaryEGP 5');
  assert.ok(!all(plain).some(e => e.attrs.class === 'kpi-h'));
  const chip = ui.chipOf('up', null, '12% more');
  const link = ui.kpiCard({ label: 'Subs', value: v, chip, hint: 'None', href: '#subscriptions' });
  assert.equal(link.tagName, 'a'); assert.equal(link.attrs.href, '#subscriptions');
  assert.equal(link.textContent, 'SubsEGP 512% moreNone');
});

test('dateRange: presets from a fixed Cairo today are inclusive; preset click and valid edit call onChange; bad range does not', () => {
  const p = ui.rangePresets('2026-11-15', { month: 'M', last: 'L', three: 'T', year: 'Y' });
  assert.deepEqual(p.map(x => x.range()), [{ from: '2026-11-01', to: '2026-11-15' }, { from: '2026-10-01', to: '2026-10-31' }, { from: '2026-09-01', to: '2026-11-15' }, { from: '2026-01-01', to: '2026-11-15' }]);
  assert.deepEqual(ui.rangePresets('2026-01-10', {})[1].range(), { from: '2025-12-01', to: '2025-12-31' });
  const calls = [], labels = { from: 'From', to: 'To', incl: 'inc', missingFrom: 'no from', missingTo: 'no to', reversed: 'rev', presets: 'P', showing: 'last valid' };
  const el = ui.dateRange({ from: '2026-11-01', to: '2026-11-15', presets: p, labels, onChange: r => calls.push(r) });
  assert.equal(calls.length, 0);
  const [inFrom, inTo] = all(el).filter(e => e.tagName === 'input');
  assert.equal(inFrom.attrs.dir, 'ltr');
  assert.ok(all(el).some(e => e.tagName === 'label' && e.attrs.for === inFrom.attrs.id));
  all(el).find(e => e.tagName === 'button' && e.textContent === 'L').click();
  assert.deepEqual(calls, [{ from: '2026-10-01', to: '2026-10-31' }]);
  inFrom.attrs.value = '2026-12-01'; inFrom.value = '2026-12-01'; inTo.value = '2026-10-31';
  inFrom.ls.change[0]();
  assert.equal(calls.length, 1); assert.equal(inFrom.attrs['aria-invalid'], 'true');
  assert.ok(el.textContent.includes('rev') && el.textContent.includes('last valid'));
  inFrom.value = ''; inFrom.ls.change[0]();
  assert.equal(calls.length, 1); assert.ok(el.textContent.includes('no from'));
});

test('txRow: an xfer_out row follows is_spend (032), not its kind', async () => {
  const { txRow } = await import('../tx-row.js');
  const x = { kind: 'xfer_out', occurred_at: '2026-11-03T10:00:00Z', amount: 50, amount_egp: 50, currency: 'EGP', category_id: 'zz-none', description: 'Made-up transfer' };
  const amt = row => all(row).find(e => e.classList.contains('tx-a'));
  const spent = txRow({ ...x, is_spend: true }, {});
  assert.ok(spent.textContent.includes('Uncategorised') && !spent.textContent.includes('Transfer out'), spent.textContent);
  assert.ok(!amt(spent).classList.contains('dim'), 'spend styling, not dimmed');
  const moved = txRow({ ...x, is_spend: false }, {});
  assert.ok(moved.textContent.includes('Transfer out') && moved.textContent.includes('Not an expense'), moved.textContent);
  assert.ok(amt(moved).classList.contains('dim'), 'transfer styling, dimmed');
  assert.ok(txRow(x, {}).textContent.includes('Transfer out'), 'no is_spend: falls back to the kind list');
});

test('txRow: `spent` swaps the spent amount and currency; without it the EGP amount shows as before', async () => {
  const { txRow } = await import('../tx-row.js');
  const x = { kind: 'charge', occurred_at: '2026-11-03T10:00:00Z', amount: 100, amount_egp: 100, spend_amount: 2, currency: 'EGP', description: 'Made-up shop' };
  assert.ok(txRow(x, {}).textContent.includes('EGP 100.00'));
  const usd = txRow(x, { spent: { amount: 2, currency: 'USD' } }).textContent;
  assert.ok(usd.includes('USD 2.00') && !usd.includes('EGP 100.00'), usd);
});
