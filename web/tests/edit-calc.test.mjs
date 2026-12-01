import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bankRecord } from '../dialogs/edit-calc.js';

const row = { kind: 'charge', account_id: 'a1', description: null, category_override: null, note: null, amount: '10.00', currency: 'EGP' };
const same = { kind: 'charge', account_id: 'a1', description: null, category_override: null, note: null };

test('bankRecord sends only changed columns, never amount/date/currency/merchant', () => {
  assert.deepEqual(bankRecord(same, row, { fx_rate: null, fx_source: null }, true), {});
  assert.deepEqual(bankRecord({ ...same, kind: 'refund', description: 'Ride' }, row, { fx_rate: null, fx_source: null }, true), { kind: 'refund', description: 'Ride' });
  assert.deepEqual(bankRecord({ ...same, amount: '99.00', currency: 'USD', merchant_id: 'x' }, row, { fx_rate: null, fx_source: null }, true), {});
});

test('bankRecord rate: changed rate is manual; empty or same rate is not sent', () => {
  assert.deepEqual(bankRecord(same, row, { fx_rate: 48.5, fx_source: 'manual' }, false), { fx_rate: 48.5, fx_source: 'manual' });
  assert.deepEqual(bankRecord(same, row, { fx_rate: 48.5, fx_source: 'manual' }, true), {});
  assert.deepEqual(bankRecord(same, row, { fx_rate: null, fx_source: null }, false), {});
});

// data.js needs a browser, so run the rowLabel source against a fake cache (as data.check.mjs does).
test('rowLabel: description, else merchant name, else descriptor', () => {
  const src = readFileSync(new URL('../data.js', import.meta.url), 'utf8');
  const m = src.match(/export const merchantName[^;]*;/s)[0], r = src.match(/export const rowLabel[^;]*;/s)[0];
  const label = new Function('cache', `${m.replace('export ', '')} ${r.replace('export ', '')} return rowLabel;`)({ merchants: [{ id: 'RAW 1', display_name: 'Nile Taxi' }] });
  assert.equal(label({ description: ' Airport ride ', merchant_id: 'RAW 1' }), 'Airport ride');
  assert.equal(label({ description: null, merchant_id: 'RAW 1' }), 'Nile Taxi');
  assert.equal(label({ description: '  ', merchant_id: 'RAW 2' }), 'RAW 2');
  assert.equal(label({ description: null, merchant_id: null }), '');
});
