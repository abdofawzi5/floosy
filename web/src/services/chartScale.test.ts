import { f1, gridLines, H, ML, MR, tick } from './chartScale';

test('f1 keeps one decimal', () => {
  // Arrange
  const v = 3.14159;

  // Act
  const result = f1(v);

  // Assert
  expect(result).toBe('3.1');
});

test.each([
  [0, '0'],
  [1234.5, '1,234.5'],
  [9999, '9,999'],
  [10000, '10K'],
  [12500, '12.5K'],
])('tick(%s) is %s', (v, expected) => {
  // Arrange
  // (value from the table)

  // Act
  const result = tick(v);

  // Assert
  expect(result).toBe(expected);
});

test('gridLines lists 0..max in steps', () => {
  // Arrange
  const sc = { max: 100, step: 25 };

  // Act
  const { values } = gridLines(sc, 400, false);

  // Assert
  expect(values).toEqual([0, 25, 50, 75, 100]);
});

test('gridLines left-to-right puts the label margin on the left', () => {
  // Arrange
  const sc = { max: 10, step: 5 };

  // Act
  const { L, R } = gridLines(sc, 400, false);

  // Assert
  expect([L, R]).toEqual([ML, 400 - MR]);
});

test('gridLines right-to-left mirrors the margins', () => {
  // Arrange
  const sc = { max: 10, step: 5 };

  // Act
  const { L, R } = gridLines(sc, 400, true);

  // Assert
  expect([L, R]).toEqual([MR, 400 - ML]);
});

test('chart height is a positive constant', () => {
  // Arrange
  const height = H;

  // Act
  const positive = height > 0;

  // Assert
  expect(positive).toBe(true);
});
