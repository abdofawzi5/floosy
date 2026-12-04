// 323: amountSuggestions(). Made-up links and charges only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { amountSuggestions } from '../screens/sub-amount-suggest-calc.js';

const L = (id, name, amount, over = {}) => ({ id, name, merchant_id: 'SHARED BILL', currency: 'EGP', amount, ...over });
const T = (id, amount, over = {}) => ({ id, merchant_id: 'SHARED BILL', occurred_at: '2026-10-05T10:00:00Z', currency: 'EGP', amount, kind: 'charge',
  subscription_link_id: null, subscription_link_source: 'auto', ...over });
const two = [L('l1', 'App One', 42.99), L('l2', 'App Two', 99)];

test('unique match: one suggestion with all ids, count, first and last', () => {
  const r = amountSuggestions(two, [T('t1', 42.99, { occurred_at: '2026-11-05T10:00:00Z' }), T('t2', 42.99, { occurred_at: '2026-09-05T10:00:00Z' }), T('t3', 99)]);
  assert.equal(r.length, 2);
  assert.equal(r[0].link.id, 'l1');
  assert.deepEqual(r[0].txIds, ['t1', 't2']);
  assert.equal(r[0].count, 2);
  assert.equal(r[0].first, '2026-09-05T10:00:00Z');
  assert.equal(r[0].last, '2026-11-05T10:00:00Z');
  assert.equal(r[1].link.id, 'l2');
});

test('two links with the same price: no suggestion', () => {
  assert.deepEqual(amountSuggestions([L('l1', 'A', 50), L('l2', 'B', 50)], [T('t1', 50)]), []);
});

test('no matching price: none', () => assert.deepEqual(amountSuggestions(two, [T('t1', 10)]), []));
test('single-link merchant: none (rule R1 handles it)', () => assert.deepEqual(amountSuggestions([L('l1', 'A', 42.99)], [T('t1', 42.99)]), []));
test('currency differs: none', () => assert.deepEqual(amountSuggestions(two, [T('t1', 42.99, { currency: 'USD' })]), []));
test('string amount matches number amount, both ways', () => {
  assert.equal(amountSuggestions(two, [T('t1', '42.99')]).length, 1);
  assert.equal(amountSuggestions([L('l1', 'A', '42.99'), L('l2', 'B', 99)], [T('t1', 42.99)]).length, 1);
});
test('manual and claude sourced rows are ignored', () => {
  for (const s of ['manual', 'claude', null]) assert.deepEqual(amountSuggestions(two, [T('t1', 42.99, { subscription_link_source: s })]), [], String(s));
});
test('already linked row is ignored', () => assert.deepEqual(amountSuggestions(two, [T('t1', 42.99, { subscription_link_id: 'l2' })]), []));
test('only charge, refund and declined count', () => {
  for (const kind of ['charge', 'refund', 'declined']) assert.equal(amountSuggestions(two, [T('t1', 42.99, { kind })]).length, 1, kind);
  for (const kind of ['atm', 'xfer_out', 'salary', 'card_payment', 'fee']) assert.deepEqual(amountSuggestions(two, [T('t1', 42.99, { kind })]), [], kind);
});
test('null link amount or currency is ignored', () => {
  assert.deepEqual(amountSuggestions([L('l1', 'A', null), L('l2', 'B', 99)], [T('t1', 42.99), T('t2', 0)]), []);
  assert.deepEqual(amountSuggestions([L('l1', 'A', 5, { currency: null }), L('l2', 'B', 99)], [T('t1', 5)]), []);
});
test('other merchant is not matched; empty input gives none', () => {
  assert.deepEqual(amountSuggestions(two, [T('t1', 42.99, { merchant_id: 'OTHER' })]), []);
  assert.deepEqual(amountSuggestions([], []), []);
});
test('sorted by link name then id', () => {
  const links = [L('l9', 'Zed', 1), L('l8', 'Zed', 2), L('l7', 'Abc', 3)];
  const r = amountSuggestions(links, [T('a', 1), T('b', 2), T('c', 3)]);
  assert.deepEqual(r.map(s => s.link.id), ['l7', 'l8', 'l9']);
});
