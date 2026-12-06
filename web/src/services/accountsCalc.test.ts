import type { Account } from '../types/domain';
import { mask, sortAccounts } from './accountsCalc';

const acc = (id: string, tx_count: number, spent_egp: number): Account => ({ id, tx_count, spent_egp, bank: null, label: null, last_seen: null, tag_ids: null, type: null });

describe('mask', () => {
  test('shows the last 4 digits for BANK:1234', () => {
    // Arrange
    const id = 'BANK:4017';
    // Act
    const m = mask(id);
    // Assert
    expect(m).toBe('•••• 4017');
  });

  test.each(['HSBC:main', 'cash'])('is empty for %s', id => {
    // Arrange
    const input = id;
    // Act
    const m = mask(input);
    // Assert
    expect(m).toBe('');
  });
});

describe('sortAccounts', () => {
  test('spend high first, cash not pinned, empty accounts last by name', () => {
    // Arrange
    const rows = [acc('Z:0001', 0, 0), acc('cash', 5, 10), acc('B:2', 3, 100), acc('A:1', 0, 0), acc('C:3', 2, 100)];
    // Act
    const ids = sortAccounts(rows, a => a.id ?? '').map(a => a.id);
    // Assert
    expect(ids).toEqual(['B:2', 'C:3', 'cash', 'A:1', 'Z:0001']);
  });
});
