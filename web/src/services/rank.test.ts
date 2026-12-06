import { topWithOther } from './rank';

type Row = { label: string; value: number };
const mk = (i: number): Row => ({ label: `Cat${i}`, value: 10 - i });
const other = (rest: Row[]) => ({ label: 'Other', value: rest.reduce((a, r) => a + r.value, 0), caption: rest.map((r) => r.label).join(', ') });
const seven = Array.from({ length: 7 }, (_, i) => mk(i));

test('7 rows give the top 5 plus one Other row', () => {
  // Arrange
  const rows = seven;

  // Act
  const result = topWithOther(rows, 5, other);

  // Assert
  expect(result).toHaveLength(6);
});

test('Other sums the rest', () => {
  // Arrange
  const rows = seven;

  // Act
  const last = topWithOther(rows, 5, other)[5];

  // Assert
  expect(last?.value).toBe(9);
});

test('Other lists the names of the rest', () => {
  // Arrange
  const rows = seven;

  // Act
  const last = topWithOther(rows, 5, other)[5];

  // Assert
  expect(last).toMatchObject({ caption: 'Cat5, Cat6' });
});

test('Other row is flagged isOther', () => {
  // Arrange
  const rows = seven;

  // Act
  const last = topWithOther(rows, 5, other)[5];

  // Assert
  expect(last).toMatchObject({ isOther: true });
});

test('exactly n rows are returned unchanged', () => {
  // Arrange
  const rows = seven.slice(0, 5);

  // Act
  const result = topWithOther(rows, 5, other);

  // Assert
  expect(result).toBe(rows);
});

test('no rows give no rows', () => {
  // Arrange
  const rows: Row[] = [];

  // Act
  const result = topWithOther(rows, 5, other);

  // Assert
  expect(result).toEqual([]);
});
