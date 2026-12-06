import { UNUSUAL, unusualLines, type SpendingRow } from './unusualCalc';

const cats = [{ id: 'eat', type: 'expense' }, { id: 'fun', type: 'expense' }, { id: 'loan', type: 'installment' }, { id: 'uncategorised', type: 'expense' }];
const r = (d: string, category_id: string | null, spend_amount: number | null): SpendingRow => ({ occurred_at: `${d}T10:00:00Z`, category_id, spend_amount });
const lines = (rows: SpendingRow[], day = 18, closed = false) => unusualLines(rows, '2026-11', day, cats, closed);
// By day 18: Aug 1750, Sep 1900, Oct 2300 -> usual 1900; this month 3420.
const base = [r('2026-08-05', 'eat', 1750), r('2026-09-05', 'eat', 1900), r('2026-10-05', 'eat', 2300)];
const hit = [...base, r('2026-11-03', 'eat', 3420)];
const mk = (id: string, cur: number) => [r('2026-08-05', id, 100), r('2026-09-05', id, 100), r('2026-10-05', id, 100), r('2026-11-03', id, cur)];
const mkUsual = (usual: number, cur: number) => [r('2026-08-05', 'eat', usual), r('2026-09-05', 'eat', usual), r('2026-10-05', 'eat', usual), r('2026-11-03', 'eat', cur)];

test('a category far above its usual shows one line', () => {
  // Arrange
  const rows = hit;

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toEqual([{ category_id: 'eat', cur: 3420, usual: 1900, day: 18, closed: false }]);
});

test('at most 2 lines are shown', () => {
  // Arrange
  const max = UNUSUAL.maxLines;

  // Act
  const result = max;

  // Assert
  expect(result).toBe(2);
});

test('before day 7 there are no lines', () => {
  // Arrange
  const day = 6;

  // Act
  const out = lines(hit, day);

  // Assert
  expect(out).toHaveLength(0);
});

test('one month of history is not enough', () => {
  // Arrange
  const rows = [r('2026-10-05', 'eat', 500), r('2026-11-03', 'eat', 3420)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('below 1.5 times the usual shows nothing', () => {
  // Arrange
  const rows = [...base, r('2026-11-03', 'eat', 2800)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('under 1000 extra shows nothing', () => {
  // Arrange
  const rows = mkUsual(100, 900);

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('a zero month inside the 3 counts as 0 for the median', () => {
  // Arrange
  const rows = [r('2026-09-05', 'eat', 500), r('2026-10-05', 'eat', 600), r('2026-11-03', 'eat', 2000)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out[0]).toEqual({ category_id: 'eat', cur: 2000, usual: 500, day: 18, closed: false });
});

test('spend after the day so far is ignored', () => {
  // Arrange
  const rows = [...base, r('2026-11-03', 'eat', 1000), r('2026-11-25', 'eat', 9000)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

const closedRows = [r('2026-08-05', 'eat', 1000), r('2026-09-05', 'eat', 1000), r('2026-10-25', 'eat', 1000), r('2026-11-28', 'eat', 3000)];

test('an open month does not count days after today', () => {
  // Arrange
  const rows = closedRows;

  // Act
  const out = lines(rows, 18);

  // Assert
  expect(out).toHaveLength(0);
});

test('a closed month compares whole months', () => {
  // Arrange
  const rows = closedRows;

  // Act
  const out = lines(rows, 30, true);

  // Assert
  expect(out).toEqual([{ category_id: 'eat', cur: 3000, usual: 1000, day: 30, closed: true }]);
});

test('a pending foreign row (null amount) is left out', () => {
  // Arrange
  const rows = [...base, r('2026-11-03', 'eat', 1000), r('2026-11-04', 'eat', null)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('installment categories are left out', () => {
  // Arrange
  const rows = [r('2026-08-05', 'loan', 100), r('2026-09-05', 'loan', 100), r('2026-11-03', 'loan', 5000)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('the uncategorised bucket is left out', () => {
  // Arrange
  const rows = [r('2026-08-05', 'uncategorised', 100), r('2026-09-05', 'uncategorised', 100), r('2026-11-03', 'uncategorised', 5000)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('with three over the line only 2 show, biggest extra first, ties by id', () => {
  // Arrange
  const rows = [...mk('fun', 3000), ...mk('eat', 3000), ...mk('zzz', 2500)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out.map((l) => l.category_id)).toEqual(['eat', 'fun']);
});

test('the biggest extra wins over id order', () => {
  // Arrange
  const rows = [...mk('zzz', 9000), ...mk('eat', 3000), ...mk('fun', 3000)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out[0]?.category_id).toBe('zzz');
});

test('no rows give no lines', () => {
  // Arrange
  const rows: SpendingRow[] = [];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toEqual([]);
});

test('rows with no category are ignored', () => {
  // Arrange
  const rows = [r('2026-11-03', null, 5000)];

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toEqual([]);
});

test('exactly 1.5 times and exactly 1000 extra shows', () => {
  // Arrange
  const rows = mkUsual(2000, 3000);

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(1);
});

test('just under 1.5 times does not show', () => {
  // Arrange
  const rows = mkUsual(2000, 2999.99);

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});

test('1.5 times or more but only 999 extra does not show', () => {
  // Arrange
  const rows = mkUsual(100, 1099);

  // Act
  const out = lines(rows);

  // Assert
  expect(out).toHaveLength(0);
});
