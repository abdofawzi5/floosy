import test from 'node:test';
import assert from 'node:assert/strict';
import { validDay, rangeError, days, status, overlapping, fmtRange } from '../screens/tag-range-calc.js';

test('validDay / rangeError', () => {
  assert.ok(validDay('2028-02-29'));
  assert.ok(!validDay('2026-02-29'));
  assert.ok(!validDay('2026-2-1'));
  assert.ok(!validDay(null));
  assert.equal(rangeError('', ''), '');
  assert.equal(rangeError('2026-11-05', ''), 'both');
  assert.equal(rangeError('', '2026-11-05'), 'both');
  assert.equal(rangeError('2026-02-30', '2026-03-01'), 'invalid');
  assert.equal(rangeError('2026-11-10', '2026-11-05'), 'order');
  assert.equal(rangeError('2026-11-05', '2026-11-05'), '');
});

test('days inclusive, across DST-free UTC math', () => {
  assert.equal(days('2026-11-05', '2026-11-10'), 6);
  assert.equal(days('2026-11-05', '2026-11-05'), 1);
  assert.equal(days('2026-12-30', '2027-01-02'), 4);
});

test('status', () => {
  const r = { since: '2026-11-05', until: '2026-11-10' };
  assert.equal(status(r, '2026-11-04'), 'upcoming');
  assert.equal(status(r, '2026-11-05'), 'now');
  assert.equal(status(r, '2026-11-10'), 'now');
  assert.equal(status(r, '2026-11-11'), 'past');
});

test('overlapping', () => {
  const rs = [{ tag_id: 'a', since: '2026-11-08', until: '2026-11-09' }, { tag_id: 'b', since: '2026-11-11', until: '2026-11-12' }, { tag_id: 'me', since: '2026-11-01', until: '2026-11-30' }];
  assert.deepEqual(overlapping(rs, 'me', '2026-11-05', '2026-11-10').map(x => x.tag_id), ['a']);
  assert.deepEqual(overlapping(rs, 'x', '2026-11-10', '2026-11-11').map(x => x.tag_id), ['b', 'me']); // touching ends overlap
});

test('fmtRange', () => {
  assert.equal(fmtRange('2026-11-05', '2026-11-10', 'en', '2026-11-29'), '5 – 10 Nov');
  assert.equal(fmtRange('2026-11-05', '2026-11-05', 'en', '2026-11-29'), '5 Nov');
  assert.equal(fmtRange('2026-12-28', '2027-01-03', 'en', '2026-11-29'), '28 Dec – 3 Jan 2027');
  assert.equal(fmtRange('2025-11-05', '2025-11-10', 'en', '2026-11-29'), '5 – 10 Nov 2025');
  assert.doesNotMatch(fmtRange('2026-11-05', '2026-11-10', 'ar', '2026-11-29'), /[٠-٩]/);
});
