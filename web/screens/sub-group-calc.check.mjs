import assert from 'node:assert/strict';
import { groupStats } from './sub-group-calc.js';
const rows = [
  { kind: 'charge', amount: '100', currency: 'EGP', occurred_at: '2026-01-05T10:00:00Z' },
  { kind: 'charge', amount: '120', currency: 'EGP', occurred_at: '2026-02-05T10:00:00Z' },
  { kind: 'refund', amount: '20', currency: 'EGP', occurred_at: '2026-02-06T10:00:00Z' },
  { kind: 'declined', amount: '120', currency: 'EGP', occurred_at: '2026-03-05T10:00:00Z' },
  { kind: 'charge', amount: '5', currency: 'USD', occurred_at: '2026-01-07T10:00:00Z' },
  { kind: 'charge', amount: '5', currency: 'USD', occurred_at: '2026-02-07T10:00:00Z' },
];
const s = groupStats(rows.slice().reverse()); // order of input must not matter
assert.deepEqual(s.total, { EGP: 200, USD: 10 });
assert.deepEqual(s.history, [{ from: 100, to: 120, currency: 'EGP', at: '2026-02-05T10:00:00Z' }]);
assert.deepEqual(groupStats([]), { total: {}, history: [] });
console.log('sub-group-calc ok');
