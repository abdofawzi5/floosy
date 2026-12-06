import { barLayout, indexAt } from './barGeometry';

test('rtl mirrors the first bar to the right side', () => {
  // Arrange
  const ltr = barLayout(4, 400, false, false);
  const rtl = barLayout(4, 400, true, false);
  // Act
  const sum = ltr.x(0) + rtl.x(0);
  // Assert
  expect(sum).toBe(400);
});

test('indexAt clamps beyond the last bar', () => {
  // Arrange
  const px = 9999;
  // Act
  const i = indexAt(px, 400, 4, false);
  // Assert
  expect(i).toBe(3);
});
