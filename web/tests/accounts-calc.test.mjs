import test from 'node:test';
import assert from 'node:assert/strict';
const { mask, sortAccounts } = await import('../screens/accounts-calc.js');

test('mask: last 4 for BANK:1234, empty for cash and BANK:main', () => {
  assert.equal(mask('CIB:4017'), '•••• 4017');
  assert.equal(mask('HSBC:main'), '');
  assert.equal(mask('cash'), '');
});
test('sortAccounts: spend high first, cash not pinned, empty accounts last by name', () => {
  const a = (id, n, s) => ({ id, tx_count: n, spent_egp: s });
  const out = sortAccounts([a('Z:0001', 0, 0), a('cash', 5, 10), a('B:2', 3, 100), a('A:1', 0, 0), a('C:3', 2, 100)], x => x.id).map(x => x.id);
  assert.deepEqual(out, ['B:2', 'C:3', 'cash', 'A:1', 'Z:0001']);
});
