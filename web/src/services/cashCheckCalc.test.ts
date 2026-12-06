import { cashCheck, splitCash, type CashRow } from './cashCheckCalc';

describe('splitCash', () => {
  const rows: CashRow[] = [
    { id: 'w', kind: 'atm', day: '2026-11-20', egp: 1000 },
    { id: 'f', kind: 'atm', day: '2026-11-21', egp: null },
    { id: 'e1', kind: 'cash_expense', day: '2026-11-22', egp: 200 },
    { id: 'e2', kind: 'cash_expense', day: '2026-11-23', egp: null },
  ];

  test('withdrawals keep ATM rows that have an EGP value', () => {
    // Arrange
    const input = rows;

    // Act
    const s = splitCash(input);

    // Assert
    expect(s.withdrawals.map((r) => r.id)).toEqual(['w']);
  });

  test('expenses keep cash expenses that have an EGP value', () => {
    // Arrange
    const input = rows;

    // Act
    const s = splitCash(input);

    // Assert
    expect(s.expenses.map((r) => r.id)).toEqual(['e1']);
  });

  test('pending counts the cash expenses waiting for a rate', () => {
    // Arrange
    const input = rows;

    // Act
    const s = splitCash(input);

    // Assert
    expect(s.pending).toBe(1);
  });

  test('no rows give empty parts', () => {
    // Arrange
    const input: CashRow[] = [];

    // Act
    const s = splitCash(input);

    // Assert
    expect(s).toEqual({ withdrawals: [], expenses: [], pending: 0 });
  });

  test('a 0 EGP expense is a value, not pending', () => {
    // Arrange
    const input: CashRow[] = [{ id: 'z', kind: 'cash_expense', day: '2026-11-22', egp: 0 }];

    // Act
    const s = splitCash(input);

    // Assert
    expect(s.expenses).toHaveLength(1);
  });
});

describe('cashCheck', () => {
  const today = '2026-11-29';

  test('remaining cash is the withdrawal minus the expenses', () => {
    // Arrange
    const withdrawals = [{ id: 'x', day: '2026-11-20', egp: 100 }];
    const expenses = [{ day: '2026-11-21', egp: 30 }];

    // Act
    const r = cashCheck(withdrawals, expenses, today);

    // Assert
    expect(r.left).toBe(70);
  });

  test('a withdrawal with money left is open', () => {
    // Arrange
    const withdrawals = [{ id: 'x', day: '2026-11-20', egp: 100 }];
    const expenses = [{ day: '2026-11-21', egp: 30 }];

    // Act
    const r = cashCheck(withdrawals, expenses, today);

    // Assert
    expect(r.open).toBe(1);
  });

  test('float dust never leaves a 0.00 gap open', () => {
    // Arrange
    const withdrawals = [{ id: 'x', day: '2026-11-20', egp: 0.1 + 0.2 }];
    const expenses = [{ day: '2026-11-21', egp: 0.3 }];

    // Act
    const r = cashCheck(withdrawals, expenses, today);

    // Assert
    expect(r.open).toBe(0);
  });

  test('an expense before the withdrawal does not take from it', () => {
    // Arrange
    const withdrawals = [{ id: 'x', day: '2026-11-20', egp: 100 }];
    const expenses = [{ day: '2026-11-19', egp: 30 }];

    // Act
    const r = cashCheck(withdrawals, expenses, today);

    // Assert
    expect(r.left).toBe(100);
  });

  test('an expense bigger than the oldest withdrawal moves on to the next', () => {
    // Arrange
    const withdrawals = [{ id: 'a', day: '2026-11-10', egp: 100 }, { id: 'b', day: '2026-11-12', egp: 100 }];
    const expenses = [{ day: '2026-11-15', egp: 150 }];

    // Act
    const r = cashCheck(withdrawals, expenses, today);

    // Assert
    expect(r.list.map((w) => [w.id, w.left, w.logged])).toEqual([['a', 0, 100], ['b', 50, 50]]);
  });

  test('only withdrawals of the last 30 days are returned', () => {
    // Arrange
    const withdrawals = [{ id: 'old', day: '2026-09-15', egp: 100 }, { id: 'new', day: '2026-11-20', egp: 100 }];

    // Act
    const r = cashCheck(withdrawals, [], today);

    // Assert
    expect(r.list.map((w) => w.id)).toEqual(['new']);
  });

  test('a withdrawal older than 30 days still absorbs an expense inside the 90-day window', () => {
    // Arrange
    const withdrawals = [{ id: 'old', day: '2026-09-15', egp: 100 }, { id: 'new', day: '2026-11-20', egp: 100 }];
    const expenses = [{ day: '2026-11-21', egp: 40 }];

    // Act
    const r = cashCheck(withdrawals, expenses, today);

    // Assert
    expect(r.left).toBe(100);
  });

  test('a withdrawal with no EGP value is ignored', () => {
    // Arrange
    const withdrawals = [{ id: 'x', day: '2026-11-20', egp: null }];

    // Act
    const r = cashCheck(withdrawals, [], today);

    // Assert
    expect(r.list).toEqual([]);
  });

  test('a withdrawal in the future is ignored', () => {
    // Arrange
    const withdrawals = [{ id: 'x', day: '2026-12-05', egp: 100 }];

    // Act
    const r = cashCheck(withdrawals, [], today);

    // Assert
    expect(r.list).toEqual([]);
  });
});
