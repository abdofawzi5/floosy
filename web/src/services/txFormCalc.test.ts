import { describe, expect, it } from 'vitest';
import {
  addPrefillId, initialForm, insertRecord, parseBankValues, parseFormDialog, pickAccount, pickKind, tagDiff, updateRecord, validateForm,
  type TxFormRow,
} from './txFormCalc';

const row = (over: Partial<TxFormRow> = {}): TxFormRow => ({
  id: 'r1', source: 'manual', occurred_at: '2026-11-10T10:00:00Z', amount: 50, description: 'Sample Cafe', category_override: 'food', note: null, kind: 'cash_expense',
  currency: 'EGP', account_id: 'cash', merchant_id: null, fx_rate: null, fx_source: null, bank_values: {}, hidden: false, tag_ids: [], ...over,
});
const today = '2026-12-06';
const fill = (over = {}) => ({ ...initialForm(null, null, today), amount: '10', what: 'Taxi', cat: 'food', ...over });

describe('validateForm', () => {
  it('accepts a complete cash expense', () => {
    // Arrange
    const f = fill();
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors).toEqual({});
  });
  it('rejects a future date', () => {
    // Arrange
    const f = fill({ day: '2026-12-07' });
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors.day).toBe('e_date');
  });
  it('rejects an amount with three decimals', () => {
    // Arrange
    const f = fill({ amount: '1.234' });
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors.amount).toBe('e_amount');
  });
  it('rejects an amount larger than the column holds', () => {
    // Arrange
    const f = fill({ amount: '1234567890123' });
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors.amount).toBe('e_amount');
  });
  it('needs a category for a spending kind', () => {
    // Arrange
    const f = fill({ cat: '' });
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors.cat).toBe('e_cat');
  });
  it('lets a transfer leave the category empty', () => {
    // Arrange
    const f = fill({ cat: '', kind: 'xfer_in', acct: 'a1' });
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors.cat).toBeUndefined();
  });
  it('rejects EGP as the other currency code', () => {
    // Arrange
    const f = fill({ cur: 'OTHER', code: 'egp' });
    // Act
    const errors = validateForm(f, false, today);
    // Assert
    expect(errors.code).toBe('e_code');
  });
  it('does not check the locked amount of a bank row', () => {
    // Arrange
    const f = fill({ amount: '' });
    // Act
    const errors = validateForm(f, true, today);
    // Assert
    expect(errors.amount).toBeUndefined();
  });
  it('lets a bank row keep an empty description', () => {
    // Arrange
    const f = fill({ what: '' });
    // Act
    const errors = validateForm(f, true, today);
    // Assert
    expect(errors.what).toBeUndefined();
  });
});

describe('kind and account pairing', () => {
  it('picking a non-cash kind clears the Cash account', () => {
    // Arrange
    const f = fill();
    // Act
    const r = pickKind(f, 'charge');
    // Assert
    expect(r).toMatchObject({ next: { acct: null }, note: 'p_clear' });
  });
  it('picking the Cash account sets the cash expense kind', () => {
    // Arrange
    const f = fill({ kind: 'charge', acct: 'a1' });
    // Act
    const r = pickAccount(f, 'cash');
    // Assert
    expect(r).toMatchObject({ next: { kind: 'cash_expense' }, note: 'p_kind' });
  });
  it('picking a bank account on a cash expense turns it into an expense', () => {
    // Arrange
    const f = fill();
    // Act
    const r = pickAccount(f, 'a1');
    // Assert
    expect(r).toMatchObject({ next: { kind: 'charge' }, note: 'p_exp' });
  });
});

describe('records', () => {
  it('a new row carries every field and the manual source', () => {
    // Arrange
    const f = fill({ cur: 'USD', rate: '50' });
    // Act
    const rec = insertRecord(f);
    // Assert
    expect(rec).toMatchObject({ source: 'manual', currency: 'USD', amount: 10, fx_rate: 50, fx_source: 'manual', description: 'Taxi' });
  });
  it('an unchanged manual row writes nothing', () => {
    // Arrange
    const r = row();
    // Act
    const rec = updateRecord(initialForm(r, null, today), r);
    // Assert
    expect(rec).toEqual({});
  });
  it('a changed note is the only field written', () => {
    // Arrange
    const r = row();
    // Act
    const rec = updateRecord({ ...initialForm(r, null, today), note: 'x' }, r);
    // Assert
    expect(rec).toEqual({ note: 'x' });
  });
  it('a bank row never writes amount, date or currency', () => {
    // Arrange
    const r = row({ source: 'sms', kind: 'charge', account_id: 'a1' });
    // Act
    const rec = updateRecord({ ...initialForm(r, null, today), amount: '99', day: '2026-11-01', cur: 'USD', note: 'n' }, r);
    // Assert
    expect(rec).toEqual({ note: 'n' });
  });
  it('a bank row with a typed rate writes it as manual', () => {
    // Arrange
    const r = row({ source: 'sms', kind: 'charge', account_id: 'a1', currency: 'USD' });
    // Act
    const rec = updateRecord({ ...initialForm(r, null, today), rate: '49.5' }, r);
    // Assert
    expect(rec).toEqual({ fx_rate: 49.5, fx_source: 'manual' });
  });
});

describe('small helpers', () => {
  it('tagDiff lists what to add and remove', () => {
    // Arrange
    const have = new Set(['a', 'b']), want = new Set(['b', 'c']);
    // Act
    const d = tagDiff(have, want);
    // Assert
    expect(d).toEqual({ add: ['c'], del: ['a'] });
  });
  it('parseBankValues keeps only known keys with the right type', () => {
    // Arrange
    const json = { kind: 'charge', fx_rate: 'x', description: null, other: 1 };
    // Act
    const bv = parseBankValues(json);
    // Assert
    expect(bv).toEqual({ kind: 'charge', description: null });
  });
  it('the cash-check prefill id round-trips', () => {
    // Arrange
    const id = addPrefillId(120, '2026-11-02');
    // Act
    const target = parseFormDialog(id);
    // Assert
    expect(target).toEqual({ id: null, prefill: { amount: '120.00', day: '2026-11-02' } });
  });
  it('an edit id opens that row', () => {
    // Arrange / Act
    const target = parseFormDialog('transaction-form:abc');
    // Assert
    expect(target).toEqual({ id: 'abc', prefill: null });
  });
  it('another dialog id is not a form', () => {
    // Arrange / Act
    const target = parseFormDialog('transaction-detail:abc');
    // Assert
    expect(target).toBeNull();
  });
});
