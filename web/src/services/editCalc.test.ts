import { bankRecord, type BankFields } from './editCalc';

const row: BankFields = { kind: 'charge', account_id: 'a1', description: null, category_override: null, note: null };
const noRate = { fx_rate: null, fx_source: null };
const manual = { fx_rate: 48.5, fx_source: 'manual' };

describe('bankRecord', () => {
  test('nothing changed gives an empty record', () => {
    // Arrange
    const full = { ...row };
    // Act
    const rec = bankRecord(full, row, noRate, true);
    // Assert
    expect(rec).toEqual({});
  });

  test('only changed columns are sent', () => {
    // Arrange
    const full = { ...row, kind: 'refund', description: 'Ride' };
    // Act
    const rec = bankRecord(full, row, noRate, true);
    // Assert
    expect(rec).toEqual({ kind: 'refund', description: 'Ride' });
  });

  test('amount, currency and merchant are never sent', () => {
    // Arrange
    const full = { ...row, amount: '99.00', currency: 'USD', merchant_id: 'x' };
    // Act
    const rec = bankRecord(full, row, noRate, true);
    // Assert
    expect(rec).toEqual({});
  });

  test('a changed rate is sent as manual', () => {
    // Arrange
    const rateSame = false;
    // Act
    const rec = bankRecord(row, row, manual, rateSame);
    // Assert
    expect(rec).toEqual({ fx_rate: 48.5, fx_source: 'manual' });
  });

  test('the same rate is not sent', () => {
    // Arrange
    const rateSame = true;
    // Act
    const rec = bankRecord(row, row, manual, rateSame);
    // Assert
    expect(rec).toEqual({});
  });

  test('an empty rate is not sent', () => {
    // Arrange
    const rateSame = false;
    // Act
    const rec = bankRecord(row, row, noRate, rateSame);
    // Assert
    expect(rec).toEqual({});
  });
});
