// 237: the total label tells when the sum covers only the latest charges. Made-up numbers.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {} };
await import('../api.js'); // before the DOM stub, or the Supabase refresh timer keeps node alive
const el = () => ({ attrs: {}, kids: [], style: { setProperty() {} }, dataset: {}, setAttribute() {}, append() {}, addEventListener() {} });
globalThis.document = { documentElement: el(), createElement: el, createElementNS: el, getElementById: () => null };
globalThis.window = globalThis;
globalThis.addEventListener = () => {}; globalThis.dispatchEvent = () => true;

const { totalLabel } = await import('../dialogs/subscription-charges.js');
const { setLang } = await import('../i18n.js');

test('total label: "Total paid" when every charge is listed', () => {
  assert.equal(totalLabel(24, 24), 'Total paid');
  assert.equal(totalLabel(3, 2), 'Total paid');
});

test('total label: "Total of the latest n" when older charges are cut off', () => {
  assert.equal(totalLabel(30, 22), 'Total of the latest 22');
});

test('total label in Arabic', () => {
  setLang('ar');
  assert.equal(totalLabel(24, 24), 'إجمالي المدفوع');
  assert.equal(totalLabel(30, 22), 'إجمالي آخر 22');
  setLang('en');
});

const { totalsByCurrency } = await import('../dialogs/subscription-charges.js');
test('totalsByCurrency: one currency, two currencies, EGP first', () => {
  assert.deepEqual(totalsByCurrency([{ currency: 'EGP', amount: '10' }, { currency: 'EGP', amount: 5 }]), [['EGP', 15]]);
  assert.deepEqual(totalsByCurrency([{ currency: 'USD', amount: 2 }, { currency: 'EGP', amount: 10 }, { currency: 'AED', amount: 1 }, { currency: 'USD', amount: 3 }]),
    [['EGP', 10], ['AED', 1], ['USD', 5]]);
  assert.deepEqual(totalsByCurrency([]), []);
  assert.deepEqual(totalsByCurrency([{ kind: 'charge', currency: 'EGP', amount: 7 }, { kind: 'declined', currency: 'EGP', amount: 99 }]), [['EGP', 7]]);
});
