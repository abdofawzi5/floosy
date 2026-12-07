import { isReviewedLock } from './reviewedLock';

test('the database lock message is recognised', () => {
  // Arrange
  const e = new Error('transaction is reviewed: mark it not reviewed first');
  // Act + Assert
  expect(isReviewedLock(e)).toBe(true);
});

test('another error is not the lock', () => {
  expect(isReviewedLock(new Error('No row changed.'))).toBe(false);
});
