import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { documentElement: {} }; globalThis.addEventListener = () => {}; // combobox.js pulls in i18n
const { listMerchants, droppedLinks } = await import('../screens/merchants-calc.js');

const R = [
  { id: 'AAA 1', display_name: 'Zed Cafe', tx_count: 2, spent_egp: 50, last_seen: '2026-11-01' },
  { id: 'BBB 2', display_name: null, tx_count: 9, spent_egp: 10, last_seen: '2026-11-20' },
  { id: 'EMPTY', display_name: null, tx_count: 0, spent_egp: 0, last_seen: null },
  { id: 'CCC 3', display_name: 'Alpha', tx_count: 1, spent_egp: 99, last_seen: '2026-10-05' },
];
const ids = o => listMerchants(R, o).map(m => m.id);
test('sorts; empty merchants stay last', () => {
  assert.deepEqual(ids({ sort: 'spend' }), ['CCC 3', 'AAA 1', 'BBB 2', 'EMPTY']);
  assert.deepEqual(ids({ sort: 'count' }), ['BBB 2', 'AAA 1', 'CCC 3', 'EMPTY']);
  assert.deepEqual(ids({ sort: 'seen' }), ['BBB 2', 'AAA 1', 'CCC 3', 'EMPTY']);
  assert.deepEqual(ids({ sort: 'name' }), ['CCC 3', 'BBB 2', 'AAA 1', 'EMPTY']);
});
test('search matches name or bank name', () => {
  assert.deepEqual(ids({ q: 'zed' }), ['AAA 1']);
  assert.deepEqual(ids({ q: 'aaa' }), ['AAA 1']);
  assert.deepEqual(ids({ q: 'nope' }), []);
});

test('droppedLinks: kept link wins, else one per group survives', () => {
  const L = (merchant_id, amount, currency = 'EGP') => ({ merchant_id, amount, currency });
  assert.equal(droppedLinks([L('K', '10.00'), L('A', 10), L('B', 10)], 'K', ['A', 'B']), 2);
  assert.equal(droppedLinks([L('A', 10), L('B', 10), L('B', 5)], 'K', ['A', 'B']), 1);
  assert.equal(droppedLinks([L('A', 10), L('B', 10, 'USD'), L('Z', 10)], 'K', ['A', 'B']), 0);
});

test('Arabic search folds alef forms and diacritics; matches by bank name too', () => {
  const A = [{ id: 'ARB 1', display_name: 'متجر ألف', tx_count: 1, spent_egp: 5, last_seen: '2026-11-01' }, { id: 'ARB 2', display_name: 'متجر باء', tx_count: 1, spent_egp: 4, last_seen: '2026-11-01' }];
  assert.deepEqual(listMerchants(A, { q: 'متجر الف' }).map(m => m.id), ['ARB 1']);
  assert.deepEqual(listMerchants(A, { q: 'متجر إلف' }).map(m => m.id), ['ARB 1']);
  assert.deepEqual(listMerchants(A, { q: 'arb 2' }).map(m => m.id), ['ARB 2']);
});
test('ties on spend, count and last_seen fall back to name A-Z; the order is stable', () => {
  const T = ['Cc', 'Aa', 'Bb'].map(n => ({ id: n.toUpperCase(), display_name: n, tx_count: 2, spent_egp: 10, last_seen: '2026-11-01' }));
  for (const sort of ['spend', 'count', 'seen', 'name']) {
    assert.deepEqual(listMerchants(T, { sort }).map(m => m.display_name), ['Aa', 'Bb', 'Cc'], sort);
    assert.deepEqual(listMerchants([...T].reverse(), { sort }).map(m => m.display_name), ['Aa', 'Bb', 'Cc'], sort);
  }
});
