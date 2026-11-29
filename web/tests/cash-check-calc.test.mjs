import test from 'node:test';
import assert from 'node:assert/strict';
import { splitCash, cashCheck } from '../screens/cash-check-calc.js';

test('splitCash separates ATM, expenses, rate-pending', () => {
  const rows = [{ id: 'w', kind: 'atm', day: '2026-11-20', egp: 1000 }, { id: 'f', kind: 'atm', day: '2026-11-21', egp: null },
    { id: 'e1', kind: 'cash_expense', day: '2026-11-22', egp: 200 }, { id: 'e2', kind: 'cash_expense', day: '2026-11-23', egp: null },
    { id: 'z', kind: 'charge', day: '2026-11-23', egp: 5 }];
  const s = splitCash(rows);
  assert.deepEqual(s.withdrawals.map(r => r.id), ['w']);
  assert.deepEqual(s.expenses.map(r => r.id), ['e1']);
  assert.equal(s.pending, 1);
  assert.deepEqual(splitCash([]), { withdrawals: [], expenses: [], pending: 0 });
  assert.equal(splitCash([{ kind: 'cash_expense', egp: 0 }]).expenses.length, 1); // 0 is a value, not pending
});

test('cashCheck remaining cash', () => {
  const r = cashCheck([{ id: 'x', day: '2026-11-20', egp: 100 }], [{ day: '2026-11-21', egp: 30 }], '2026-11-29');
  assert.equal(r.left, 70);
  assert.equal(r.open, 1);
  assert.equal(cashCheck([{ id: 'x', day: '2026-11-20', egp: 0.1 + 0.2 }], [{ day: '2026-11-21', egp: 0.3 }], '2026-11-29').open, 0);
});
