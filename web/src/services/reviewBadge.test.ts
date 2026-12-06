import { ratePendingWithoutRate } from './reviewMissingCalc';

test('ratePendingWithoutRate drops months that already have a USD rate', () => {
  // Arrange
  const rows = [{ occurred_at: '2026-03-10T10:00:00Z' }, { occurred_at: '2026-04-10T10:00:00Z' }];
  // Act
  const left = ratePendingWithoutRate(rows, [{ month: '2026-03-01' }]);
  // Assert
  expect(left).toEqual([{ occurred_at: '2026-04-10T10:00:00Z' }]);
});

test('ratePendingWithoutRate skips rows without a date', () => {
  // Arrange
  const rows = [{ occurred_at: null }];
  // Act
  const left = ratePendingWithoutRate(rows, []);
  // Assert
  expect(left).toEqual([]);
});
