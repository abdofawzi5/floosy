// 225: Review category suggestions (made-up ids).
import test from 'node:test';
import assert from 'node:assert/strict';
import { keyOf, suggest } from '../screens/review-suggest-calc.js';

const cats = [{ id: 'groceries' }, { id: 'subs' }, { id: 'transport' }, { id: 'car' }, { id: 'old', disabled: true }, { id: 'uncategorised' }];
const m = (id, category_id) => ({ id, category_id });

test('keyOf', () => {
  assert.equal(keyOf('FRESHMART 0231'), 'FRESHMART');
  assert.equal(keyOf('PAYPAL *STREAMLY'), 'STREAMLY');
  assert.equal(keyOf('MARKET 24'), '');
  assert.equal(keyOf('www.streamly.com'), 'STREAMLY');
  assert.equal(keyOf('متجر النور 12'), 'متجر');
});

test('branches of one merchant: first by name is "like"', () => {
  const r = suggest(['FRESHMART 0231'], [m('FRESHMART 0877', 'groceries'), m('FRESHMART 0112', 'groceries')], cats);
  assert.deepEqual(r.get('FRESHMART 0231'), { category_id: 'groceries', likeId: 'FRESHMART 0112' });
});

test('processor prefix', () => {
  assert.deepEqual(suggest(['PAYPAL *STREAMLY'], [m('STREAMLY.COM', 'subs')], cats).get('PAYPAL *STREAMLY'), { category_id: 'subs', likeId: 'STREAMLY.COM' });
});

test('disagreement, generic word, disabled or uncategorised: none', () => {
  assert.equal(suggest(['QUICKFUEL 12'], [m('QUICKFUEL 3', 'transport'), m('QUICKFUEL 9', 'car')], cats).size, 0);
  assert.equal(suggest(['MARKET 24'], [m('MARKET 5', 'groceries')], cats).size, 0);
  assert.equal(suggest(['OLDSHOP 1'], [m('OLDSHOP 2', 'old')], cats).size, 0);
  assert.equal(suggest(['NEWCO 1'], [m('NEWCO 2', 'uncategorised')], cats).size, 0);
});

test('80% rule: 4 of 5 agree suggests, 3 of 4 does not', () => {
  const five = ['a', 'b', 'c', 'd'].map(x => m(`ZEDMART ${x}`, 'groceries')).concat(m('ZEDMART e', 'car'));
  assert.equal(suggest(['ZEDMART 1'], five, cats).get('ZEDMART 1').category_id, 'groceries');
  assert.equal(suggest(['ZEDMART 1'], five.slice(1), cats).size, 0);
});

test('Arabic letters and empty inputs', () => {
  assert.equal(suggest(['متجر النور 7'], [m('متجر النور 3', 'groceries')], cats).get('متجر النور 7').category_id, 'groceries');
  assert.equal(suggest([], [m('A B', 'groceries')], cats).size, 0);
  assert.equal(suggest(['FRESHMART 1'], [], cats).size, 0);
});

test('PROPOSAL examples, exact (4 merchants)', () => {
  const known = [m('FRESHMART 0112', 'groceries'), m('FRESHMART 0877', 'groceries'), m('STREAMLY.COM', 'subs'), m('QUICKFUEL 3', 'transport'), m('QUICKFUEL 9', 'car'), m('MARKET 5', 'groceries')];
  const r = suggest(['FRESHMART 0231', 'PAYPAL *STREAMLY', 'QUICKFUEL 12', 'MARKET 24'], known, cats);
  assert.deepEqual([...r], [['FRESHMART 0231', { category_id: 'groceries', likeId: 'FRESHMART 0112' }], ['PAYPAL *STREAMLY', { category_id: 'subs', likeId: 'STREAMLY.COM' }]]);
});
test('other processor prefixes and Arabic ids with a prefix', () => {
  assert.equal(keyOf('SQ *BEANHOUSE'), 'BEANHOUSE');
  assert.equal(keyOf('SP * Beanhouse 2'), 'BEANHOUSE');
  assert.equal(keyOf('GOOGLE *CLOUDCO'), 'CLOUDCO');
  assert.equal(keyOf('PAYPAL *متجر النور'), 'متجر');
  assert.equal(keyOf(''), '');
  assert.equal(keyOf('12 34 !!'), '');
  assert.equal(suggest(['PAYPAL *متجر النور'], [m('متجر النور 3', 'groceries')], cats).get('PAYPAL *متجر النور').likeId, 'متجر النور 3');
});
test('a disabled category among known merchants is ignored, the rest still count', () => {
  const r = suggest(['NEWCO 1'], [m('NEWCO 2', 'old'), m('NEWCO 3', 'groceries')], cats);
  assert.deepEqual(r.get('NEWCO 1'), { category_id: 'groceries', likeId: 'NEWCO 3' });
});
test('a category id missing from the list counts as unknown', () => assert.equal(suggest(['NEWCO 1'], [m('NEWCO 2', 'ghost')], cats).size, 0));
