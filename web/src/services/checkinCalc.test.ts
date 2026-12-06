import { cardOrder, streak, summary, weekWindow } from './checkinCalc';

describe('weekWindow (Saturday..Friday, due from Friday)', () => {
  test('Friday closes its own week', () => {
    // Arrange
    const today = '2026-11-27';
    // Act
    const w = weekWindow(today);
    // Assert
    expect(w).toEqual({ start: '2026-11-21', end: '2026-11-27', next: '2026-12-04' });
  });

  test.each([
    ['Saturday', '2026-11-28', 'end', '2026-11-27'],
    ['Thursday (still the old week)', '2026-11-26', 'end', '2026-11-20'],
    ['Sunday', '2026-11-29', 'start', '2026-11-21'],
    ['Friday across the year', '2027-01-01', 'end', '2027-01-01'],
    ['a December Wednesday', '2026-12-30', 'end', '2026-12-25'],
  ] as const)('%s', (_label, today, key, expected) => {
    // Arrange
    const day = today;
    // Act
    const w = weekWindow(day);
    // Assert
    expect(w[key]).toBe(expected);
  });
});

describe('cardOrder', () => {
  const r = (id: number, kind: string, category_id: string, amount_egp: number) => ({ id, kind, category_id, amount_egp, amount: null });

  test('spend kinds only, uncategorised first, largest first', () => {
    // Arrange
    const rows = [r(1, 'charge', 'food', 50), r(2, 'atm', 'cash', 900), r(3, 'cash_expense', 'uncategorised', 10), r(4, 'charge', 'food', 80), r(5, 'refund', 'food', -200)];
    // Act
    const ids = cardOrder(rows).map(x => x.id);
    // Assert
    expect(ids).toEqual([3, 5, 4, 1]);
  });

  test('empty gives empty', () => {
    // Arrange
    const rows: ReturnType<typeof r>[] = [];
    // Act
    const out = cardOrder(rows);
    // Assert
    expect(out).toEqual([]);
  });
});

describe('streak', () => {
  test('an unfinished target week keeps a live streak', () => {
    // Arrange
    const done = ['2026-11-14', '2026-11-07', '2026-10-24'];
    // Act
    const n = streak(done, '2026-11-21');
    // Assert
    expect(n).toBe(2);
  });

  test('a finished target week counts', () => {
    // Arrange
    const done = ['2026-11-21', '2026-11-14'];
    // Act
    const n = streak(done, '2026-11-21');
    // Assert
    expect(n).toBe(2);
  });

  test('a gap of more than one week resets to 0', () => {
    // Arrange
    const done = ['2026-11-07'];
    // Act
    const n = streak(done, '2026-11-21');
    // Assert
    expect(n).toBe(0);
  });

  test('no check-ins gives 0', () => {
    // Arrange
    const done: string[] = [];
    // Act
    const n = streak(done, '2026-11-21');
    // Assert
    expect(n).toBe(0);
  });
});

describe('summary', () => {
  const row = (id: string, kind: string, amount_egp: number, worth_it: boolean | null = null) => ({ id, kind, amount_egp, worth_it });

  test('counts reviewed, changed, skipped, not-worth and net spend', () => {
    // Arrange
    const rows = [row('1', 'charge', 50, false), row('2', 'refund', 20), row('3', 'charge', 5), row('4', 'refund', 7, false)];
    // Act
    const s = summary(rows, { 1: 'chg', 2: 'ok', 3: 'skp' });
    // Assert
    expect(s).toEqual({ reviewed: 2, changed: 1, skipped: 1, notWorth: 1, notWorthEgp: 50, spend: 28 });
  });

  test('empty gives zero spend', () => {
    // Arrange
    const rows: ReturnType<typeof row>[] = [];
    // Act
    const s = summary(rows, {});
    // Assert
    expect(s.spend).toBe(0);
  });
});
