import test from 'node:test';
import assert from 'node:assert/strict';
import { missing, badgeCount } from '../screens/review-missing-calc.js';

const sub = (m, amount) => ({ id: `${m}-${amount}`, merchant_id: m, currency: 'EGP', amount, status: 'Active', last_charge: '2026-11-12' });
const tx = (linkId, m, amount) => ({ id: `t${linkId}`, merchant_id: m, currency: 'EGP', amount, kind: 'charge', occurred_at: '2026-11-12T12:00:00Z', subscription_link_id: linkId });
const link = (id, m, amount, extra = {}) => ({ id, merchant_id: m, currency: 'EGP', amount, name: `L${id}`, app_domain: 'a.com', cycle: 'Monthly', ...extra });

test('groups in order, empty groups left out, D not in badge', () => {
  const g = missing({
    review: [{ id: 'X' }],
    subs: [sub('M1', 10), sub('M2', 20), sub('M3', 30)],
    links: [link(1, 'M1', 10, { app_domain: null }), link(2, 'M2', 25), link(3, 'Z', 5, { cycle: null })],
    ratePending: [{ occurred_at: '2026-10-03' }, { occurred_at: '2026-10-20' }],
    linked: [tx(1, 'M1', 10), tx(2, 'M2', 20)],
  });
  assert.deepEqual(g.map(x => x.case), ['A', 'B', 'D', 'E', 'F', 'G']);
  assert.equal(g.find(x => x.case === 'B').items.length, 1); // link 1 once
  assert.equal(g.find(x => x.case === 'G').items[0].count, 2);
  assert.equal(badgeCount(g), 1 + 1 + 1 + 1 + 1);
});

test('nothing missing gives empty list', () => {
  assert.deepEqual(missing({ subs: [sub('M1', 10)], links: [link(1, 'M1', 10)], linked: [tx(1, 'M1', 10)] }), []);
  assert.deepEqual(missing({}), []);
});

const only = (g, c) => g.find(x => x.case === c)?.items;
const caseOf = input => missing(input).map(x => x.case);

test('each case alone: A review, B link w/o website, D unlinked charge, E price differs, F no cycle, G rate pending', () => {
  assert.deepEqual(caseOf({ review: [{ id: 'X' }] }), ['A']);
  assert.deepEqual(caseOf({ links: [link(1, 'M1', 10, { app_domain: null })] }), ['B']);
  assert.deepEqual(caseOf({ subs: [sub('M1', 10)] }), ['D']); // charge with no link
  assert.deepEqual(caseOf({ subs: [sub('M1', 10)], links: [link(1, 'M1', 12)], linked: [tx(1, 'M1', 10)] }), ['E']); // same merchant, price differs
  assert.deepEqual(caseOf({ links: [link(1, 'Z', 5, { cycle: null })] }), ['F']);
  assert.deepEqual(caseOf({ ratePending: [{ occurred_at: '2026-10-03' }, { occurred_at: '2026-11-01' }] }), ['G']);
  assert.deepEqual(only(missing({ ratePending: [{ occurred_at: '2026-11-09' }, { occurred_at: '2026-10-03' }, { occurred_at: '2026-10-04' }] }), 'G'),
    [{ month: '2026-10', count: 2 }, { month: '2026-11', count: 1 }]);
});

test('B and F never list the same link twice, and B never lists a link that has a website', () => {
  const g = missing({ links: [link(1, 'Z', 5, { app_domain: null, cycle: null })] });
  assert.equal(only(g, 'B').length, 1);
  assert.equal(only(g, 'F').length, 1); // F needs a cycle, B needs a website: different fixes, one link each
  assert.equal(missing({ links: [link(1, 'Z', 5, { app_domain: 'a.com', cycle: null })] }).some(x => x.case === 'B'), false);
});

test('shared (App Store) merchant: several links, each its own item, none listed twice', () => {
  const g = missing({ subs: [sub('APPSTORE', 5)], links: [link(1, 'APPSTORE', 5, { app_domain: null }), link(2, 'APPSTORE', 9, { app_domain: null }), link(3, 'APPSTORE', 3, { app_domain: 'b.com' })], linked: [tx(1, 'APPSTORE', 5)] });
  assert.deepEqual(only(g, 'B').map(i => i.link.id), [1, 2]);
  assert.equal(only(g, 'D'), undefined); // the charge matches link 1
  assert.equal(new Set(g.flatMap(x => x.items).filter(i => i.link).map(i => `${i.link.id}`)).size >= 2, true);
});

test('badgeCount skips D and counts items', () => {
  assert.equal(badgeCount([{ case: 'D', items: [1, 2] }, { case: 'A', items: [1, 2, 3] }]), 3);
  assert.equal(badgeCount([]), 0);
});

test('G groups by Cairo month, not UTC', () => {
  // 2026-10-31T22:30Z is 00:30 on 1 Nov in Cairo (UTC+2)
  const g = missing({ ratePending: [{ occurred_at: '2026-10-31T22:30:00Z' }] });
  assert.equal(g[0].items[0].month, '2026-11');
});

test('D skips an old-price row whose last charge is linked to a link a newer row owns', () => {
  const old = { ...sub('M1', 9.99), last_charge: '2026-10-12' }, cur = sub('M1', 12.99);
  const tOld = { ...tx(1, 'M1', 9.99), id: 'to', occurred_at: '2026-10-12T12:00:00Z' }, tCur = { ...tx(1, 'M1', 12.99), id: 'tc' };
  const g = missing({ subs: [old, cur], links: [link(1, 'M1', 12.99)], linked: [tOld, tCur] });
  assert.equal(only(g, 'D'), undefined);
  // same row with an unlinked last charge stays in D
  const d = only(missing({ subs: [old, cur], links: [link(1, 'M1', 12.99)], linked: [tCur] }), 'D');
  assert.deepEqual(d.map(i => i.row.amount), [9.99]);
});

// 327: nothing older than 2025 is asked about; undated orphan links still show; B is unchanged.
test('pre-2025 D, E, F rows and G months are dropped; undated orphan and B stay', () => {
  const old = m => ({ ...sub(m, 10), last_charge: '2024-12-31' });
  const g = missing({
    subs: [old('M1'), sub('M2', 20)],
    links: [link(1, 'M1', 99, { app_domain: null }), link(2, 'M2', 25), link(3, 'Z', 5, { cycle: null })],
    ratePending: [{ occurred_at: '2024-12-20' }, { occurred_at: '2025-01-05' }],
    linked: [{ ...tx(1, 'M1', 10), occurred_at: '2024-12-31T12:00:00Z' }, tx(2, 'M2', 20)],
  });
  assert.deepEqual(g.map(x => x.case), ['B', 'E', 'F', 'G']);
  assert.equal(only(g, 'B').length, 1);
  assert.equal(only(g, 'E')[0].row.merchant_id, 'M2');
  assert.equal(only(g, 'F')[0].link.name, 'L3');
  assert.deepEqual(only(g, 'G').map(i => i.month), ['2025-01']);
  assert.deepEqual(caseOf({ subs: [old('M1')] }), []); // unlinked pre-2025 D row hidden
  assert.deepEqual(caseOf({ subs: [sub('M1', 10)] }), ['D']);
});
