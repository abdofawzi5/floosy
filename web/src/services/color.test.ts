import { contrast, isHex, isLegibleOnSurface, warnings } from './color';

test.each([
  ['#6250d6', true],
  ['#ABCDEF', true],
  ['6250d6', false],
  ['#fff', false],
  ['#gggggg', false],
])('isHex(%j) is %s', (s, expected) => {
  // Arrange
  // (value from the table)

  // Act
  const result = isHex(s);

  // Assert
  expect(result).toBe(expected);
});

test('isHex rejects a non-string', () => {
  // Arrange
  const v: unknown = 123456;

  // Act
  const result = isHex(v);

  // Assert
  expect(result).toBe(false);
});

test('contrast of black on white is 21', () => {
  // Arrange
  const [a, b] = ['#000000', '#FFFFFF'];

  // Act
  const result = contrast(a, b);

  // Assert
  expect(result).toBeCloseTo(21, 5);
});

test('warnings: a very pale colour is flagged pale', () => {
  // Arrange
  const hex = '#f5f5dc';

  // Act
  const { codes } = warnings(hex);

  // Assert
  expect(codes).toContain('pale');
});

test('warnings: a near-black colour is flagged dark', () => {
  // Arrange
  const hex = '#101820';

  // Act
  const { codes } = warnings(hex);

  // Assert
  expect(codes).toContain('dark');
});

test('warnings: a colour near a used one is flagged close and names it', () => {
  // Arrange
  const used = ['#6250d6'];

  // Act
  const result = warnings('#6350d6', used);

  // Assert
  expect(result).toMatchObject({ codes: expect.arrayContaining(['close']), closeTo: '#6250d6' });
});

test('warnings: an invalid hex gives no warnings', () => {
  // Arrange
  const hex = 'nope';

  // Act
  const result = warnings(hex, ['#000000']);

  // Assert
  expect(result).toEqual({ codes: [], closeTo: null });
});

test('warnings: a clear mid colour with no neighbours has none', () => {
  // Arrange
  const hex = '#0b7fa0';

  // Act
  const { codes } = warnings(hex, ['#c9302c']);

  // Assert
  expect(codes).toEqual([]);
});

test.each([
  ['#6250d6', 'light', true],
  ['#ffffe0', 'light', false],
  ['var(--pal-1)', 'dark', true],
  ['red', 'light', false],
])('isLegibleOnSurface(%j, %s) is %s', (c, mode, expected) => {
  // Arrange
  const colour = c as string;
  // Act
  const result = isLegibleOnSurface(colour, mode as 'light' | 'dark');
  // Assert
  expect(result).toBe(expected);
});
